/**
 * ============================================================================
 * 파일: src/core/router/navStore.ts
 * 목적: 경량 네비게이션 스토어 (zustand 기반 라우팅)
 * 설명:
 *   - 현재 활성 모듈 id를 zustand로 관리한다. 렌더링은 이 상태가 구동하므로,
 *     환경에 따라 브라우저 히스토리 이벤트가 전달되지 않아도 화면 전환이 확실히
 *     동작한다. (react-router의 location 구독이 이 프리뷰 환경에서 화면에 반영되지
 *     않는 문제를 우회)
 *   - URL 해시(#/id)에도 반영해 새로고침/딥링크를 지원한다.
 * 주요 export: useNavStore, currentRouteFromHash
 * ============================================================================
 */
import { create } from 'zustand';

/** URL 해시에서 모듈 id를 파싱한다. (#/quality → 'quality') */
export function currentRouteFromHash(): string {
  return window.location.hash.replace(/^#\/?/, '');
}

interface NavState {
  /** 현재 활성 모듈 id (빈 문자열이면 첫 모듈로 대체) */
  route: string;
  /** 모듈로 이동한다. (상태 + URL 해시 갱신) */
  navigate: (id: string) => void;
}

export const useNavStore = create<NavState>((set) => ({
  route: currentRouteFromHash(),
  navigate: (id) => {
    // URL 해시를 갱신해 새로고침 시에도 같은 화면이 유지되도록 한다.
    if (currentRouteFromHash() !== id) window.location.hash = `#/${id}`;
    set({ route: id });
  },
}));

// 브라우저 뒤로/앞으로(해시 변경) 대응 — 이벤트가 전달되는 환경에서만 작동.
window.addEventListener('hashchange', () => {
  useNavStore.setState({ route: currentRouteFromHash() });
});
