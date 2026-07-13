/**
 * ============================================================================
 * 파일: src/modules/workflow/work-orders/store.ts
 * 목적: 작업 지시 관리 상태 관리 (zustand)
 * 설명: 시나리오/로딩/데이터, 보기 방식(목록·칸반·캘린더), 필터, 상세 드로어,
 *       작업 생성·담당자 배정 모달, 상태 전이(배정·시작·중단·재개·완료 요청·완료
 *       승인·재작업·취소)와 진행 기록 추가, KPI 목록 모달 필터, 토스트를 관리한다.
 *       상태 전이는 orders 배열을 갱신하고 finalize로 KPI를 재파생해 카드=목록 정합을
 *       유지한다. 완료는 요청→검토→승인의 단계를 거쳐 즉시 최종 완료되지 않는다.
 * 주요 export: useWoStore, WoFilters, WoView, WoKpiFilter
 * ============================================================================
 */
import { create } from 'zustand';
import { buildWoData, finalize, type WoData, type Scenario, type WorkOrder, type WoStatus } from './mock';

export type WoView = 'list' | 'kanban' | 'calendar';
export type WoKpiFilter = null | 'urgent' | 'inProgress' | 'waiting' | 'delayed' | 'todayDone';

export interface WoFilters {
  q: string;
  domain: string;   // '전체' | WoDomain
  status: string;   // '전체' | WoStatus
  priority: string; // '전체' | WoPriority
  origin: string;   // '전체' | WoOrigin
  dept: string;     // '전체' | 부서
  dueState: string; // '전체' | '임박' | '초과' | '정상'
}

export const EMPTY_FILTERS: WoFilters = { q: '', domain: '전체', status: '전체', priority: '전체', origin: '전체', dept: '전체', dueState: '전체' };

interface WoState {
  scenario: Scenario;
  loading: boolean;
  data: WoData;
  view: WoView;
  filters: WoFilters;
  selectedId: string | null;
  createOpen: boolean;
  assignForId: string | null;
  kpiFilter: WoKpiFilter;
  toast: string | null;

  notify: (m: string) => void;
  setScenario: (s: Scenario) => void;
  refresh: () => void;
  setView: (v: WoView) => void;
  setFilter: (patch: Partial<WoFilters>) => void;
  resetFilters: () => void;

  openOrder: (id: string) => void;
  closeOrder: () => void;
  openCreate: () => void;
  closeCreate: () => void;
  createOrder: (payload: Partial<WorkOrder> & { plannedStart?: string }) => void;

  openAssign: (id: string) => void;
  closeAssign: () => void;
  assign: (id: string, assignee: string, dept: string) => void;

  setStatus: (id: string, status: WoStatus, note?: string) => void;
  changeDue: (id: string, dueAbs: string, remainMin: number | null) => void;
  addProgress: (id: string, note: string) => void;
  setKpiFilter: (k: WoKpiFilter) => void;
}

let seq = 0;
const uid = () => `WO-NEW-${(++seq).toString().padStart(3, '0')}`;

const initial = buildWoData('normal');

function loadThen(set: (p: Partial<WoState>) => void, scenario: Scenario, extra?: Partial<WoState>) {
  set({ loading: true });
  const data = buildWoData(scenario);
  window.setTimeout(() => set({ loading: false, scenario, data, selectedId: null, createOpen: false, assignForId: null, kpiFilter: null, ...extra }), 400);
}

function patch(get: () => WoState, set: (p: Partial<WoState>) => void, mutate: (d: WoData) => WoData) {
  set({ data: finalize(mutate({ ...get().data })) });
}

/** 상태 전이 시 진행 기록을 함께 남긴다. */
function updateOrder(d: WoData, id: string, fn: (o: WorkOrder) => WorkOrder): WoData {
  d.orders = d.orders.map((o) => (o.id === id ? fn({ ...o }) : o));
  return d;
}

