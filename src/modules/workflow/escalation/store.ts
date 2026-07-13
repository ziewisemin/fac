/**
 * ============================================================================
 * 파일: src/modules/workflow/escalation/store.ts
 * 목적: 단계별 보고 정책 상태 관리 (zustand)
 * 설명: 시나리오/로딩/데이터, 정책 편집 드로어, 진행 중 보고(live) 조작(단계 확인·
 *       다음 단계 실행·종료), 정책 저장/삭제/토글, KPI 모달, 토스트를 관리한다.
 *       변경 후 finalize로 KPI를 재파생해 카드=목록 정합을 유지한다.
 * 주요 export: useEscStore, EscKpiFilter
 * ============================================================================
 */
import { create } from 'zustand';
import { buildEscData, finalize, type EscData, type Scenario, type EscPolicy } from './mock';

export type EscKpiFilter = null | 'active' | 'reportingNow' | 'reportFail' | 'dutyUnset';

interface EscState {
  scenario: Scenario;
  loading: boolean;
  data: EscData;
  editorId: string | null;
  kpiFilter: EscKpiFilter;
  toast: string | null;

  notify: (m: string) => void;
  setScenario: (s: Scenario) => void;
  refresh: () => void;
  openEditor: (id: string) => void;
  closeEditor: () => void;
  savePolicy: (p: EscPolicy) => void;
  deletePolicy: (id: string) => void;
  togglePolicy: (id: string) => void;
  // 진행 중 보고 조작
  confirmStage: (id: string) => void;
  advanceStage: (id: string) => void;
  endReport: (id: string) => void;
  setKpiFilter: (k: EscKpiFilter) => void;
}

let seq = 0;
const uid = () => `EP-${(90 + ++seq).toString()}`;
const initial = buildEscData('normal');

function loadThen(set: (p: Partial<EscState>) => void, scenario: Scenario, extra?: Partial<EscState>) {
  set({ loading: true });
  const data = buildEscData(scenario);
  window.setTimeout(() => set({ loading: false, scenario, data, editorId: null, kpiFilter: null, ...extra }), 400);
}
function patch(get: () => EscState, set: (p: Partial<EscState>) => void, mutate: (d: EscData) => EscData) {
  set({ data: finalize(mutate({ ...get().data })) });
}

export const useEscStore = create<EscState>((set, get) => ({
  scenario: 'normal', loading: false, data: initial, editorId: null, kpiFilter: null, toast: null,

  notify: (m) => { set({ toast: m }); window.setTimeout(() => set({ toast: null }), 2600); },
  setScenario: (s) => loadThen((p) => set(p), s),
  refresh: () => loadThen((p) => set(p), get().scenario),

  openEditor: (id) => set({ editorId: id }),
  closeEditor: () => set({ editorId: null }),
  savePolicy: (p) => {
    const exists = get().data.policies.some((x) => x.id === p.id);
    const finalId = p.id || uid();
    const toSave = { ...p, id: finalId, version: exists ? p.version + 1 : 1 };
    patch(get, set, (d) => { d.policies = exists ? d.policies.map((x) => (x.id === finalId ? toSave : x)) : [...d.policies, toSave]; return d; });
    set({ editorId: null });
    get().notify(exists ? '보고 정책이 저장되었습니다.' : '보고 정책이 추가되었습니다.');
  },
  deletePolicy: (id) => { patch(get, set, (d) => { d.policies = d.policies.filter((x) => x.id !== id); return d; }); set({ editorId: null }); get().notify('보고 정책이 삭제되었습니다.'); },
  togglePolicy: (id) => patch(get, set, (d) => { d.policies = d.policies.map((x) => (x.id === id ? { ...x, status: x.status === '활성' ? '비활성' : '활성' } : x)); return d; }),

  confirmStage: (id) => {
    patch(get, set, (d) => { d.live = d.live.map((l) => (l.id === id ? { ...l, state: '수신 확인', confirmed: true, nextAt: '—' } : l)); return d; });
    get().notify('현재 단계를 확인 처리했습니다.');
  },
  advanceStage: (id) => {
    patch(get, set, (d) => {
      d.live = d.live.map((l) => {
        if (l.id !== id) return l;
        const next = Math.min(3, l.currentStage + 1);
        const state = (`${next}단계 진행`) as typeof l.state;
        return { ...l, currentStage: next, state, lastNotifiedAt: '방금' };
      });
      return d;
    });
    get().notify('다음 단계를 즉시 실행했습니다.');
  },
  endReport: (id) => {
    patch(get, set, (d) => { d.live = d.live.map((l) => (l.id === id ? { ...l, state: '종료', nextAt: '—' } : l)); return d; });
    get().notify('보고를 종료했습니다.');
  },
  setKpiFilter: (k) => set({ kpiFilter: k }),
}));
