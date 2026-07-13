/**
 * ============================================================================
 * 파일: src/core/auth/accountStore.ts
 * 목적: 계정(로그인 사용자) 저장소 — 2계층(플랫폼/고객) 데모 인증
 * 설명:
 *   - 플랫폼 관리자(공급사)와 고객 관리자/사용자 계정을 관리한다. 플랫폼 계정은
 *     모듈 사용 설정·브랜딩·연동을 다루고, 고객 계정에는 이 메뉴가 보이지 않는다.
 *   - 계정 목록은 localStorage에 저장해 새로고침/배포 환경에서도 유지된다.
 *   - ※ 데모 전용: 비밀번호를 로컬에 평문 저장한다. 실제 배포에서는 반드시 백엔드
 *     인증(비밀번호 해시·토큰)으로 대체해야 한다.
 * 주요 export: useAccountStore, Account, Tier, rolesForTier
 * ============================================================================
 */
import { create } from 'zustand';

export type Tier = 'platform' | 'customer';

export interface Account {
  id: string;
  username: string;
  password: string;   // 데모 전용(로컬 평문). 실제 배포는 백엔드 해시.
  name: string;
  tier: Tier;
  role: string;       // 표시용 역할 라벨
  scope: string;      // 접근 범위
  status: '활성' | '비활성';
}

/** 계층·역할 → 권한(모듈 게이팅) 역할 목록 */
export function rolesForTier(tier: Tier, role: string): string[] {
  if (tier === 'platform') return ['platform', 'admin', 'operator'];
  if (role === '관리자') return ['admin', 'operator'];
  return ['operator'];
}

const KEY = 'fac.accounts.v2';

const DEFAULTS: Account[] = [
  { id: 'ac-platform', username: 'ziewise', password: 'Ziewise1!', name: 'Ziewise 운영', tier: 'platform', role: '플랫폼 관리자', scope: '전체 플랫폼', status: '활성' },
  { id: 'ac-admin', username: 'admin', password: 'admin2026', name: '고객 관리자', tier: 'customer', role: '관리자', scope: '전체', status: '활성' },
  { id: 'ac-op1', username: 'kwanje', password: 'user!2026', name: '박관제', tier: 'customer', role: '관제자', scope: '구지 3공장', status: '활성' },
  { id: 'ac-op2', username: 'bojeon', password: 'user!2026', name: '이보전', tier: 'customer', role: '보전팀', scope: '소성·유틸리티', status: '활성' },
];

function load(): Account[] {
  try { const s = localStorage.getItem(KEY); if (s) return JSON.parse(s) as Account[]; } catch { /* ignore */ }
  return DEFAULTS;
}
function persist(accounts: Account[]) { try { localStorage.setItem(KEY, JSON.stringify(accounts)); } catch { /* ignore */ } }

let seq = 0;
const uid = () => `ac-${Date.now().toString(36)}-${++seq}`;

interface AccountState {
  accounts: Account[];
  addAccount: (a: Omit<Account, 'id'>) => void;
  updateAccount: (id: string, patch: Partial<Account>) => void;
  removeAccount: (id: string) => void;
  findByCredentials: (username: string, password: string) => Account | undefined;
  getById: (id: string) => Account | undefined;
}

export const useAccountStore = create<AccountState>((set, get) => ({
  accounts: load(),
  addAccount: (a) => set((st) => { const next = [...st.accounts, { ...a, id: uid() }]; persist(next); return { accounts: next }; }),
  updateAccount: (id, patch) => set((st) => { const next = st.accounts.map((x) => (x.id === id ? { ...x, ...patch } : x)); persist(next); return { accounts: next }; }),
  removeAccount: (id) => set((st) => { const next = st.accounts.filter((x) => x.id !== id); persist(next); return { accounts: next }; }),
  findByCredentials: (username, password) => get().accounts.find((a) => a.username === username && a.password === password && a.status === '활성'),
  getById: (id) => get().accounts.find((a) => a.id === id),
}));
