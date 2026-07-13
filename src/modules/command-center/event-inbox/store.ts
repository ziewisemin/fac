/**
 * ============================================================================
 * 파일: src/modules/command-center/event-inbox/store.ts
 * 목적: 이벤트 인박스 상태 관리 (zustand)
 * 설명: 시나리오/로딩/데이터, 필터(도메인·위험도·상태·담당자·검색·정렬·미확인만),
 *       KPI 카드 필터, 일괄 선택, 상세 드로어, 조치 모달(배정·작업지시·기각·조치요청),
 *       라이브 유입, 토스트를 관리한다. Mock 단계에서 조치(확인·배정·작업지시·기각·
 *       조치요청·일괄)가 이벤트 상태와 처리 이력을 직접 갱신한다. 장비 제어는 승인
 *       기반 "요청"으로만 처리하며 프론트가 직접 제어하지 않는다.
 *       ※ 셀렉터에서 배열을 즉석 생성하면 무한 리렌더가 발생하므로 안정 참조를
 *          선택하고 컴포넌트에서 파생한다.
 * 주요 export: useInboxStore, Filters, KpiCard, ModalKind
 * ============================================================================
 */
import { create } from 'zustand';
import {
  buildInboxData, finalize, makeLiveEvent,
  type InboxData, type InboxEvent, type Domain, type Risk, type InboxStatus, type Scenario, type Timeline, type RelatedKey,
} from './mock';

/** KPI 카드 클릭 → 목록 필터 프리셋 */
export type KpiCard = null | 'unseen' | 'unassigned' | 'high' | 'sla';
/** 조치 모달 종류 */
export type ModalKind = 'assign' | 'workorder' | 'dismiss' | 'action';
/** 정렬 기준 */
export type SortKey = 'latest' | 'risk' | 'elapsed';

/** 목록 필터 상태 */
export interface Filters {
  domain: Domain | 'all';
  risk: Risk | 'all';
  status: InboxStatus | 'all';
  assignee: string | 'all';
  query: string;
  sort: SortKey;
  onlyOpen: boolean;
}

const DEFAULT_FILTERS: Filters = {
  domain: 'all', risk: 'all', status: 'all', assignee: 'all', query: '', sort: 'latest', onlyOpen: false,
};

interface InboxState {
  scenario: Scenario;
  loading: boolean;
  data: InboxData;
  filters: Filters;
  kpiCard: KpiCard;
  /** 일괄 선택된 이벤트 id */
  selected: string[];
  /** 상세 드로어 대상 id */
  drawerId: string | null;
  /** 관련 대상 미리보기 (드로어 위에 겹쳐 뜨는 focused peek) */
  peek: { key: RelatedKey; eventId: string } | null;
  /** 조치 모달 (종류 + 대상 id 목록) */
  modal: { kind: ModalKind; ids: string[] } | null;
  /** 라이브 유입 카운터 (결정적 id·순번 생성용) */
  liveSeq: number;
  toast: string | null;

  notify: (m: string) => void;
  setScenario: (s: Scenario) => void;
  refresh: () => void;
  setFilters: (patch: Partial<Filters>) => void;
  resetFilters: () => void;
  setKpiCard: (k: KpiCard) => void;
  openEvent: (id: string) => void;
  closeEvent: () => void;
  openPeek: (key: RelatedKey, eventId: string) => void;
  closePeek: () => void;
  toggleSelect: (id: string) => void;
  setSelected: (ids: string[]) => void;
  clearSelect: () => void;
  openModal: (kind: ModalKind, ids: string[]) => void;
  closeModal: () => void;

  /** 라이브 이벤트 1건 유입 (clock: 'HH:MM') */
  ingestLive: (clock: string) => void;

  /** 상태·필드 갱신 + 이력 append */
  updateEvent: (id: string, patch: Partial<InboxEvent>, history?: Omit<Timeline, 'time'> & { time?: string }) => void;
  /** 확인(ack) */
  ack: (ids: string[]) => void;
  /** 담당자 배정 */
  assign: (ids: string[], assignee: string) => void;
  /** 작업 지시 발행 */
  createWorkOrder: (ids: string[], note: string) => void;
  /** 오탐·기각 */
  dismiss: (ids: string[], reason: string) => void;
  /** 조치 요청(설비 정지·재선별·라인 점검 등, 승인 기반) */
  requestAction: (ids: string[], action: string) => void;
}

const initial = buildInboxData('normal');

function loadThen(set: (p: Partial<InboxState>) => void, scenario: Scenario, extra?: Partial<InboxState>) {
  set({ loading: true });
  const data = buildInboxData(scenario);
  window.setTimeout(() => {
    set({
      loading: false, scenario, data,
      filters: DEFAULT_FILTERS, kpiCard: null, selected: [], drawerId: null, peek: null, modal: null,
      ...extra,
    });
  }, 380);
}

