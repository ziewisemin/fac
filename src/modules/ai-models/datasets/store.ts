/**
 * ============================================================================
 * 파일: src/modules/ai-models/datasets/store.ts
 * 목적: 학습 데이터 관리 페이지 상태 관리 (zustand)
 * 설명: 시나리오/로딩/KPI 필터/데이터셋 드로어/학습 작업 모달/GPU 모달/생성·동결
 *       모달/토스트를 관리한다. Mock 단계에서 데이터셋 추가·동결 등은 낙관적으로
 *       상태를 갱신하거나 토스트만 띄운다. 학습 진행/로그는 mock.ts의 정적 시뮬레이션.
 *       ※ 셀렉터에서 배열을 즉석 생성하면 무한 리렌더가 발생하므로 안정 참조를
 *          선택하고 컴포넌트에서 파생한다.
 * 주요 export: useDatasetStore, KpiFilter
 * ============================================================================
 */
import { create } from 'zustand';
import { buildDatasetData, finalizeData, type DatasetData, type Dataset, type IngestJob, type JobStatus, type Scenario } from './mock';

/** KPI 카드 목록 모달 필터 */
export type KpiFilter = null | 'all' | 'available' | 'reviewing' | 'lackClass' | 'running' | 'gpu';
/** 품질 이슈 조치 종류 */
export type QualityFix = 'dedup' | 'dropCorrupt' | 'lowResRecollect' | 'reReview' | 'recheck';

interface DatasetState {
  scenario: Scenario;
  loading: boolean;
  data: DatasetData;
  kpiFilter: KpiFilter;
  /** 데이터셋 상세 드로어 */
  drawerId: string | null;
  /** 학습 작업 상세/생성 모달 (jobId 있으면 상세, 없으면 생성) */
  jobModal: { jobId?: string; create?: boolean } | null;
  /** 데이터셋 생성 모달 */
  createOpen: boolean;
  /** 데이터 업로드 모달 */
  uploadOpen: boolean;
  /** 소스에서 수집 모달 */
  collectOpen: boolean;
  /** 수집 데이터 → 데이터셋 배정 모달 (대상 수집 작업 id) */
  assignIngestId: string | null;
  /** 검증셋 동결 모달 (대상 데이터셋 id) */
  freezeId: string | null;
  /** 검증셋 동결 해제 모달 (승인 기반) */
  unfreezeId: string | null;
  /** 데이터 증강 설정 모달 */
  augmentId: string | null;
  /** 데이터셋 내보내기 모달 */
  exportId: string | null;
  toast: string | null;

  notify: (m: string) => void;
  setScenario: (s: Scenario) => void;
  refresh: () => void;
  setKpiFilter: (k: KpiFilter) => void;
  openDrawer: (id: string) => void;
  closeDrawer: () => void;
  openJob: (jobId: string) => void;
  openJobCreate: () => void;
  closeJob: () => void;
  openCreate: () => void;
  closeCreate: () => void;
  openUpload: () => void;
  closeUpload: () => void;
  openCollect: () => void;
  closeCollect: () => void;
  openAssign: (ingestId: string) => void;
  closeAssign: () => void;
  openFreeze: (id: string) => void;
  closeFreeze: () => void;
  openUnfreeze: (id: string) => void;
  closeUnfreeze: () => void;
  openAugment: (id: string) => void;
  closeAugment: () => void;
  openExport: (id: string) => void;
  closeExport: () => void;
  addDataset: (ds: Dataset) => void;
  addIngestJob: (job: IngestJob) => void;
  /** 수집 데이터를 데이터셋에 배정 (배정 완료 + 대상 데이터셋 샘플 반영) */
  assignIngest: (ingestId: string, datasetName: string) => void;
  freezeDataset: (id: string, freezeBy: string) => void;
  /** 검증셋 동결 해제 (승인 기반) */
  unfreezeDataset: (id: string) => void;
  /** 품질 이슈 조치 (중복 제거·손상 제외·재수집·재검수·재검사) */
  remediateQuality: (id: string, fix: QualityFix) => void;
  /** 학습 작업 상태 변경 (일시정지·재개·취소·재시작) */
  setJobStatus: (jobId: string, status: JobStatus) => void;
}

const initial = buildDatasetData('normal');

function loadThen(set: (p: Partial<DatasetState>) => void, scenario: Scenario, extra?: Partial<DatasetState>) {
  set({ loading: true });
  const data = buildDatasetData(scenario);
  window.setTimeout(() => {
    set({
      loading: false, scenario, data,
      kpiFilter: null, drawerId: null, jobModal: null, createOpen: false,
      uploadOpen: false, collectOpen: false, assignIngestId: null, freezeId: null,
      unfreezeId: null, augmentId: null, exportId: null,
      ...extra,
    });
  }, 420);
}

