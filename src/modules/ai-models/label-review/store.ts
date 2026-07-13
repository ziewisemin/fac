/**
 * ============================================================================
 * 파일: src/modules/ai-models/label-review/store.ts
 * 목적: 오탐 검토·라벨링 페이지 상태 관리 (zustand)
 * 설명: 시나리오/로딩/KPI 필터/검토 워크스페이스/일괄 선택/담당자 배정/일괄 검토/
 *       재학습·검증셋 반영 모달/토스트를 관리한다. Mock 단계에서 검토 액션(라벨 확정·
 *       상태 변경·담당자 배정·재학습 후보 등록)이 items를 직접 갱신한다.
 *       ※ 셀렉터에서 배열을 즉석 생성하면 무한 리렌더가 발생하므로 안정 참조를
 *          선택하고 컴포넌트에서 파생한다.
 * 주요 export: useReviewStore, KpiFilter, RetrainMode
 * ============================================================================
 */
import { create } from 'zustand';
import { buildReviewData, reindex, type ReviewData, type ReviewItem, type Scenario, type DetClass, type Priority, type FpCause, type ModelKey, type WsFilter } from './mock';

/** KPI 카드 목록 모달 필터 (주간 재발률은 반복 분석으로 연결하므로 제외) */
export type KpiFilter = null | 'fpPending' | 'fnPending' | 'urgent' | 'unassigned' | 'freeze';
/** 재학습/검증셋 등록 모달 모드 */
export type RetrainMode = 'retrain' | 'freeze';

interface ReviewState {
  scenario: Scenario;
  loading: boolean;
  data: ReviewData;
  kpiFilter: KpiFilter;
  /** 검토 워크스페이스 대상 항목 id (열림) */
  workspaceId: string | null;
  /** 워크스페이스 큐 필터 (반복 오탐 분석 그룹에서 진입 시) */
  wsFilter: WsFilter | null;
  /** 반복 오탐 분석 모달 */
  repeatOpen: boolean;
  /** 일괄 선택된 항목 id */
  selected: string[];
  /** 담당자 배정 모달 (대상 id 목록) */
  assign: { ids: string[] } | null;
  /** 일괄 검토 모달 (대상 id 목록) */
  bulk: { ids: string[] } | null;
  /** 재학습 후보/검증셋 반영 모달 */
  retrain: { mode: RetrainMode; ids: string[] } | null;
  /** 재학습 배치 구성 모달 (대상 모델) */
  batch: { modelKey: ModelKey } | null;
  toast: string | null;

  notify: (m: string) => void;
  setScenario: (s: Scenario) => void;
  refresh: () => void;
  setKpiFilter: (k: KpiFilter) => void;
  openWorkspace: (id: string) => void;
  openWorkspaceFiltered: (filter: WsFilter, id: string) => void;
  clearWsFilter: () => void;
  closeWorkspace: () => void;
  openRepeat: () => void;
  closeRepeat: () => void;
  toggleSelect: (id: string) => void;
  setSelected: (ids: string[]) => void;
  clearSelect: () => void;
  openAssign: (ids: string[]) => void;
  closeAssign: () => void;
  openBulk: (ids: string[]) => void;
  closeBulk: () => void;
  openRetrain: (mode: RetrainMode, ids: string[]) => void;
  closeRetrain: () => void;
  openBatch: (modelKey: ModelKey) => void;
  closeBatch: () => void;
  updateItem: (id: string, patch: Partial<ReviewItem>) => void;
  /** 담당자·우선순위 일괄 배정 */
  assignItems: (ids: string[], assignee: string, priority: Priority) => void;
  /** 검토 완료 처리 (작업자 확정 클래스 + 오탐 원인 반영) */
  completeReview: (id: string, workerVerdict: DetClass, reason?: string, memo?: string, fpCause?: FpCause) => void;
  /** 재학습 후보로 표시 (원인 태깅과 함께) */
  markRetrain: (ids: string[]) => void;
}

const initial = buildReviewData('normal');

function loadThen(set: (p: Partial<ReviewState>) => void, scenario: Scenario, extra?: Partial<ReviewState>) {
  set({ loading: true });
  const data = buildReviewData(scenario);
  window.setTimeout(() => {
    set({
      loading: false, scenario, data,
      kpiFilter: null, workspaceId: null, wsFilter: null, repeatOpen: false, selected: [],
      assign: null, bulk: null, retrain: null, batch: null,
      ...extra,
    });
  }, 420);
}

export const useReviewStore = create<ReviewState>((set, get) => ({
  scenario: 'normal',
  loading: false,
  data: initial,
  kpiFilter: null,
  workspaceId: null,
  wsFilter: null,
  repeatOpen: false,
  selected: [],
  assign: null,
  bulk: null,
  retrain: null,
  batch: null,
  toast: null,

  notify: (m) => { set({ toast: m }); window.setTimeout(() => set({ toast: null }), 2400); },
  setScenario: (s) => loadThen((p) => set(p), s),
  refresh: () => loadThen((p) => set(p), get().scenario),
  setKpiFilter: (k) => set({ kpiFilter: k }),
  openWorkspace: (id) => set({ workspaceId: id }),
  openWorkspaceFiltered: (filter, id) => set({ wsFilter: filter, workspaceId: id }),
  clearWsFilter: () => set({ wsFilter: null }),
  closeWorkspace: () => set({ workspaceId: null, wsFilter: null }),
  openRepeat: () => set({ repeatOpen: true }),
  closeRepeat: () => set({ repeatOpen: false }),
  toggleSelect: (id) =>
    set({ selected: get().selected.includes(id) ? get().selected.filter((x) => x !== id) : [...get().selected, id] }),
  setSelected: (ids) => set({ selected: ids }),
  clearSelect: () => set({ selected: [] }),
  openAssign: (ids) => set({ assign: { ids } }),
  closeAssign: () => set({ assign: null }),
  openBulk: (ids) => set({ bulk: { ids } }),
  closeBulk: () => set({ bulk: null }),
  openRetrain: (mode, ids) => set({ retrain: { mode, ids } }),
  closeRetrain: () => set({ retrain: null }),
  openBatch: (modelKey) => set({ batch: { modelKey } }),
  closeBatch: () => set({ batch: null }),
  updateItem: (id, patch) =>
    set({ data: reindex({ ...get().data, items: get().data.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) }) }),
  assignItems: (ids, assignee, priority) =>
    set({
      data: reindex({
        ...get().data,
        items: get().data.items.map((i) =>
          ids.includes(i.id) ? { ...i, assignee, priority, status: i.status === 'new' ? 'assigned' : i.status } : i,
        ),
      }),
    }),
  completeReview: (id, workerVerdict, reason, memo, fpCause) =>
    set({
      data: reindex({
        ...get().data,
        items: get().data.items.map((i) =>
          i.id === id
            ? { ...i, status: 'done', workerVerdict, reason: reason ?? i.reason, memo: memo ?? i.memo, fpCause: fpCause ?? i.fpCause }
            : i,
        ),
      }),
    }),
  markRetrain: (ids) =>
    set({
      data: reindex({
        ...get().data,
        items: get().data.items.map((i) => (ids.includes(i.id) ? { ...i, retrainCandidate: true, status: 'retrain' } : i)),
      }),
    }),
}));
