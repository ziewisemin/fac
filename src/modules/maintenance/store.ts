/**
 * ============================================================================
 * 파일: src/modules/maintenance/store.ts
 * 목적: 예지 보전 페이지 상태 관리 (zustand)
 * 설명: 시나리오/로딩/드로어(탭)/모달/토스트/KPI·원인·위험 선택을 관리한다.
 *       Mock 단계에서는 조치(배정·작업 지시·정비 완료 등)가 설비/알람 상태를 직접
 *       갱신한다. 정비 완료 피드백은 AI 학습 반영을 전제로 한 구조를 유지한다.
 *       ※ 셀렉터에서 배열을 즉석 생성하면 무한 리렌더가 발생하므로 안정 참조를
 *          선택하고 컴포넌트에서 파생한다.
 * 주요 export: useMaintStore, ModalKind, KpiFilter, DrawerTab
 * ============================================================================
 */
import { create } from 'zustand';
import { buildMaintenanceData, type Asset, type Alarm, type Grade, type MaintenanceData, type Scenario } from './mock';

export type ModalKind =
  | 'assign' | 'workorder' | 'schedule' | 'observe' | 'falsePositive' | 'inspect' | 'complete' | 'memo';
export type KpiFilter = null | 'critical' | 'maint30' | 'rulManaged' | 'healthLow' | 'visionDetect' | 'dataTags';
export type TrendTab = 'health' | 'anomaly' | 'rul' | 'sensor';
export type DrawerTab = 'overview' | 'timeseries' | 'vision' | 'history' | 'quality';
/** "더 보기" 목록 모달 대상 섹션 */
export type ListKind = 'assets' | 'alarms' | 'priorities' | 'schedule';

interface MaintState {
  scenario: Scenario;
  loading: boolean;
  data: MaintenanceData;
  kpiFilter: KpiFilter;
  causeFilter: string | null;
  riskFilter: Grade | null;
  drawerAssetId: string | null;
  drawerTab: DrawerTab;
  trendAssetId: string;
  trendTab: TrendTab;
  trendRange: string;
  trendModalOpen: boolean;
  visionModalAssetId: string | null;
  /** Vision 실시간 영상 모니터 모달 (focus: 처음 선택할 피드 id) */
  visionWall: { focus: string | null } | null;
  listModal: ListKind | null;
  modal: { kind: ModalKind; assetId?: string; alarmId?: string } | null;
  toast: string | null;

  notify: (m: string) => void;
  setScenario: (s: Scenario) => void;
  refresh: () => void;
  setKpiFilter: (k: KpiFilter) => void;
  setCauseFilter: (c: string | null) => void;
  setRiskFilter: (g: Grade | null) => void;
  openAsset: (id: string, tab?: DrawerTab) => void;
  closeAsset: () => void;
  setDrawerTab: (t: DrawerTab) => void;
  setTrendAsset: (id: string) => void;
  setTrendTab: (t: TrendTab) => void;
  setTrendRange: (r: string) => void;
  openTrendModal: (id: string) => void;
  closeTrendModal: () => void;
  openVisionModal: (id: string) => void;
  closeVisionModal: () => void;
  openVisionWall: (focus?: string | null) => void;
  closeVisionWall: () => void;
  openModal: (kind: ModalKind, ref?: { assetId?: string; alarmId?: string }) => void;
  closeModal: () => void;
  openList: (k: ListKind) => void;
  closeList: () => void;
  updateAsset: (id: string, patch: Partial<Asset>) => void;
  updateAlarm: (id: string, patch: Partial<Alarm>) => void;
  deleteSchedule: (asset: string) => void;
}

const initial = buildMaintenanceData('normal');

function loadThen(set: (p: Partial<MaintState>) => void, scenario: Scenario, extra?: Partial<MaintState>) {
  set({ loading: true });
  const data = buildMaintenanceData(scenario);
  window.setTimeout(() => {
    set({
      loading: false, scenario, data,
      trendAssetId: data.assets[0]?.id ?? '',
      kpiFilter: null, causeFilter: null, riskFilter: null,
      drawerAssetId: null, drawerTab: 'overview', trendModalOpen: false, visionModalAssetId: null, visionWall: null, listModal: null,
      ...extra,
    });
  }, 420);
}

export const useMaintStore = create<MaintState>((set, get) => ({
  scenario: 'normal',
  loading: false,
  data: initial,
  kpiFilter: null,
  causeFilter: null,
  riskFilter: null,
  drawerAssetId: null,
  drawerTab: 'overview',
  trendAssetId: initial.assets[0]?.id ?? '',
  trendTab: 'health',
  trendRange: '최근 24시간',
  trendModalOpen: false,
  visionModalAssetId: null,
  visionWall: null,
  listModal: null,
  modal: null,
  toast: null,

  notify: (m) => { set({ toast: m }); window.setTimeout(() => set({ toast: null }), 2400); },
  setScenario: (s) => loadThen((p) => set(p), s),
  refresh: () => loadThen((p) => set(p), get().scenario),
  setKpiFilter: (k) => set({ kpiFilter: k }),
  setCauseFilter: (c) => set({ causeFilter: c }),
  setRiskFilter: (g) => set({ riskFilter: g }),
  openAsset: (id, tab) => set({ drawerAssetId: id, drawerTab: tab ?? 'overview' }),
  closeAsset: () => set({ drawerAssetId: null }),
  setDrawerTab: (t) => set({ drawerTab: t }),
  setTrendAsset: (id) => set({ trendAssetId: id }),
  setTrendTab: (t) => set({ trendTab: t }),
  setTrendRange: (r) => set({ trendRange: r }),
  // 드로어 위에 겹쳐 열리도록 드로어는 닫지 않는다
  openTrendModal: (id) => set({ trendAssetId: id, trendModalOpen: true }),
  closeTrendModal: () => set({ trendModalOpen: false }),
  openVisionModal: (id) => set({ visionModalAssetId: id }),
  closeVisionModal: () => set({ visionModalAssetId: null }),
  openVisionWall: (focus = null) => set({ visionWall: { focus } }),
  closeVisionWall: () => set({ visionWall: null }),
  openModal: (kind, ref) => set({ modal: { kind, ...ref } }),
  closeModal: () => set({ modal: null }),
  openList: (k) => set({ listModal: k }),
  closeList: () => set({ listModal: null }),
  updateAsset: (id, patch) => set({ data: { ...get().data, assets: get().data.assets.map((a) => (a.id === id ? { ...a, ...patch } : a)) } }),
  updateAlarm: (id, patch) => set({ data: { ...get().data, alarms: get().data.alarms.map((a) => (a.id === id ? { ...a, ...patch } : a)) } }),
  deleteSchedule: (asset) => set({ data: { ...get().data, schedule: get().data.schedule.filter((s) => s.asset !== asset) } }),
}));
