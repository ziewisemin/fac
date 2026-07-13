/**
 * ============================================================================
 * 파일: src/modules/workflow/rules/store.ts
 * 목적: 업무 진행 설정(자동화 규칙) 상태 관리 (zustand)
 * 설명: 시나리오/로딩/데이터, 필터, 규칙 편집 드로어(신규·편집), 활성/비활성 토글,
 *       복제·삭제·저장, KPI 목록 모달, 토스트를 관리한다. 저장 후 finalize로 KPI를
 *       재파생해 카드=목록 정합을 유지한다. 고위험 액션이 포함되고 승인 수준이
 *       '자동 실행'이면 저장 시 경고한다(자동 실행 금지 원칙).
 * 주요 export: useRulesStore, RulesFilters, RulesKpiFilter
 * ============================================================================
 */
import { create } from 'zustand';
import { buildRulesData, finalize, ACTION_BY_ID, type RulesData, type Scenario, type AutoRule, type RuleStatus } from './mock';

export type RulesKpiFilter = null | 'active' | 'inactive' | 'failed' | 'approvalWait';
export interface RulesFilters { q: string; domain: string; status: string; trigger: string }
export const EMPTY_FILTERS: RulesFilters = { q: '', domain: '전체', status: '전체', trigger: '전체' };

interface RulesState {
  scenario: Scenario;
  loading: boolean;
  data: RulesData;
  filters: RulesFilters;
  editorId: string | null; // 'new' | rule id | null
  kpiFilter: RulesKpiFilter;
  toast: string | null;

  notify: (m: string) => void;
  setScenario: (s: Scenario) => void;
  refresh: () => void;
  setFilter: (p: Partial<RulesFilters>) => void;
  resetFilters: () => void;

  openEditor: (id: string) => void;
  closeEditor: () => void;
  saveRule: (rule: AutoRule) => void;
  duplicateRule: (id: string) => void;
  deleteRule: (id: string) => void;
  toggleActive: (id: string) => void;
  runNow: (id: string) => void;
  setKpiFilter: (k: RulesKpiFilter) => void;
}

let seq = 0;
const uid = () => `AR-${(90 + ++seq).toString()}`;
const initial = buildRulesData('normal');

function loadThen(set: (p: Partial<RulesState>) => void, scenario: Scenario, extra?: Partial<RulesState>) {
  set({ loading: true });
  const data = buildRulesData(scenario);
  window.setTimeout(() => set({ loading: false, scenario, data, editorId: null, kpiFilter: null, ...extra }), 400);
}
function patch(get: () => RulesState, set: (p: Partial<RulesState>) => void, mutate: (d: RulesData) => RulesData) {
  set({ data: finalize(mutate({ ...get().data })) });
}

export const useRulesStore = create<RulesState>((set, get) => ({
  scenario: 'normal', loading: false, data: initial, filters: EMPTY_FILTERS, editorId: null, kpiFilter: null, toast: null,

  notify: (m) => { set({ toast: m }); window.setTimeout(() => set({ toast: null }), 2600); },
  setScenario: (s) => loadThen((p) => set(p), s),
  refresh: () => loadThen((p) => set(p), get().scenario),
  setFilter: (p) => set({ filters: { ...get().filters, ...p } }),
  resetFilters: () => set({ filters: EMPTY_FILTERS }),

  openEditor: (id) => set({ editorId: id }),
  closeEditor: () => set({ editorId: null }),
  saveRule: (rule) => {
    const exists = get().data.rules.some((r) => r.id === rule.id);
    const finalId = rule.id || uid();
    const toSave = { ...rule, id: finalId, version: exists ? rule.version + 1 : 1 };
    patch(get, set, (d) => { d.rules = exists ? d.rules.map((r) => (r.id === finalId ? toSave : r)) : [...d.rules, toSave]; return d; });
    set({ editorId: null });
    // 고위험 + 자동 실행 경고
    const highAuto = toSave.actions.some((a) => ACTION_BY_ID[a]?.highRisk) && toSave.approval === '자동 실행';
    get().notify(highAuto ? '⚠ 고위험 액션은 자동 실행할 수 없어 승인 요청으로 저장됩니다.' : exists ? '규칙이 저장되었습니다.' : '규칙이 추가되었습니다.');
  },
  duplicateRule: (id) => {
    const src = get().data.rules.find((r) => r.id === id);
    if (!src) return;
    const copy: AutoRule = { ...src, id: uid(), name: `${src.name} (복제)`, status: '초안', runCount: 0, lastResult: '없음', lastRun: '—', version: 1, history: [] };
    patch(get, set, (d) => { d.rules = [...d.rules, copy]; return d; });
    get().notify('규칙을 복제했습니다. (초안)');
  },
  deleteRule: (id) => {
    patch(get, set, (d) => { d.rules = d.rules.filter((r) => r.id !== id); return d; });
    set({ editorId: null });
    get().notify('규칙이 삭제되었습니다.');
  },
  toggleActive: (id) => {
    patch(get, set, (d) => {
      d.rules = d.rules.map((r) => {
        if (r.id !== id) return r;
        const next: RuleStatus = r.status === '활성' ? '비활성' : '활성';
        return { ...r, status: next };
      });
      return d;
    });
  },
  runNow: (id) => {
    patch(get, set, (d) => {
      d.rules = d.rules.map((r) => (r.id === id ? { ...r, lastRun: '방금', lastResult: '성공', runCount: r.runCount + 1, history: [{ time: '방금', trigger: '수동 실행', actions: r.actions, approval: r.approval === '자동 실행' ? '자동' : r.approval, result: '성공', ms: 400 }, ...r.history] } : r));
      return d;
    });
    get().notify('규칙을 수동 실행했습니다.');
  },
  setKpiFilter: (k) => set({ kpiFilter: k }),
}));