/** 현재 시각을 'HH:MM'로 (라이브 이벤트 표기용). Date는 store 밖에서 주입받는다. */
function nowClock(): string {
  const dt = new Date();
  return `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;
}

export const useInboxStore = create<InboxState>((set, get) => ({
  scenario: 'normal',
  loading: false,
  data: initial,
  filters: DEFAULT_FILTERS,
  kpiCard: null,
  selected: [],
  drawerId: null,
  peek: null,
  modal: null,
  liveSeq: 0,
  toast: null,

  notify: (m) => { set({ toast: m }); window.setTimeout(() => set({ toast: null }), 2200); },
  setScenario: (s) => loadThen((p) => set(p), s),
  refresh: () => loadThen((p) => set(p), get().scenario),
  setFilters: (patch) => set({ filters: { ...get().filters, ...patch } }),
  resetFilters: () => set({ filters: DEFAULT_FILTERS, kpiCard: null }),
  setKpiCard: (k) => {
    // KPI 카드 → 대응 필터 프리셋 적용 (토글)
    if (get().kpiCard === k || k === null) { set({ kpiCard: null, filters: DEFAULT_FILTERS }); return; }
    const f: Filters = { ...DEFAULT_FILTERS };
    if (k === 'unseen') { f.status = 'new'; }
    else if (k === 'unassigned') { f.onlyOpen = true; f.assignee = '미지정'; }
    else if (k === 'high') { f.risk = 'high'; f.onlyOpen = true; }
    else if (k === 'sla') { f.onlyOpen = true; f.sort = 'elapsed'; }
    set({ kpiCard: k, filters: f });
  },
  openEvent: (id) => set({ drawerId: id }),
  closeEvent: () => set({ drawerId: null, peek: null }),
  openPeek: (key, eventId) => set({ peek: { key, eventId } }),
  closePeek: () => set({ peek: null }),
  toggleSelect: (id) =>
    set({ selected: get().selected.includes(id) ? get().selected.filter((x) => x !== id) : [...get().selected, id] }),
  setSelected: (ids) => set({ selected: ids }),
  clearSelect: () => set({ selected: [] }),
  openModal: (kind, ids) => set({ modal: { kind, ids } }),
  closeModal: () => set({ modal: null }),

  ingestLive: (clock) => {
    const seq = get().liveSeq + 1;
    const ev = makeLiveEvent(seq, clock || nowClock());
    set({ liveSeq: seq, data: finalize({ ...get().data, events: [ev, ...get().data.events] }) });
  },

  updateEvent: (id, patch, history) =>
    set({
      data: finalize({
        ...get().data,
        events: get().data.events.map((e) =>
          e.id === id
            ? { ...e, ...patch, timeline: history ? [...e.timeline, { time: history.time ?? nowClock(), label: history.label, by: history.by }] : e.timeline }
            : e,
        ),
      }),
    }),

  ack: (ids) =>
    set({
      data: finalize({
        ...get().data,
        events: get().data.events.map((e) =>
          ids.includes(e.id) && e.status === 'new'
            ? { ...e, status: 'ack', timeline: [...e.timeline, { time: nowClock(), label: '관제 확인', by: '관제' }] }
            : e,
        ),
      }),
      selected: [],
    }),

  assign: (ids, assignee) =>
    set({
      data: finalize({
        ...get().data,
        events: get().data.events.map((e) =>
          ids.includes(e.id)
            ? { ...e, assignee, status: e.status === 'new' ? 'assigned' : e.status, timeline: [...e.timeline, { time: nowClock(), label: `담당 배정 · ${assignee}`, by: '관제' }] }
            : e,
        ),
      }),
      selected: [], modal: null,
    }),

  createWorkOrder: (ids, note) =>
    set({
      data: finalize({
        ...get().data,
        events: get().data.events.map((e, i) =>
          ids.includes(e.id)
            ? {
                ...e, status: 'workorder',
                related: { ...e.related, workOrder: e.related.workOrder ?? `WO-${2460 + i}` },
                timeline: [...e.timeline, { time: nowClock(), label: `작업 지시 발행${note ? ` · ${note}` : ''}`, by: '관제' }],
              }
            : e,
        ),
      }),
      selected: [], modal: null,
    }),

  dismiss: (ids, reason) =>
    set({
      data: finalize({
        ...get().data,
        events: get().data.events.map((e) =>
          ids.includes(e.id)
            ? { ...e, status: 'dismissed', timeline: [...e.timeline, { time: nowClock(), label: `오탐·기각${reason ? ` · ${reason}` : ''}`, by: '관제' }] }
            : e,
        ),
      }),
      selected: [], modal: null,
    }),

  requestAction: (ids, action) =>
    set({
      data: finalize({
        ...get().data,
        events: get().data.events.map((e) =>
          ids.includes(e.id)
            ? { ...e, status: e.status === 'new' ? 'ack' : e.status, timeline: [...e.timeline, { time: nowClock(), label: `조치 요청 · ${action} (승인 대기)`, by: '관제' }] }
            : e,
        ),
      }),
      selected: [], modal: null,
    }),
}));
