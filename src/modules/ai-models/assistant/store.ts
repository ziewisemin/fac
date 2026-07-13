/**
 * ============================================================================
 * 파일: src/modules/ai-models/assistant/store.ts
 * 목적: AI 비서 설정 페이지 상태 관리 (zustand)
 * 설명: 시나리오/로딩/KPI 목록 모달/도구·액션·컨텍스트·데이터 접근·응답·승인 정책
 *       토글/프롬프트 템플릿 편집 모달/테스트 콘솔/대화형 드로어(메시지·실행 확인
 *       카드)/토스트를 관리한다. 설정 토글은 data 배열을 직접 갱신하며, 갱신 후
 *       finalize()로 KPI를 재파생해 카드 숫자↔목록 정합을 유지한다.
 *       ※ 셀렉터에서 배열을 즉석 생성하면 무한 리렌더가 발생하므로 안정 참조를
 *          선택하고 컴포넌트에서 파생한다.
 * 주요 export: useAssistantStore, KpiFilter, ChatMessage
 * ============================================================================
 */
import { create } from 'zustand';
import {
  buildAssistantData, finalize, CHAT_REPLIES,
  type AssistantData, type Scenario, type ChatBadges, type ChatAction, type ChatNav, type ChatConfirm, type SecurityConfig, type ModelConfig, type ApprovalLevel, type Role,
} from './mock';

/** KPI 카드 목록 모달 필터 (상태 카드는 목록이 없으므로 제외) */
export type KpiFilter = null | 'tools' | 'actions' | 'approval' | 'requests' | 'failBlocked';

/** 대화 메시지 */
export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  badges?: ChatBadges;
  actions?: ChatAction[];
  navs?: ChatNav[];
  confirm?: ChatConfirm;
}

let seq = 0;
const uid = () => `m${++seq}`;

interface AssistantState {
  scenario: Scenario;
  loading: boolean;
  data: AssistantData;
  kpiFilter: KpiFilter;
  /** 프롬프트 템플릿 편집 모달 (id) — 관리자·AI 담당자만 저장 */
  templateModalId: string | null;
  /** 역할 편집 드로어 — 'new'면 신규 추가, id면 편집, null이면 닫힘 */
  roleEditor: string | null;
  /** 대화형 드로어 */
  chatOpen: boolean;
  chatIncludeContext: boolean;
  messages: ChatMessage[];
  toast: string | null;

  notify: (m: string) => void;
  setScenario: (s: Scenario) => void;
  refresh: () => void;
  setKpiFilter: (k: KpiFilter) => void;

  // 설정 토글 (갱신 후 finalize로 KPI 재파생)
  toggleTool: (id: string) => void;
  toggleAction: (id: string) => void;
  toggleContext: (group: 'current' | 'reference', id: string) => void;
  setUserScope: (scope: AssistantData['context']['userScope']) => void;
  toggleDataAccess: (id: string) => void;
  toggleResponse: (id: string) => void;
  toggleApproval: (key: 'reconfirm' | 'autoCancelOnFail' | 'twoStep' | 'emergency') => void;
  setApprovalValid: (minutes: number) => void;
  setApprover: (actionId: string, patch: { approverRole?: string; approverRole2?: string; level?: ApprovalLevel }) => void;
  toggleGuardrail: (id: string) => void;
  setSecurityLimit: (key: 'rateLimitPerMin' | 'dailyTokenBudget' | 'dailyCostBudget' | 'sessionTimeoutMin', value: number) => void;
  setModel: (patch: Partial<ModelConfig>) => void;

  // 프롬프트 템플릿
  openTemplate: (id: string) => void;
  closeTemplate: () => void;
  saveTemplate: (id: string, content: string) => void;

  // 역할별 권한 CRUD
  openRoleEditor: (id: string) => void;   // 'new' 또는 기존 역할 id
  closeRoleEditor: () => void;
  saveRole: (role: Role) => void;         // id가 기존에 있으면 갱신, 없으면 추가
  deleteRole: (id: string) => void;

  // 대화형 드로어
  openChat: () => void;
  closeChat: () => void;
  toggleChatContext: () => void;
  sendChat: (text: string) => void;
  clearChat: () => void;
}

function greeting(): ChatMessage {
  return {
    id: uid(), role: 'assistant',
    text: '안녕하세요. 현재 화면(예지 보전)의 데이터를 바탕으로 도와드립니다. 조회·화면 이동·초안 작성은 바로, 부작용이 있는 작업은 확인·승인 후 진행합니다. 아래 추천 질문을 누르거나 자연어로 물어보세요.',
    badges: { model: 'assistant-ops v1.4' },
  };
}

const initial = buildAssistantData('normal');

function loadThen(set: (p: Partial<AssistantState>) => void, scenario: Scenario, extra?: Partial<AssistantState>) {
  set({ loading: true });
  const data = buildAssistantData(scenario);
  window.setTimeout(() => {
    set({ loading: false, scenario, data, kpiFilter: null, templateModalId: null, roleEditor: null, ...extra });
  }, 420);
}

/** data를 patch로 갱신하고 KPI를 재파생한다. */
function patchData(get: () => AssistantState, set: (p: Partial<AssistantState>) => void, mutate: (d: AssistantData) => AssistantData) {
  const next = finalize(mutate({ ...get().data }));
  set({ data: next });
}

