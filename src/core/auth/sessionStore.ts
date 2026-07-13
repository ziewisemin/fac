/**
 * ============================================================================
 * 파일: src/core/auth/sessionStore.ts
 * 목적: 로그인 세션 상태 (데모)
 * 설명: 로그인한 계정 id를 localStorage에 보관해 새로고침에도 세션을 유지한다.
 *       login()은 계정 저장소에서 아이디·비밀번호를 검증하고, 성공 시 세션을 설정한다.
 *       ※ 데모 전용 — 실제 배포는 백엔드 인증·세션 토큰으로 대체한다.
 * 주요 export: useSessionStore
 * ============================================================================
 */
import { create } from 'zustand';
import { useAccountStore } from './accountStore';

const KEY = 'fac.session.v1';
function loadId(): string | null { try { return localStorage.getItem(KEY); } catch { return null; } }

interface SessionState {
  accountId: string | null;
  error: string | null;
  login: (username: string, password: string) => boolean;
  logout: () => void;
}

export const useSessionStore = create<SessionState>((set) => ({
  accountId: loadId(),
  error: null,
  login: (username, password) => {
    const acc = useAccountStore.getState().findByCredentials(username.trim(), password);
    if (!acc) { set({ error: '아이디 또는 비밀번호가 올바르지 않습니다.' }); return false; }
    try { localStorage.setItem(KEY, acc.id); } catch { /* ignore */ }
    set({ accountId: acc.id, error: null });
    return true;
  },
  logout: () => { try { localStorage.removeItem(KEY); } catch { /* ignore */ } set({ accountId: null, error: null }); },
}));