export const useDatasetStore = create<DatasetState>((set, get) => ({
  scenario: 'normal',
  loading: false,
  data: initial,
  kpiFilter: null,
  drawerId: null,
  jobModal: null,
  createOpen: false,
  uploadOpen: false,
  collectOpen: false,
  assignIngestId: null,
  freezeId: null,
  unfreezeId: null,
  augmentId: null,
  exportId: null,
  toast: null,

  notify: (m) => { set({ toast: m }); window.setTimeout(() => set({ toast: null }), 2400); },
  setScenario: (s) => loadThen((p) => set(p), s),
  refresh: () => loadThen((p) => set(p), get().scenario),
  setKpiFilter: (k) => set({ kpiFilter: k }),
  openDrawer: (id) => set({ drawerId: id }),
  closeDrawer: () => set({ drawerId: null }),
  openJob: (jobId) => set({ jobModal: { jobId } }),
  openJobCreate: () => set({ jobModal: { create: true } }),
  closeJob: () => set({ jobModal: null }),
  openCreate: () => set({ createOpen: true }),
  closeCreate: () => set({ createOpen: false }),
  openUpload: () => set({ uploadOpen: true }),
  closeUpload: () => set({ uploadOpen: false }),
  openCollect: () => set({ collectOpen: true }),
  closeCollect: () => set({ collectOpen: false }),
  openAssign: (ingestId) => set({ assignIngestId: ingestId }),
  closeAssign: () => set({ assignIngestId: null }),
  openFreeze: (id) => set({ freezeId: id }),
  closeFreeze: () => set({ freezeId: null }),
  openUnfreeze: (id) => set({ unfreezeId: id }),
  closeUnfreeze: () => set({ unfreezeId: null }),
  openAugment: (id) => set({ augmentId: id }),
  closeAugment: () => set({ augmentId: null }),
  openExport: (id) => set({ exportId: id }),
  closeExport: () => set({ exportId: null }),
  // 낙관적 갱신 후 finalizeData로 KPI를 재계산해 카드=목록 정합을 유지한다.
  addDataset: (ds) => set({ data: finalizeData({ ...get().data, datasets: [ds, ...get().data.datasets] }) }),
  addIngestJob: (job) => set({ data: { ...get().data, ingestJobs: [job, ...get().data.ingestJobs] } }),
  assignIngest: (ingestId, datasetName) =>
    set({
      data: {
        ...get().data,
        ingestJobs: get().data.ingestJobs.map((j) =>
          j.id === ingestId ? { ...j, status: 'assigned', targetDataset: datasetName } : j,
        ),
      },
    }),
  freezeDataset: (id, freezeBy) =>
    set({
      data: finalizeData({
        ...get().data,
        datasets: get().data.datasets.map((x) =>
          x.id === id
            ? {
                ...x,
                status: 'frozen',
                frozen: true,
                split: { ...x.split, frozen: true },
                freeze: { ...x.freeze, frozenAt: '2026-07-12', frozenBy: freezeBy, changeable: false },
              }
            : x,
        ),
      }),
    }),
  unfreezeDataset: (id) =>
    set({
      data: finalizeData({
        ...get().data,
        datasets: get().data.datasets.map((x) =>
          x.id === id
            ? {
                ...x,
                status: 'available',
                frozen: false,
                split: { ...x.split, frozen: false },
                freeze: { ...x.freeze, changeable: true },
              }
            : x,
        ),
      }),
    }),
  // 품질 조치: 지표를 낙관적으로 개선하고(샘플 수 반영) 품질 점수를 재계산한다.
  remediateQuality: (id, fix) =>
    set({
      data: finalizeData({
        ...get().data,
        datasets: get().data.datasets.map((x) => {
          if (x.id !== id) return x;
          const q = { ...x.quality };
          let samples = x.samples;
          if (fix === 'dedup') { samples -= q.duplicate; q.duplicate = 0; }
          else if (fix === 'dropCorrupt') { samples -= q.corrupt; q.corrupt = 0; }
          else if (fix === 'lowResRecollect') { q.lowRes = 0; }
          else if (fix === 'reReview') { q.labelMissingRate = Math.max(0, Math.round(q.labelMissingRate * 0.3 * 10) / 10); }
          const score = Math.min(99, x.qualityScore + (fix === 'recheck' ? 2 : 4));
          const status = score >= 85 ? 'good' : score >= 70 ? 'review' : q.status;
          return { ...x, samples: Math.max(0, samples), quality: { ...q, status }, qualityStatus: status, qualityScore: score };
        }),
      }),
    }),
  setJobStatus: (jobId, status) =>
    set({
      data: finalizeData({
        ...get().data,
        trainingJobs: get().data.trainingJobs.map((j) => (j.id === jobId ? { ...j, status } : j)),
      }),
    }),
}));
