/**
 * ============================================================================
 * 파일: src/modules/safety/store.ts
 * 목적: 안전 관리 페이지 상태 관리 (zustand)
 * 설명: 시나리오/로딩/드로어/모달/토스트/KPI·구역 선택을 관리한다. Mock 단계에서는
 *       조치(확인·배정·방송·작업지시·에스컬레이션 등)가 이벤트 상태와 처리 이력을
 *       직접 갱신한다.
 *       ※ 셀렉터에서 배열을 즉석 생성하면 무한 리렌더가 발생하므로 안정 참조를
 *          선택하고 컴포넌트에서 파생한다.
 * 주요 export: useSafetyStore, ModalKind, KpiFilter
 * ============================================================================
 */
import { create } from 'zustand';
import { buildSafetyData, type SafetyData, type SafetyEvent, type Scenario } from './mock';

export type ModalKind =
  | 'assign' | 'fieldCheck' | 'broadcast' | 'workorder' | 'escalate'
  | 'falsePositive' | 'close' | 'memo' | 'incident' | 'emergencyCall';
export type KpiFilter = null | 'urgent' | 'ppe' | 'intrusion' | 'open' | 'accidentFree';

interface SafetyState {
  scenario: Scenario;
  loading: boolean;
  data: SafetyData;
  kpiFilter: KpiFilter;
  /** 실시간 위험 영상에서 보고 있는 이벤트 id (null이면 자동: 최고 위험) */
  liveEventId: string | null;
  drawerEventId: string | null;
  zoneModalId: string | null;
  /** 실시간 위험 영상 모니터 모달 (focus: 처음 선택할 피드 id) */
  visionWall: { focus: string | null } | null;
  /** 안전 이벤트 추세 모달 */
  trendOpen: boolean;
  /** 감시 장치 상세 모달 (카메라 id) */
  cameraModalId: string | null;
  /** 이벤트 영상 크게 보기 모달 (이벤트 id) */
  videoModalId: string | null;
  modal: { kind: ModalKind; eventId?: string } | null;
  toast: string | null;

  notify: (m: string) => void;
  setScenario: (s: Scenario) => void;
  refresh: () => void;
  setKpiFilter: (k: KpiFilter) => void;
  setLiveEvent: (id: string | null) => void;
  openEvent: (id: string) => void;
  closeEvent: () => void;
  openZone: (id: string) => void;
  closeZone: () => void;
  openVisionWall: (focus?: string | null) => void;
  closeVisionWall: () => void;
  openTrend: () => void;
  closeTrend: () => void;
  openCamera: (id: string) => void;
  closeCamera: () => void;
  openVideoModal: (id: string) => void;
  closeVideoModal: () => void;
  openModal: (kind: ModalKind, ref?: { eventId?: string }) => void;
  closeModal: () => void;
  updateEvent: (id: string, patch: Partial<SafetyEvent>) => void;
  /** 처리 이력에 한 단계를 추가한다 (Mock: 시각은 최신 수신 시각 사용) */
  appendHistory: (id: string, label: string, by?: string) => void;
}

const initial = buildSafetyData('normal');

function loadThen(set: (p: Partial<SafetyState>) => void, scenario: Scenario, extra?: Partial<SafetyState>) {
  set({ loading: true });
  const data = buildSafetyData(scenario);
  window.setTimeout(() => {
    set({
      loading: false, scenario, data,
      kpiFilter: null, liveEventId: null, drawerEventId: null, zoneModalId: null, visionWall: null, trendOpen: false, cameraModalId: null, videoModalId: null,
      ...extra,
    });
  }, 420);
}

export const useSafetyStore = create<SafetyState>((set, get) => ({
  scenario: 'normal',
  loading: false,
  data: initial,
  kpiFilter: null,
  liveEventId: null,
  drawerEventId: null,
  zoneModalId: null,
  visionWall: null,
  trendOpen: false,
  cameraModalId: null,
  videoModalId: null,
  modal: null,
  toast: null,

  notify: (m) => { set({ toast: m }); window.setTimeout(() => set({ toast: null }), 2400); },
  setScenario: (s) => loadThen((p) => set(p), s),
  refresh: () => loadThen((p) => set(p), get().scenario),
  setKpiFilter: (k) => set({ kpiFilter: k }),
  setLiveEvent: (id) => set({ liveEventId: id }),
  openEvent: (id) => set({ drawerEventId: id }),
  closeEvent: () => set({ drawerEventId: null }),
  openZone: (id) => set({ zoneModalId: id }),
  closeZone: () => set({ zoneModalId: null }),
  openVisionWall: (focus = null) => set({ visionWall: { focus } }),
  closeVisionWall: () => set({ visionWall: null }),
  openTrend: () => set({ trendOpen: true }),
  closeTrend: () => set({ trendOpen: false }),
  openCamera: (id) => set({ cameraModalId: id }),
  closeCamera: () => set({ cameraModalId: null }),
  openVideoModal: (id) => set({ videoModalId: id }),
  closeVideoModal: () => set({ videoModalId: null }),
  openModal: (kind, ref) => set({ modal: { kind, ...ref } }),
  closeModal: () => set({ modal: null }),
  updateEvent: (id, patch) =>
    set({ data: { ...get().data, events: get().data.events.map((e) => (e.id === id ? { ...e, ...patch } : e)) } }),
  appendHistory: (id, label, by) =>
    set({
      data: {
        ...get().data,
        events: get().data.events.map((e) =>
          e.id === id ? { ...e, history: [...e.history, { time: get().data.freshness.lastEvent.slice(0, 5), label, by }] } : e,
        ),
      },
    }),
}));