export const useWoStore = create<WoState>((set, get) => ({
  scenario: 'normal',
  loading: false,
  data: initial,
  view: 'list',
  filters: EMPTY_FILTERS,
  selectedId: null,
  createOpen: false,
  assignForId: null,
  kpiFilter: null,
  toast: null,

  notify: (m) => { set({ toast: m }); window.setTimeout(() => set({ toast: null }), 2400); },
  setScenario: (s) => loadThen((p) => set(p), s),
  refresh: () => loadThen((p) => set(p), get().scenario),
  setView: (v) => set({ view: v }),
  setFilter: (p) => set({ filters: { ...get().filters, ...p } }),
  resetFilters: () => set({ filters: EMPTY_FILTERS }),

  openOrder: (id) => set({ selectedId: id }),
  closeOrder: () => set({ selectedId: null }),
  openCreate: () => set({ createOpen: true }),
  closeCreate: () => set({ createOpen: false }),
  createOrder: (payload) => {
    const id = uid();
    const order: WorkOrder = {
      id,
      title: payload.title || '제목 없음',
      desc: payload.desc || '',
      domain: payload.domain || '기타',
      type: payload.type || '일반',
      priority: payload.priority || 'P3',
      status: payload.status || (payload.assignee ? '작업 대기' : '배정 대기'),
      dept: payload.dept || '미지정',
      assignee: payload.assignee ?? null,
      creator: '나',
      origin: payload.origin || '사용자 직접',
      createdAt: '방금',
      dueAbs: payload.dueAbs || '미정',
      dueRemainMin: payload.dueRemainMin ?? null,
      sla: '준수',
      reportStage: 0,
      related: payload.related || [],
      event: payload.event,
      procedure: payload.procedure,
      progress: [
        { time: '방금', actor: '나', kind: '생성', note: payload.origin === 'AI 비서 초안' ? 'AI 비서 초안 불러오기' : payload.origin === '이벤트 생성' ? '이벤트에서 생성' : payload.origin === '정기 작업' ? '정기 작업 복제' : '작업 지시 생성' },
        ...(payload.plannedStart ? [{ time: '방금', actor: '나', kind: '일정', note: `시작 예정 ${payload.plannedStart}` }] : []),
      ],
      attachments: [],
      reworkCount: 0,
    };
    patch(get, set, (d) => { d.orders = [order, ...d.orders]; return d; });
    set({ createOpen: false, selectedId: id });
    get().notify('작업 지시가 생성되었습니다.');
  },

  openAssign: (id) => set({ assignForId: id }),
  closeAssign: () => set({ assignForId: null }),
  assign: (id, assignee, dept) => {
    patch(get, set, (d) => updateOrder(d, id, (o) => ({
      ...o, assignee, dept, status: o.status === '배정 대기' ? '작업 대기' : o.status,
      progress: [...o.progress, { time: '방금', actor: '나', kind: '배정', note: `${assignee} 배정` }],
    })));
    set({ assignForId: null });
    get().notify(`${assignee} 담당자로 배정했습니다.`);
  },

  setStatus: (id, status, note) => {
    const map: Partial<Record<WoStatus, string>> = {
      '진행 중': '작업 시작', '일시 중단': '일시 중단', '완료 검토': '완료 요청', '완료': '완료 승인',
      '재작업': '재작업 요청', '취소': '작업 취소', '작업 대기': '작업 재개',
    };
    patch(get, set, (d) => updateOrder(d, id, (o) => ({
      ...o,
      status,
      startedAt: status === '진행 중' && !o.startedAt ? '방금' : o.startedAt,
      dueRemainMin: status === '완료' || status === '취소' ? null : o.dueRemainMin,
      dueAbs: status === '완료' ? '완료' : status === '취소' ? '취소' : o.dueAbs,
      doneToday: status === '완료' ? true : o.doneToday,
      reworkCount: status === '재작업' ? o.reworkCount + 1 : o.reworkCount,
      progress: [...o.progress, { time: '방금', actor: '나', kind: map[status] || '상태 변경', note: note || '' }],
    })));
    get().notify(`상태를 '${status}'(으)로 변경했습니다.`);
  },

  changeDue: (id, dueAbs, remainMin) => {
    patch(get, set, (d) => updateOrder(d, id, (o) => ({ ...o, dueAbs, dueRemainMin: remainMin, progress: [...o.progress, { time: '방금', actor: '나', kind: '기한 변경', note: dueAbs }] })));
    get().notify('작업 기한을 변경했습니다.');
  },
  addProgress: (id, note) => {
    patch(get, set, (d) => updateOrder(d, id, (o) => ({ ...o, progress: [...o.progress, { time: '방금', actor: '나', kind: '메모', note }] })));
  },
  setKpiFilter: (k) => set({ kpiFilter: k }),
}));
