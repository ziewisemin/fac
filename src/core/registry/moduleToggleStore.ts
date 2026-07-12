/**
 * ============================================================================
 * 파일: src/core/registry/moduleToggleStore.ts
 * 목적: 시스템 관리자의 모듈 on/off 상태 관리 (라이브 반영)
 * 설명: config(GET /config)의 활성 모듈로 최초 시드한 뒤, 관리자가 토글하면
 *       이 스토어가 갱신되고 App이 이를 읽어 네비게이션/라우팅을 즉시 재구성한다.
 *       (실서비스에서는 토글 시 백엔드에 저장 → config로 재수신)
 * 주요 export: useModuleToggle
 * ============================================================================
 */
import { create } from 'zustand';

interface ModuleToggleState {
  /** 모듈별 활성 여부. null = 아직 config로 시드되지 않음 */
  enabled: Record<string, boolean> | null;
  /** config의 활성 목록으로 최초 1회 시드 */
  seed: (ids: string[]) => void;
  /** 개별 모듈 on/off */
  toggle: (id: string, on: boolean) => void;
}

export const useModuleToggle = create<ModuleToggleState>((set) => ({
  enabled: null,
  seed: (ids) =>
    set((s) => (s.enabled ? s : { enabled: Object.fromEntries(ids.map((id) => [id, true])) })),
  toggle: (id, on) => set((s) => ({ enabled: { ...(s.enabled ?? {}), [id]: on } })),
}));
