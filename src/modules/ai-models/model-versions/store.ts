/**
 * ============================================================================
 * 파일: src/modules/ai-models/model-versions/store.ts
 * 목적: 모델 버전 관리 페이지 상태 관리 (zustand)
 * 설명: 시나리오/로딩/KPI 필터/모델 상세 드로어/배포·롤백·버전 비교 모달/토스트를
 *       관리한다. Mock 단계에서 배포 요청은 상태를 '배포 중'으로 갱신하고, 승인·반려·
 *       롤백은 개발/배포 상태를 갱신한다. 실제 장치·서버 제어는 승인 기반 "요청"으로만
 *       처리한다.
 *       ※ 셀렉터에서 배열을 즉석 생성하면 무한 리렌더가 발생하므로 안정 참조를
 *          선택하고 컴포넌트에서 파생한다.
 * 주요 export: useModelStore, KpiFilter
 * ============================================================================
 */
import { create } from 'zustand';
import { buildModelData, deriveKpi, type ModelData, type Model, type KpiKey, type Scenario, type DeployState, type DevState, type ValState } from './mock';

/** 모델 배열 변경 후 KPI를 재계산해 카드 숫자 = 목록 개수 정합을 유지한다. */
function withModels(data: ModelData, models: Model[]): ModelData {
  return { ...data, models, kpi: deriveKpi(models) };
}

/** KPI 카드 목록 모달 필터 (KPI 파생 술어와 1:1) */
export type KpiFilter = KpiKey | null;

interface ModelState {
  scenario: Scenario;
  loading: boolean;
  data: ModelData;
  kpiFilter: KpiFilter;
  drawerModelId: string | null;
  deployModelId: string | null;
  rollbackModelId: string | null;
  compareModelId: string | null;
  /** 모델 등록 모달 */
  registerOpen: boolean;
  /** 메타데이터 편집 모달 (모델 id) */
  editModelId: string | null;
  /** 모델 제거·보관·폐기 모달 (모델 id) */
  archiveModelId: string | null;
  /** 모델 아티팩트 내보내기 모달 (모델 id) */
  exportModelId: string | null;
  toast: string | null;

  notify: (m: string) => void;
  setScenario: (s: Scenario) => void;
  refresh: () => void;
  setKpiFilter: (k: KpiFilter) => void;
  openModel: (id: string) => void;
  closeModel: () => void;
  openDeploy: (id: string) => void;
  closeDeploy: () => void;
  openRollback: (id: string) => void;
  closeRollback: () => void;
  openCompare: (id: string) => void;
  closeCompare: () => void;
  openRegister: () => void;
  closeRegister: () => void;
  openEdit: (id: string) => void;
  closeEdit: () => void;
  openArchive: (id: string) => void;
  closeArchive: () => void;
  openExport: (id: string) => void;
  closeExport: () => void;
  patchModel: (id: string, patch: Partial<Model>) => void;
  setDeployState: (id: string, deployState: DeployState, devState?: DevState) => void;
  setValState: (id: string, valState: ValState, devState?: DevState) => void;
  /** 신규 모델(또는 새 버전) 등록 */
  addModel: (m: Model) => void;
  /** 모델 제거(보관·폐기) */
  removeModel: (id: string) => void;
}

const initial = buildModelData('normal');

function loadThen(set: (p: Partial<ModelState>) => void, scenario: Scenario, extra?: Partial<ModelState>) {
  set({ loading: true });
  const data = buildModelData(scenario);
  window.setTimeout(() => {
    set({
      loading: false, scenario, data,
      kpiFilter: null, drawerModelId: null, deployModelId: null, rollbackModelId: null, compareModelId: null,
      registerOpen: false, editModelId: null, archiveModelId: null, exportModelId: null,
      ...extra,
    });
  }, 420);
}

export const useModelStore = create<ModelState>((set, get) => ({
  scenario: 'normal',
  loading: false,
  data: initial,
  kpiFilter: null,
  drawerModelId: null,
  deployModelId: null,
  rollbackModelId: null,
  compareModelId: null,
  registerOpen: false,
  editModelId: null,
  archiveModelId: null,
  exportModelId: null,
  toast: null,

  notify: (m) => { set({ toast: m }); window.setTimeout(() => set({ toast: null }), 2400); },
  setScenario: (s) => loadThen((p) => set(p), s),
  refresh: () => loadThen((p) => set(p), get().scenario),
  setKpiFilter: (k) => set({ kpiFilter: k }),
  openModel: (id) => set({ drawerModelId: id }),
  closeModel: () => set({ drawerModelId: null }),
  openDeploy: (id) => set({ deployModelId: id }),
  closeDeploy: () => set({ deployModelId: null }),
  openRollback: (id) => set({ rollbackModelId: id }),
  closeRollback: () => set({ rollbackModelId: null }),
  openCompare: (id) => set({ compareModelId: id }),
  closeCompare: () => set({ compareModelId: null }),
  openRegister: () => set({ registerOpen: true }),
  closeRegister: () => set({ registerOpen: false }),
  openEdit: (id) => set({ editModelId: id }),
  closeEdit: () => set({ editModelId: null }),
  openArchive: (id) => set({ archiveModelId: id }),
  closeArchive: () => set({ archiveModelId: null }),
  openExport: (id) => set({ exportModelId: id }),
  closeExport: () => set({ exportModelId: null }),
  addModel: (m) => set({ data: withModels(get().data, [m, ...get().data.models]) }),
  removeModel: (id) => set({ data: withModels(get().data, get().data.models.filter((m) => m.id !== id)) }),
  patchModel: (id, patch) =>
    set({ data: withModels(get().data, get().data.models.map((m) => (m.id === id ? { ...m, ...patch } : m))) }),
  setDeployState: (id, deployState, devState) =>
    set({ data: withModels(get().data, get().data.models.map((m) => (m.id === id ? { ...m, deployState, ...(devState ? { devState } : {}) } : m))) }),
  setValState: (id, valState, devState) =>
    set({ data: withModels(get().data, get().data.models.map((m) => (m.id === id ? { ...m, valState, ...(devState ? { devState } : {}) } : m))) }),
}));
