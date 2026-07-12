/**
 * ============================================================================
 * 파일: src/modules/quality/store.ts
 * 목적: 품질 검사 페이지 상태 관리 (zustand)
 * 설명:
 *   - 시나리오/로딩/필터/선택 상태/드로어/모달을 관리한다.
 *   - Mock 단계에서는 데이터를 스토어에 보관하고 액션(판정·재검·격리 등)이
 *     defect 상태를 직접 갱신한다. 추후 API 연결 시 이 부분만 mutation으로 교체.
 * 주요 export: useQualityStore, ModalKind, KpiFilter
 * ============================================================================
 */
import { create } from 'zustand';
import { buildQualityData, reconcile, type Defect, type QualityData, type Scenario } from './mock';

export type ModalKind =
  | 'judge' | 'recheck' | 'isolate' | 'assign' | 'workorder' | 'falsePositive' | 'shipHold' | 'memo';
export type KpiFilter = null | 'pending' | 'urgent' | 'stations';

interface QualityState {
  scenario: Scenario;
  loading: boolean;
  data: QualityData;
  kpiFilter: KpiFilter;
  typeFilter: string | null;
  drawerDefectId: string | null;
  drawerStationId: string | null;
  liveStationId: string;
  modal: { kind: ModalKind; defectId?: string } | null;
  toast: string | null;

  notify: (msg: string) => void;
  setScenario: (s: Scenario) => void;
  refresh: () => void;
  setKpiFilter: (k: KpiFilter) => void;
  setTypeFilter: (t: string | null) => void;
  openDefect: (id: string) => void;
  closeDefect: () => void;
  openStation: (id: string) => void;
  closeStation: () => void;
  setLiveStation: (id: string) => void;
  openModal: (kind: ModalKind, defectId?: string) => void;
  closeModal: () => void;
  updateDefect: (id: string, patch: Partial<Defect>) => void;
}

const initialData = buildQualityData('normal');

/** 로딩 연출 후 데이터를 적용한다. (시나리오 전환·새로고침 공용) */
function loadThen(set: (p: Partial<QualityState>) => void, scenario: Scenario, extra?: Partial<QualityState>) {
  set({ loading: true });
  const data = buildQualityData(scenario);
  window.setTimeout(() => {
    set({
      loading: false,
      scenario,
      data,
      liveStationId: data.stations[0]?.id ?? '',
      kpiFilter: null,
      typeFilter: null,
      drawerDefectId: null,
      drawerStationId: null,
      ...extra,
    });
  }, 420);
}

export const useQualityStore = create<QualityState>((set, get) => ({
  scenario: 'normal',
  loading: false,
  data: initialData,
  kpiFilter: null,
  typeFilter: null,
  drawerDefectId: null,
  drawerStationId: null,
  liveStationId: initialData.stations[0]?.id ?? '',
  modal: null,
  toast: null,

  notify: (msg) => {
    set({ toast: msg });
    window.setTimeout(() => set({ toast: null }), 2400);
  },
  setScenario: (s) => loadThen((p) => set(p), s),
  refresh: () => loadThen((p) => set(p), get().scenario),
  // KPI 카드 클릭 → 목록 모달 오픈(설정), 모달 닫기 → null
  setKpiFilter: (k) => set({ kpiFilter: k }),
  setTypeFilter: (t) => set({ typeFilter: get().typeFilter === t ? null : t }),
  openDefect: (id) => set({ drawerDefectId: id }),
  closeDefect: () => set({ drawerDefectId: null }),
  openStation: (id) => set({ drawerStationId: id }),
  closeStation: () => set({ drawerStationId: null }),
  setLiveStation: (id) => set({ liveStationId: id }),
  openModal: (kind, defectId) => set({ modal: { kind, defectId } }),
  closeModal: () => set({ modal: null }),
  updateDefect: (id, patch) =>
    set({
      // 불량 상태가 바뀌면 KPI(미처리/긴급)·주요 불량 유형을 재파생해 목록과 정합을 유지한다.
      data: reconcile({
        ...get().data,
        defects: get().data.defects.map((d) => (d.id === id ? { ...d, ...patch } : d)),
      }),
    }),
}));
