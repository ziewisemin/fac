/**
 * ============================================================================
 * 파일: src/modules/environment/store.ts
 * 목적: 환경 관리 페이지 상태 관리 (zustand)
 * 설명: 시나리오/로딩/드로어/모달/토스트/KPI 필터/차트·설비 선택을 관리한다.
 *       Mock 단계에서는 조치(확인·배정·현장 점검·작업 지시·조치 기록·종료 등)가
 *       이벤트 상태와 처리 이력을 직접 갱신한다.
 *       ※ 셀렉터에서 배열을 즉석 생성하면 무한 리렌더가 발생하므로 안정 참조를
 *          선택하고 컴포넌트에서 파생한다.
 * 주요 export: useEnvStore, ModalKind, KpiFilter, EventFocus
 * ============================================================================
 */
import { create } from 'zustand';
import { buildEnvData, type EnvData, type EnvEvent, type MetricKey, type Scenario } from './mock';

/** 조치 모달 종류 */
export type ModalKind = 'assign' | 'fieldCheck' | 'workorder' | 'actionResult' | 'falsePositive' | 'close' | 'memo';
/** KPI 카드 목록 모달 필터 (분진/SOx는 추세 모달로 연결하므로 제외) */
export type KpiFilter = null | 'exceed' | 'near' | 'facility' | 'sensor';
/** 환경 이벤트 표 교차 필터 (주요 원인·반복 배출구 클릭) */
export type EventFocus = { kind: 'cause'; value: string } | { kind: 'point'; value: string } | null;

interface EnvState {
  scenario: Scenario;
  loading: boolean;
  data: EnvData;
  kpiFilter: KpiFilter;
  drawerEventId: string | null;
  facilityModalId: string | null;
  /** 센서 상세 모달 (센서 id) */
  sensorModalId: string | null;
  /** 환경 보고서 미리보기 모달 */
  reportOpen: boolean;
  /** 배출 추세 모달 (열림 + 초기 선택 항목) */
  trend: { item: MetricKey } | null;
  /** Vision 영상 모니터 모달 (focus: 처음 선택할 피드 id) */
  visionWall: { focus: string | null } | null;
  /** 주요 원인·반복 배출구 클릭 → 관련 이벤트 드릴다운 모달 */
  eventFocus: EventFocus;
  modal: { kind: ModalKind; eventId?: string } | null;
  toast: string | null;

  notify: (m: string) => void;
  setScenario: (s: Scenario) => void;
  refresh: () => void;
  setKpiFilter: (k: KpiFilter) => void;
  openEvent: (id: string) => void;
  closeEvent: () => void;
  openFacility: (id: string) => void;
  closeFacility: () => void;
  openSensor: (id: string) => void;
  closeSensor: () => void;
  openReport: () => void;
  closeReport: () => void;
  openTrend: (item?: MetricKey) => void;
  closeTrend: () => void;
  openVisionWall: (focus?: string | null) => void;
  closeVisionWall: () => void;
  setEventFocus: (f: EventFocus) => void;
  openModal: (kind: ModalKind, ref?: { eventId?: string }) => void;
  closeModal: () => void;
  updateEvent: (id: string, patch: Partial<EnvEvent>) => void;
  appendHistory: (id: string, label: string, by?: string) => void;
}

const initial = buildEnvData('normal');

function loadThen(set: (p: Partial<EnvState>) => void, scenario: Scenario, extra?: Partial<EnvState>) {
  set({ loading: true });
  const data = buildEnvData(scenario);
  window.setTimeout(() => {
    set({
      loading: false, scenario, data,
      kpiFilter: null, drawerEventId: null, facilityModalId: null, sensorModalId: null, reportOpen: false, trend: null, visionWall: null, eventFocus: null,
      ...extra,
    });
  }, 420);
}

export const useEnvStore = create<EnvState>((set, get) => ({
  scenario: 'normal',
  loading: false,
  data: initial,
  kpiFilter: null,
  drawerEventId: null,
  facilityModalId: null,
  sensorModalId: null,
  reportOpen: false,
  trend: null,
  visionWall: null,
  eventFocus: null,
  modal: null,
  toast: null,

  notify: (m) => { set({ toast: m }); window.setTimeout(() => set({ toast: null }), 2400); },
  setScenario: (s) => loadThen((p) => set(p), s),
  refresh: () => loadThen((p) => set(p), get().scenario),
  setKpiFilter: (k) => set({ kpiFilter: k }),
  openEvent: (id) => set({ drawerEventId: id }),
  closeEvent: () => set({ drawerEventId: null }),
  openFacility: (id) => set({ facilityModalId: id }),
  closeFacility: () => set({ facilityModalId: null }),
  openSensor: (id) => set({ sensorModalId: id }),
  closeSensor: () => set({ sensorModalId: null }),
  openReport: () => set({ reportOpen: true }),
  closeReport: () => set({ reportOpen: false }),
  openTrend: (item = 'sox') => set({ trend: { item } }),
  closeTrend: () => set({ trend: null }),
  openVisionWall: (focus = null) => set({ visionWall: { focus } }),
  closeVisionWall: () => set({ visionWall: null }),
  setEventFocus: (f) => set({ eventFocus: f }),
  openModal: (kind, ref) => set({ modal: { kind, ...ref } }),
  closeModal: () => set({ modal: null }),
  updateEvent: (id, patch) =>
    set({ data: { ...get().data, events: get().data.events.map((e) => (e.id === id ? { ...e, ...patch } : e)) } }),
  appendHistory: (id, label, by) =>
    set({
      data: {
        ...get().data,
        events: get().data.events.map((e) =>
          e.id === id ? { ...e, history: [...e.history, { time: get().data.freshness.lastRecv.slice(0, 5), label, by }] } : e,
        ),
      },
    }),
}));