export const useAssistantStore = create<AssistantState>((set, get) => ({
  scenario: 'normal',
  loading: false,
  data: initial,
  kpiFilter: null,
  templateModalId: null,
  roleEditor: null,
  chatOpen: false,
  chatIncludeContext: true,
  messages: [greeting()],
  toast: null,

  notify: (m) => { set({ toast: m }); window.setTimeout(() => set({ toast: null }), 2400); },
  setScenario: (s) => loadThen((p) => set(p), s),
  refresh: () => loadThen((p) => set(p), get().scenario),
  setKpiFilter: (k) => set({ kpiFilter: k }),

  toggleTool: (id) => patchData(get, set, (d) => {
    d.tools = d.tools.map((t) => (t.id === id && !t.locked ? { ...t, enabled: !t.enabled } : t));
    return d;
  }),
  toggleAction: (id) => patchData(get, set, (d) => {
    d.actions = d.actions.map((a) => (a.tier === '실행 금지' ? a : a.id === id ? { ...a, allowed: !a.allowed } : a));
    return d;
  }),
  toggleContext: (group, id) => patchData(get, set, (d) => {
    d.context = { ...d.context, [group]: d.context[group].map((c) => (c.id === id && !c.locked ? { ...c, on: !c.on } : c)) };
    return d;
  }),
  setUserScope: (scope) => patchData(get, set, (d) => { d.context = { ...d.context, userScope: scope }; return d; }),
  toggleDataAccess: (id) => patchData(get, set, (d) => {
    d.dataAccess = d.dataAccess.map((c) => (c.id === id && !c.locked ? { ...c, on: !c.on } : c));
    return d;
  }),
  toggleResponse: (id) => patchData(get, set, (d) => {
    d.responsePolicy = d.responsePolicy.map((c) => (c.id === id && !c.locked ? { ...c, on: !c.on } : c));
    return d;
  }),
  toggleApproval: (key) => patchData(get, set, (d) => { d.approval = { ...d.approval, [key]: !d.approval[key] }; return d; }),
  setApprovalValid: (minutes) => patchData(get, set, (d) => { d.approval = { ...d.approval, validMinutes: Math.max(1, minutes) }; return d; }),
  setApprover: (actionId, patch) => patchData(get, set, (d) => {
    d.approval = { ...d.approval, approvers: d.approval.approvers.map((a) => (a.actionId === actionId ? { ...a, ...patch } : a)) };
    return d;
  }),
  toggleGuardrail: (id) => patchData(get, set, (d) => {
    d.security = { ...d.security, guardrails: d.security.guardrails.map((g) => (g.id === id && !g.locked ? { ...g, on: !g.on } : g)) };
    return d;
  }),
  setSecurityLimit: (key, value) => patchData(get, set, (d) => { d.security = { ...d.security, [key]: value } as SecurityConfig; return d; }),
  setModel: (patch) => patchData(get, set, (d) => { d.model = { ...d.model, ...patch }; return d; }),

  openTemplate: (id) => set({ templateModalId: id }),
  closeTemplate: () => set({ templateModalId: null }),
  saveTemplate: (id, content) => {
    patchData(get, set, (d) => {
      d.promptTemplates = d.promptTemplates.map((p) => (p.id === id ? { ...p, content, updated: '방금' } : p));
      return d;
    });
    set({ templateModalId: null });
    get().notify('프롬프트 템플릿이 저장되었습니다.');
  },

  openRoleEditor: (id) => set({ roleEditor: id }),
  closeRoleEditor: () => set({ roleEditor: null }),
  saveRole: (role) => {
    const exists = get().data.roles.some((r) => r.id === role.id);
    patchData(get, set, (d) => {
      d.roles = exists ? d.roles.map((r) => (r.id === role.id ? role : r)) : [...d.roles, role];
      return d;
    });
    set({ roleEditor: null });
    get().notify(exists ? '역할 권한이 저장되었습니다.' : '역할이 추가되었습니다.');
  },
  deleteRole: (id) => {
    patchData(get, set, (d) => { d.roles = d.roles.filter((r) => r.id !== id); return d; });
    set({ roleEditor: null });
    get().notify('역할이 삭제되었습니다.');
  },

  openChat: () => set({ chatOpen: true }),
  closeChat: () => set({ chatOpen: false }),
  toggleChatContext: () => set({ chatIncludeContext: !get().chatIncludeContext }),
  sendChat: (text) => {
    const t = text.trim();
    if (!t) return;
    const userMsg: ChatMessage = { id: uid(), role: 'user', text: t };
    const reply = CHAT_REPLIES[t];
    const asst: ChatMessage = reply
      ? { id: uid(), role: 'assistant', text: reply.text, badges: reply.badges, actions: reply.actions, navs: reply.navs, confirm: reply.confirm }
      : {
          id: uid(), role: 'assistant',
          text: '요청을 확인했습니다. 조회 결과를 근거와 함께 정리했습니다. 부작용이 있는 작업이라면 실행 전 확인·승인을 요청합니다. (원인 후보는 확정 원인이 아니며 현장 확인이 필요합니다.)',
          badges: { model: 'assistant-ops v1.4', source: '현재 화면 컨텍스트', confidence: 76 },
        };
    set({ messages: [...get().messages, userMsg, asst] });
  },
  clearChat: () => { seq = 0; set({ messages: [greeting()] }); },
}));
