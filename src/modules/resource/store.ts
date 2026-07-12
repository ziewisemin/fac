/**
 * ============================================================================
 * 파일: src/modules/resource/store.ts
 * 목적: 자원 순환 운영 페이지 상태 관리 (zustand)
 * 설명: 시나리오/로딩/드로어/모달/토스트/KPI 필터/라인·장치·로봇·LOT·SRF 선택,
 *       추세·영상 모니터·제어 요청 모달을 관리한다. Mock 단계에서 조치(확인·배정·
 *       재선별·라인 점검·일시 중지·작업 지시·조치 기록·종료 등)가 이벤트 상태와
 *       처리 이력을 직접 갱신한다. 장비 제어는 승인 기반 "요청"으로만 처리한다.
 *       ※ 셀렉터에서 배열을 즉석 생성하면 무한 리렌더가 발생하므로 안정 참조를
 *          선택하고 컴포넌트에서 파생한다.
 * 주요 export: useRcStore, ModalKind, KpiFilter, CtrlTarget
 * ============================================================================
 */
import { create } from 'zustand';
import { buildRcData, type RcData, type RcEvent, type TrendKey, type Scenario } from './mock';

/** 조치 모달 종류 */
export type ModalKind = 'assign' | 'fieldCheck' | 'resort' | 'lineCheck' | 'workorder' | 'actionResult' | 'falsePositive' | 'close' | 'memo';
/** KPI 카드 목록 모달 필터 (투입/회수율/금속/CO₂는 추세·흐름 모달로 연결하므로 제외) */
export type KpiFilter = null | 'fault' | 'srf';
/** 제어 요청 대상 */
export type CtrlTarget = { deviceId?: string; line?: string; robotId?: string } | null;

interface RcState {
  scenario: Scenario;
  loading: boolean;
  data: RcData;
  kpiFilter: KpiFilter;
  drawerEventId: string | null;
  lineModalId: string | null;
  deviceModalId: string | null;
  robotModalId: string | null;
  /** LOT 추적 모달 (원료/제품 LOT id) */
  lotModalId: string | null;
  /** SRF 생산 LOT 상세 모달 */
  srfModalId: string | null;
  /** 선별 품질 상세 모달 */
  qualityModalId: string | null;
  /** 생산·회수 추세 모달 (열림 + 초기 탭) */
  trend: { key: TrendKey } | null;
  /** AI Vision 영상 모니터 모달 (focus: 처음 선택할 피드 id) */
  visionWall: { focus: string | null } | null;
  /** 장비 제어 요청 모달 (승인 기반 요청 흐름) */
  ctrl: CtrlTarget;
  modal: { kind: ModalKind; eventId?: string } | null;
  toast: string | null;

  notify: (m: string) => void;
  setScenario: (s: Scenario) => void;
  refresh: () => void;
  setKpiFilter: (k: KpiFilter) => void;
  openEvent: (id: string) => void;
  closeEvent: () => void;
  openLine: (id: string) => void;
  closeLine: () => void;
  openDevice: (id: string) => void;
  closeDevice: () => void;
  openRobot: (id: string) => void;
  closeRobot: () => void;
  openLot: (id: string) => void;
  closeLot: () => void;
  openSrf: (id: string) => void;
  closeSrf: () => void;
  openQuality: (id: string) => void;
  closeQuality: () => void;
  openTrend: (key?: TrendKey) => void;
  closeTrend: () => void;
  openVisionWall: (focus?: string | null) => void;
  closeVisionWall: () => void;
  openCtrl: (target: CtrlTarget) => void;
  closeCtrl: () => void;
  openModal: (kind: ModalKind, ref?: { eventId?: string }) => void;
  closeModal: () => void;
  updateEvent: (id: string, patch: Partial<RcEvent>) => void;
  appendHistory: (id: string, label: string, by?: string) => void;
}

const initial = buildRcData('normal');

function loadThen(set: (p: Partial<RcState>) => void, scenario: Scenario, extra?: Partial<RcState>) {
  set({ loading: true });
  const data = buildRcData(scenario);
  window.setTimeout(() => {
    set({
      loading: false, scenario, data,
      kpiFilter: null, drawerEventId: null, lineModalId: null, deviceModalId: null, robotModalId: null,
      lotModalId: null, srfModalId: null, qualityModalId: null, trend: null, visionWall: null, ctrl: null,
      ...extra,
    });
  }, 420);
}

export const useRcStore = create<RcState>((set, get) => ({
  scenario: 'normal',
  loading: false,
  data: initial,
  kpiFilter: null,
  drawerEventId: null,
  lineModalId: null,
  deviceModalId: null,
  robotModalId: null,
  lotModalId: null,
  srfModalId: null,
  qualityModalId: null,
  trend: null,
  visionWall: null,
  ctrl: null,
  modal: null,
  toast: null,

  notify: (m) => { set({ toast: m }); window.setTimeout(() => set({ toast: null }), 2400); },
  setScenario: (s) => loadThen((p) => set(p), s),
  refresh: () => loadThen((p) => set(p), get().scenario),
  setKpiFilter: (k) => set({ kpiFilter: k }),
  openEvent: (id) => set({ drawerEventId: id }),
  closeEvent: () => set({ drawerEventId: null }),
  openLine: (id) => set({ lineModalId: id }),
  closeLine: () => set({ lineModalId: null }),
  openDevice: (id) => set({ deviceModalId: id }),
  closeDevice: () => set({ deviceModalId: null }),
  openRobot: (id) => set({ robotModalId: id }),
  closeRobot: () => set({ robotModalId: null }),
  openLot: (id) => set({ lotModalId: id }),
  closeLot: () => set({ lotModalId: null }),
  openSrf: (id) => set({ srfModalId: id }),
  closeSrf: () => set({ srfModalId: null }),
  openQuality: (id) => set({ qualityModalId: id }),
  closeQuality: () => set({ qualityModalId: null }),
  openTrend: (key = 'recovery') => set({ trend: { key } }),
  closeTrend: () => set({ trend: null }),
  openVisionWall: (focus = null) => set({ visionWall: { focus } }),
  closeVisionWall: () => set({ visionWall: null }),
  openCtrl: (target) => set({ ctrl: target }),
  closeCtrl: () => set({ ctrl: null }),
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
