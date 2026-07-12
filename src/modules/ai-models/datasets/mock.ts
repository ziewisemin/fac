/**
 * ============================================================================
 * 파일: src/modules/ai-models/datasets/mock.ts
 * 목적: 학습 데이터 관리 페이지 Mock 데이터 + 타입 + 시나리오 빌더
 * 설명:
 *   - AI 학습에 사용되는 데이터셋(이미지·영상·시계열·이벤트·텍스트·혼합)과 클래스
 *     분포, 데이터 품질, 검증셋 동결, 버전 이력, 사용 모델, 학습 작업을 통합 관리한다.
 *   - 프론트는 백엔드 통합 API로만 데이터를 받는다(객체 저장소·학습 서버·GPU 직접
 *     연결 안 함). 학습 작업 진행/로그는 Mock 시뮬레이션이며 실제 학습을 돌리지 않는다.
 *   - 정합성 원칙: 데이터셋(datasets)·학습 작업(trainingJobs)·GPU(gpu)를 단일
 *     진실원본으로 두고, KPI·보조 숫자·집계를 파생 함수(deriveKpi/finalize)로 계산한다.
 *     base()와 모든 시나리오 끝에서 호출해 KPI 카드 숫자 = 목록 모달 개수/합계가 항상
 *     일치하게 한다. (전체=datasets.length, 사용가능=status 'available', 검수대기=
 *     'reviewing', 부족 클래스=classes 중 lack 합, 진행 중 학습=job 'running', GPU=usedPct)
 * 주요 export: 각종 타입/라벨 맵, buildDatasetData, SCENARIOS, Scenario
 * ============================================================================
 */

/* ── 라벨/톤 맵 ──────────────────────────────────────────────────────────── */

/** 데이터 유형 */
export type DataType = 'image' | 'clip' | 'timeseries' | 'event' | 'text' | 'mixed';
export const DATA_TYPE: Record<DataType, { label: string; icon: string }> = {
  image: { label: '이미지', icon: 'camera' },
  clip: { label: '영상 클립', icon: 'video' },
  timeseries: { label: '시계열', icon: 'activity' },
  event: { label: '이벤트', icon: 'list-checks' },
  text: { label: '텍스트', icon: 'file-text' },
  mixed: { label: '혼합', icon: 'layers' },
};

/** 데이터셋 상태 (생성 → 폐기) */
export type DatasetStatus =
  | 'creating' | 'collecting' | 'reviewing' | 'available' | 'frozen' | 'needsFix' | 'suspended' | 'discarded';
export const DATASET_STATUS: Record<DatasetStatus, { label: string; tone: string }> = {
  creating: { label: '생성 중', tone: 'neutral' },
  collecting: { label: '수집 중', tone: 'blue' },
  reviewing: { label: '검수 중', tone: 'amber' },
  available: { label: '사용 가능', tone: 'green' },
  frozen: { label: '동결', tone: 'violet' },
  needsFix: { label: '보완 필요', tone: 'amber' },
  suspended: { label: '사용 중지', tone: 'neutral' },
  discarded: { label: '폐기', tone: 'red' },
};

/** 품질 상태 */
export type QualityStatus = 'good' | 'review' | 'needsFix' | 'unusable';
export const QUALITY_STATUS: Record<QualityStatus, { label: string; tone: string }> = {
  good: { label: '양호', tone: 'green' },
  review: { label: '검토 필요', tone: 'blue' },
  needsFix: { label: '보완 필요', tone: 'amber' },
  unusable: { label: '사용 불가', tone: 'red' },
};

/** 학습 작업 상태 */
export type JobStatus = 'queued' | 'running' | 'paused' | 'done' | 'failed' | 'canceled';
export const JOB_STATUS: Record<JobStatus, { label: string; tone: string }> = {
  queued: { label: '대기', tone: 'neutral' },
  running: { label: '실행 중', tone: 'blue' },
  paused: { label: '일시 정지', tone: 'amber' },
  done: { label: '완료', tone: 'green' },
  failed: { label: '실패', tone: 'red' },
  canceled: { label: '취소', tone: 'neutral' },
};

/** 학습 작업 단계 (준비 → 완료) */
export type JobStage =
  | 'prepare' | 'validateData' | 'preprocess' | 'train' | 'midValidate' | 'finalValidate' | 'save' | 'complete';
export const JOB_STAGE: Record<JobStage, { label: string }> = {
  prepare: { label: '준비' },
  validateData: { label: '데이터 검증' },
  preprocess: { label: '전처리' },
  train: { label: '학습' },
  midValidate: { label: '중간 검증' },
  finalValidate: { label: '최종 검증' },
  save: { label: '결과 저장' },
  complete: { label: '완료' },
};
export const STAGE_ORDER: JobStage[] = ['prepare', 'validateData', 'preprocess', 'train', 'midValidate', 'finalValidate', 'save', 'complete'];

/** 데이터 수집·업로드 소스 */
export type IngestSource = 'upload' | 'camera' | 'eventStore' | 'field' | 'dcs';
export const INGEST_SOURCE: Record<IngestSource, { label: string; icon: string }> = {
  upload: { label: '파일 업로드', icon: 'upload' },
  camera: { label: '카메라 캡처', icon: 'camera' },
  eventStore: { label: '이벤트 저장소', icon: 'list-checks' },
  field: { label: '현장 반입', icon: 'boxes' },
  dcs: { label: 'DCS TAG 수집', icon: 'activity' },
};

/** 수집·업로드 작업 상태 (반입 → 검수 대기 → 데이터셋 배정) */
export type IngestStatus = 'uploading' | 'collecting' | 'processing' | 'pendingReview' | 'assigned' | 'failed';
export const INGEST_STATUS: Record<IngestStatus, { label: string; tone: string }> = {
  uploading: { label: '업로드 중', tone: 'blue' },
  collecting: { label: '수집 중', tone: 'blue' },
  processing: { label: '처리 중', tone: 'amber' },
  pendingReview: { label: '검수 대기', tone: 'amber' },
  assigned: { label: '데이터셋 배정', tone: 'green' },
  failed: { label: '실패', tone: 'red' },
};

/** 클래스 데이터 부족 사유 */
export type LackReason = 'lowData' | 'nightLow' | 'plantBias' | 'cameraBias' | 'anomalyLow' | 'valLow';
export const LACK_REASON: Record<LackReason, { label: string }> = {
  lowData: { label: '데이터 부족' },
  nightLow: { label: '야간 데이터 부족' },
  plantBias: { label: '특정 공장 편중' },
  cameraBias: { label: '특정 카메라 편중' },
  anomalyLow: { label: '이상 샘플 부족' },
  valLow: { label: '검증 샘플 부족' },
};

/* ── 타입 ────────────────────────────────────────────────────────────────── */

/** 클래스별 분포 통계 */
export interface ClassStat {
  name: string;
  total: number;
  train: number;
  val: number;
  test: number;
  recentAdded: number;   // 최근 추가 샘플
  lack: boolean;         // 데이터 부족 플래그 (KPI 파생 원본)
  lackReason?: LackReason;
  imbalance: boolean;    // 클래스 불균형 플래그
}

/** 데이터 품질 지표 */
export interface Quality {
  labelMissingRate: number;  // 라벨 누락률 %
  duplicate: number;         // 중복 샘플 건수
  corrupt: number;           // 손상 파일 건수
  lowRes: number;            // 저해상도 건수
  videoLenAnomaly: number;   // 영상 길이 이상 건수
  tsMissingRate: number;     // 시계열 결측률 %
  qualityCodeBad: number;    // 품질 코드 불량 건수
  timeSyncIssue: number;     // 시각 동기 오류 건수
  imbalance: number;         // 클래스 불균형 지수 (최대/최소 비)
  drift: number;             // 데이터 드리프트 지수 %
  status: QualityStatus;
}

/** 학습/검증/테스트 분할 */
export interface Split {
  train: number;         // %
  val: number;
  test: number;
  splitBasis: string;    // 분할 기준 (예: LOT 단위 · 시간 단위)
  leakageChecked: boolean;
  frozen: boolean;       // 검증셋 동결 여부
}

/** 검증셋 동결 정보 */
export interface Freeze {
  version: string;
  frozenAt: string;
  frozenBy: string;
  samples: number;       // 동결 샘플 수
  changeable: boolean;   // 변경 가능 여부
}

/** 버전 이력 항목 */
export interface VersionEntry {
  version: string;
  date: string;
  by: string;
  samples: number;
  change: string;        // 변경 요약
}

/** 사용 모델 요약 */
export interface UsedModel {
  id: string;
  name: string;
  version: string;
  stage: string;         // 모델 단계 (운영/검증/학습 등)
  metric: string;        // 대표 지표 (예: mAP 0.91)
}

/** Vision(이미지/영상) 데이터 구성 */
export interface VisionComposition {
  kind: 'vision';
  images: number;
  clips: number;
  bboxes: number;
  resolutionDist: { label: string; pct: number }[];
  dayNight: { day: number; night: number };
  perCamera: { label: string; count: number }[];
  perPlant: { label: string; count: number }[];
  normalAbnormal: { normal: number; abnormal: number };
}

/** 시계열 데이터 구성 */
export interface TsComposition {
  kind: 'timeseries';
  equipCount: number;
  tagCount: number;
  period: string;
  samplingPeriod: string;
  missingRate: number;
  faultCases: number;
  normalAbnormal: { normal: number; abnormal: number };
  equipGroups: { label: string; count: number }[];
}

export type Composition = VisionComposition | TsComposition;

/** 데이터셋 (단일 진실원본) */
export interface Dataset {
  id: string;
  name: string;
  version: string;
  domain: string;
  dataType: DataType;
  samples: number;
  classCount: number;
  period: string;
  qualityScore: number;
  qualityStatus: QualityStatus;
  frozen: boolean;       // 검증셋 동결 여부
  usedModels: number;
  status: DatasetStatus;
  owner: string;
  createdAt: string;
  updatedAt: string;
  description: string;
  composition: Composition;
  classes: ClassStat[];
  quality: Quality;
  split: Split;
  freeze: Freeze;
  versionHistory: VersionEntry[];
  usedModelsList: UsedModel[];
  jobs: TrainingJob[];   // finalize()에서 trainingJobs로부터 채운다
}

/** 학습 작업 (단일 진실원본 — 진행 중 학습 KPI 파생) */
export interface TrainingJob {
  id: string;
  name: string;
  targetModel: string;
  datasetId: string;
  datasetName: string;
  datasetVersion: string;
  modelType: string;
  progress: number;      // %
  gpuPct: number;        // GPU 사용률 %
  eta: string;           // 예상 완료 시각
  stage: JobStage;
  status: JobStatus;
  startedBy: string;
  startedAt: string;
  logs: string[];        // 시뮬레이션 로그
  note?: string;         // 실패/취소 사유 등
}

/** 데이터셋 샘플 (미리보기 갤러리용 — 데이터셋에서 결정적으로 생성) */
export interface DsSample {
  id: string;
  cls: string;           // 클래스
  split: 'train' | 'val' | 'test';
  tone: string;          // 썸네일 색조
  labeled: boolean;      // 라벨 여부
  hasBox: boolean;       // Bounding Box 유무
  box?: { x: number; y: number; w: number; h: number };
  resolution: string;
  source: string;        // 카메라·설비
}
const SAMPLE_TONES = ['blue', 'violet', 'green', 'amber', 'red', 'accent'];
const SAMPLE_RES = ['1920×1080', '1280×720', '2560×1440', '1024×768'];
/** 데이터셋의 클래스·분할 비율을 반영해 미리보기 샘플을 결정적으로 생성한다. */
export function genSamples(d: Dataset, count = 24): DsSample[] {
  const classes = d.classes.length ? d.classes.map((c) => c.name) : ['정상', '이상'];
  const cams = d.composition.kind === 'vision' && d.composition.perCamera.length
    ? d.composition.perCamera.map((c) => c.label)
    : d.composition.kind === 'timeseries' && d.composition.equipGroups.length
      ? d.composition.equipGroups.map((c) => c.label)
      : ['미지정'];
  const out: DsSample[] = [];
  for (let i = 0; i < count; i++) {
    const ci = i % classes.length;
    const cls = classes[ci];
    const r = (i * 37) % 100;
    const split: DsSample['split'] = r < d.split.train ? 'train' : r < d.split.train + d.split.val ? 'val' : 'test';
    const isNormal = cls === '정상';
    const hasBox = (d.dataType === 'image' || d.dataType === 'clip') && !isNormal;
    out.push({
      id: `${d.id}-S${String(i + 1).padStart(3, '0')}`,
      cls, split,
      tone: SAMPLE_TONES[ci % SAMPLE_TONES.length],
      labeled: i % 9 !== 0,
      hasBox,
      box: hasBox ? { x: 20 + ((i * 13) % 38), y: 18 + ((i * 7) % 42), w: 18 + (i % 3) * 7, h: 16 + (i % 4) * 6 } : undefined,
      resolution: SAMPLE_RES[i % SAMPLE_RES.length],
      source: cams[i % cams.length] ?? '미지정',
    });
  }
  return out;
}

/** 데이터 수집·업로드 작업 (원시 데이터 반입 — 데이터셋 배정 전 단계) */
export interface IngestJob {
  id: string;
  source: IngestSource;
  dataType: DataType;
  name: string;          // 업로드 배치명 / 수집 작업명
  sampleCount: number;   // 수집·업로드 샘플 수
  sizeMB: number;        // 용량(MB)
  progress: number;      // %
  status: IngestStatus;
  labeled: boolean;      // 라벨 포함 여부
  targetDataset?: string;// 배정 대상 데이터셋명 (없으면 미배정 풀 → 검수·라벨링 대상)
  startedBy: string;
  startedAt: string;
  note?: string;         // 실패 사유 등
}

/** GPU 노드 */
export interface GpuNode {
  id: string;
  name: string;
  model: string;
  usedPct: number;
  memPct: number;
  temp: number;
  job?: string;          // 배정된 학습 작업명
}

/** GPU 자원 상태 (단일 진실원본) */
export interface GpuState {
  usedPct: number;
  usedGpus: number;
  totalGpus: number;
  memUsedPct: number;
  temp: number;
  queueLen: number;
  nodes: GpuNode[];
}

/** KPI (배열에서 파생) */
export interface DatasetKpi {
  total: number;
  available: number;
  reviewing: { count: number; samples: number };
  lackClass: number;
  running: number;
  gpu: { usedPct: number; usedGpus: number; totalGpus: number };
}

export interface DatasetData {
  ok: boolean;
  errorKind?: 'apiOffline';
  freshness: {
    lastSync: string;
    datasetRepo: 'ok' | 'delay' | 'down';
    objectStore: 'ok' | 'delay' | 'down';
    trainServer: 'ok' | 'delay' | 'down';
    gpu: 'ok' | 'delay' | 'down';
  };
  kpi: DatasetKpi;
  datasets: Dataset[];
  trainingJobs: TrainingJob[];
  ingestJobs: IngestJob[];
  gpu: GpuState;
}

/* ── 파생 헬퍼 (클래스·품질·구성 빌더) ─────────────────────────────────────── */

function mkClass(name: string, total: number, opts?: { split?: [number, number]; recentAdded?: number; lack?: boolean; lackReason?: LackReason; imbalance?: boolean }): ClassStat {
  const [tr, v] = opts?.split ?? [0.7, 0.15];
  const train = Math.round(total * tr);
  const val = Math.round(total * v);
  const test = Math.max(0, total - train - val);
  return {
    name, total, train, val, test,
    recentAdded: opts?.recentAdded ?? 0,
    lack: opts?.lack ?? false,
    lackReason: opts?.lackReason,
    imbalance: opts?.imbalance ?? false,
  };
}

function mkQuality(status: QualityStatus, o?: Partial<Quality>): Quality {
  return {
    labelMissingRate: 0.4, duplicate: 3, corrupt: 1, lowRes: 6,
    videoLenAnomaly: 0, tsMissingRate: 0, qualityCodeBad: 0, timeSyncIssue: 0,
    imbalance: 4.2, drift: 2.1, status, ...o,
  };
}

function vision(o: Partial<Omit<VisionComposition, 'kind'>>): VisionComposition {
  return {
    kind: 'vision', images: 0, clips: 0, bboxes: 0,
    resolutionDist: [{ label: '1080p', pct: 62 }, { label: '720p', pct: 28 }, { label: '4K', pct: 10 }],
    dayNight: { day: 78, night: 22 },
    perCamera: [{ label: 'CAM-A', count: 0 }],
    perPlant: [{ label: '1공장', count: 0 }],
    normalAbnormal: { normal: 80, abnormal: 20 },
    ...o,
  };
}

function timeseries(o: Partial<Omit<TsComposition, 'kind'>>): TsComposition {
  return {
    kind: 'timeseries', equipCount: 0, tagCount: 0, period: '', samplingPeriod: '1초',
    missingRate: 0.6, faultCases: 0, normalAbnormal: { normal: 90, abnormal: 10 },
    equipGroups: [{ label: '설비군', count: 0 }],
    ...o,
  };
}

const DEF_FREEZE = (version: string, samples: number): Freeze => ({ version, frozenAt: '—', frozenBy: '—', samples, changeable: true });

/* ── 기본 데이터셋 (정상 운영 시나리오) ────────────────────────────────────── */

const BASE_DATASETS: Dataset[] = [
  {
    id: 'DS-1001', name: '공정 이상 탐지 이미지셋', version: 'v4.2', domain: '공정 이상 탐지', dataType: 'image',
    samples: 24800, classCount: 6, period: '2025-09 ~ 2026-06', qualityScore: 94, qualityStatus: 'good',
    frozen: true, usedModels: 3, status: 'frozen', owner: '김비전', createdAt: '2025-09-04', updatedAt: '2026-06-28',
    description: '컨베이어·성형·도장 공정의 표면 이상·형상 불량 이미지. 주야간·다공장 데이터로 구성.',
    composition: vision({ images: 24800, clips: 0, bboxes: 41200, dayNight: { day: 71, night: 29 },
      perCamera: [{ label: 'CAM-L1', count: 8600 }, { label: 'CAM-L2', count: 7400 }, { label: 'CAM-L3', count: 5200 }, { label: 'CAM-L4', count: 3600 }],
      perPlant: [{ label: '1공장', count: 14200 }, { label: '2공장', count: 10600 }], normalAbnormal: { normal: 76, abnormal: 24 } }),
    classes: [
      mkClass('정상', 12400, { recentAdded: 220 }),
      mkClass('스크래치', 4200, { recentAdded: 60 }),
      mkClass('찍힘', 3600, { recentAdded: 40 }),
      mkClass('이물', 2800, { recentAdded: 30 }),
      mkClass('도장 불량', 1400, { imbalance: true }),
      mkClass('형상 변형', 400, { lack: true, lackReason: 'anomalyLow', imbalance: true }),
    ],
    quality: mkQuality('good', { labelMissingRate: 0.2, duplicate: 4, corrupt: 0, lowRes: 3, imbalance: 31, drift: 1.8 }),
    split: { train: 70, val: 15, test: 15, splitBasis: 'LOT·카메라 단위 분리', leakageChecked: true, frozen: true },
    freeze: { version: 'val-v4.2', frozenAt: '2026-06-28', frozenBy: '김비전', samples: 3720, changeable: false },
    versionHistory: [
      { version: 'v4.2', date: '2026-06-28', by: '김비전', samples: 24800, change: '2공장 야간 데이터 3,200장 추가 · 검증셋 동결' },
      { version: 'v4.1', date: '2026-04-12', by: '김비전', samples: 21600, change: '도장 불량 재라벨링 · 중복 제거' },
      { version: 'v4.0', date: '2026-01-30', by: '이라벨', samples: 19800, change: '형상 변형 클래스 신설' },
    ],
    usedModelsList: [
      { id: 'M-2201', name: 'vision-process', version: 'v13', stage: '운영', metric: 'mAP 0.912' },
      { id: 'M-2188', name: 'vision-process', version: 'v12', stage: '보관', metric: 'mAP 0.897' },
      { id: 'M-2240', name: 'surface-anomaly', version: 'v3', stage: '검증', metric: 'mAP 0.884' },
    ],
    jobs: [],
  },
  {
    id: 'DS-1002', name: 'PPE 안전 보호구 감지셋', version: 'v3.0', domain: '작업자 안전', dataType: 'image',
    samples: 18600, classCount: 5, period: '2025-11 ~ 2026-06', qualityScore: 92, qualityStatus: 'good',
    frozen: true, usedModels: 2, status: 'available', owner: '박안전', createdAt: '2025-11-10', updatedAt: '2026-06-20',
    description: '안전모·안전화·보안경·안전대 착용/미착용 이미지. 현장 CCTV·이동형 카메라 데이터.',
    composition: vision({ images: 18600, clips: 0, bboxes: 33800, dayNight: { day: 84, night: 16 },
      perCamera: [{ label: 'CCTV-01', count: 6200 }, { label: 'CCTV-02', count: 5400 }, { label: '이동형-A', count: 4200 }, { label: '이동형-B', count: 2800 }],
      perPlant: [{ label: '1공장', count: 9800 }, { label: '2공장', count: 5400 }, { label: '3공장', count: 3400 }], normalAbnormal: { normal: 68, abnormal: 32 } }),
    classes: [
      mkClass('안전모 착용', 6400, { recentAdded: 120 }),
      mkClass('안전모 미착용', 3800, { recentAdded: 80 }),
      mkClass('안전화 착용', 4200),
      mkClass('보안경 착용', 3200),
      mkClass('안전대 미착용', 1000, { lack: true, lackReason: 'lowData', imbalance: true }),
    ],
    quality: mkQuality('good', { labelMissingRate: 0.5, duplicate: 6, corrupt: 1, lowRes: 8, imbalance: 6.4, drift: 2.4 }),
    split: { train: 72, val: 14, test: 14, splitBasis: '현장·카메라 단위 분리', leakageChecked: true, frozen: true },
    freeze: { version: 'val-v3.0', frozenAt: '2026-06-20', frozenBy: '박안전', samples: 2604, changeable: false },
    versionHistory: [
      { version: 'v3.0', date: '2026-06-20', by: '박안전', samples: 18600, change: '3공장 데이터 추가 · 검증셋 동결' },
      { version: 'v2.4', date: '2026-03-08', by: '박안전', samples: 15200, change: '안전대 클래스 보강' },
    ],
    usedModelsList: [
      { id: 'M-2150', name: 'ppe-safety', version: 'v9', stage: '운영', metric: 'mAP 0.906' },
      { id: 'M-2131', name: 'ppe-safety', version: 'v8', stage: '보관', metric: 'mAP 0.882' },
    ],
    jobs: [],
  },
  {
    id: 'DS-1003', name: '성상 선별 이미지셋', version: 'v2.6', domain: '자원 순환', dataType: 'image',
    samples: 15400, classCount: 6, period: '2026-01 ~ 2026-07', qualityScore: 81, qualityStatus: 'review',
    frozen: false, usedModels: 1, status: 'reviewing', owner: '이순환', createdAt: '2026-01-15', updatedAt: '2026-07-10',
    description: '폐플라스틱·금속·이물·배터리 선별용 이미지. 신규 수집분 검수 진행 중.',
    composition: vision({ images: 15400, clips: 0, bboxes: 22600, dayNight: { day: 90, night: 10 },
      perCamera: [{ label: 'CAM-SORT1', count: 7200 }, { label: 'CAM-SORT2', count: 5400 }, { label: 'CAM-SORT3', count: 2800 }],
      perPlant: [{ label: '선별센터', count: 15400 }], normalAbnormal: { normal: 60, abnormal: 40 } }),
    classes: [
      mkClass('PET', 4200, { recentAdded: 320 }),
      mkClass('PE', 3600, { recentAdded: 280 }),
      mkClass('철금속', 3200),
      mkClass('비철금속', 2200),
      mkClass('배터리', 700, { lack: true, lackReason: 'anomalyLow', imbalance: true }),
      mkClass('이물', 1500, { recentAdded: 140 }),
    ],
    quality: mkQuality('review', { labelMissingRate: 3.2, duplicate: 18, corrupt: 2, lowRes: 22, imbalance: 6.0, drift: 3.6 }),
    split: { train: 70, val: 15, test: 15, splitBasis: 'LOT 단위 무작위', leakageChecked: false, frozen: false },
    freeze: DEF_FREEZE('val-v2.6', 2310),
    versionHistory: [
      { version: 'v2.6', date: '2026-07-10', by: '이순환', samples: 15400, change: '신규 수집분 1,800장 추가 · 검수 대기' },
      { version: 'v2.5', date: '2026-05-22', by: '이순환', samples: 13600, change: '배터리 클래스 추가' },
    ],
    usedModelsList: [
      { id: 'M-2210', name: 'waste-sort', version: 'v4', stage: '검증', metric: 'mAP 0.861' },
    ],
    jobs: [],
  },
  {
    id: 'DS-1004', name: '용접 결함 영상셋', version: 'v1.8', domain: '품질 검사', dataType: 'clip',
    samples: 6200, classCount: 4, period: '2026-02 ~ 2026-06', qualityScore: 88, qualityStatus: 'good',
    frozen: true, usedModels: 1, status: 'available', owner: '정품질', createdAt: '2026-02-20', updatedAt: '2026-06-15',
    description: '용접 비드 형성·스패터·기공·언더컷 영상 클립. 프레임 단위 라벨 포함.',
    composition: vision({ images: 0, clips: 6200, bboxes: 14800, dayNight: { day: 100, night: 0 },
      resolutionDist: [{ label: '1080p', pct: 88 }, { label: '720p', pct: 12 }, { label: '4K', pct: 0 }],
      perCamera: [{ label: '용접-CAM1', count: 3400 }, { label: '용접-CAM2', count: 2800 }],
      perPlant: [{ label: '2공장', count: 6200 }], normalAbnormal: { normal: 72, abnormal: 28 } }),
    classes: [
      mkClass('정상 비드', 2800),
      mkClass('스패터', 1600, { recentAdded: 40 }),
      mkClass('기공', 1200),
      mkClass('언더컷', 600, { lack: true, lackReason: 'valLow' }),
    ],
    quality: mkQuality('good', { labelMissingRate: 0.8, duplicate: 2, corrupt: 0, lowRes: 4, videoLenAnomaly: 3, imbalance: 4.7, drift: 2.0 }),
    split: { train: 68, val: 16, test: 16, splitBasis: '영상 클립 단위 분리', leakageChecked: true, frozen: true },
    freeze: { version: 'val-v1.8', frozenAt: '2026-06-15', frozenBy: '정품질', samples: 992, changeable: false },
    versionHistory: [
      { version: 'v1.8', date: '2026-06-15', by: '정품질', samples: 6200, change: '언더컷 클립 보강 · 검증셋 동결' },
      { version: 'v1.6', date: '2026-04-01', by: '정품질', samples: 5200, change: '프레임 단위 재라벨링' },
    ],
    usedModelsList: [
      { id: 'M-2225', name: 'weld-defect', version: 'v6', stage: '운영', metric: 'F1 0.893' },
    ],
    jobs: [],
  },
  {
    id: 'DS-1005', name: '설비 진동 시계열셋', version: 'v5.1', domain: '설비 예지보전', dataType: 'timeseries',
    samples: 32000, classCount: 5, period: '2025-07 ~ 2026-07', qualityScore: 90, qualityStatus: 'good',
    frozen: true, usedModels: 2, status: 'available', owner: '한설비', createdAt: '2025-07-01', updatedAt: '2026-07-02',
    description: '펌프·팬·모터 진동/전류/온도 시계열. 고장 사례 라벨 포함. 예지보전 학습용.',
    composition: timeseries({ equipCount: 48, tagCount: 320, period: '12개월', samplingPeriod: '1초', missingRate: 0.9, faultCases: 186,
      normalAbnormal: { normal: 88, abnormal: 12 },
      equipGroups: [{ label: '펌프', count: 18 }, { label: '팬', count: 14 }, { label: '모터', count: 12 }, { label: '컴프레서', count: 4 }] }),
    classes: [
      mkClass('정상', 22400),
      mkClass('베어링 이상', 4200, { recentAdded: 60 }),
      mkClass('불평형', 2800),
      mkClass('정렬 불량', 1800),
      mkClass('윤활 이상', 800, { lack: true, lackReason: 'anomalyLow', imbalance: true }),
    ],
    quality: mkQuality('good', { labelMissingRate: 0, tsMissingRate: 0.9, timeSyncIssue: 4, qualityCodeBad: 6, lowRes: 0, imbalance: 28, drift: 2.6 }),
    split: { train: 70, val: 15, test: 15, splitBasis: '설비·기간 단위 분리', leakageChecked: true, frozen: true },
    freeze: { version: 'val-v5.1', frozenAt: '2026-07-02', frozenBy: '한설비', samples: 4800, changeable: false },
    versionHistory: [
      { version: 'v5.1', date: '2026-07-02', by: '한설비', samples: 32000, change: '컴프레서 설비군 추가 · 검증셋 동결' },
      { version: 'v5.0', date: '2026-05-10', by: '한설비', samples: 28600, change: '시각 동기 오류 보정' },
    ],
    usedModelsList: [
      { id: 'M-2260', name: 'vib-anomaly', version: 'v7', stage: '운영', metric: 'AUC 0.941' },
      { id: 'M-2244', name: 'vib-rul', version: 'v3', stage: '검증', metric: 'MAE 4.2d' },
    ],
    jobs: [],
  },
  {
    id: 'DS-1006', name: '컨베이어 이물 감지셋', version: 'v2.1', domain: '공정 이상 탐지', dataType: 'image',
    samples: 9800, classCount: 4, period: '2026-03 ~ 2026-07', qualityScore: 64, qualityStatus: 'needsFix',
    frozen: false, usedModels: 0, status: 'needsFix', owner: '김비전', createdAt: '2026-03-11', updatedAt: '2026-07-09',
    description: '컨베이어 벨트 위 이물·적체 감지 이미지. 라벨 누락·저해상도 다수로 품질 보완 필요.',
    composition: vision({ images: 9800, clips: 0, bboxes: 11200, dayNight: { day: 58, night: 42 },
      resolutionDist: [{ label: '1080p', pct: 44 }, { label: '720p', pct: 38 }, { label: '480p', pct: 18 }],
      perCamera: [{ label: 'CAM-CV1', count: 5600 }, { label: 'CAM-CV2', count: 4200 }],
      perPlant: [{ label: '1공장', count: 9800 }], normalAbnormal: { normal: 82, abnormal: 18 } }),
    classes: [
      mkClass('정상', 6800),
      mkClass('이물', 1800, { recentAdded: 120 }),
      mkClass('적체', 900, { lack: true, lackReason: 'lowData', imbalance: true }),
      mkClass('벨트 손상', 300, { lack: true, lackReason: 'anomalyLow', imbalance: true }),
    ],
    quality: mkQuality('needsFix', { labelMissingRate: 8.4, duplicate: 42, corrupt: 12, lowRes: 176, imbalance: 22.6, drift: 5.2 }),
    split: { train: 70, val: 15, test: 15, splitBasis: 'LOT 단위 무작위', leakageChecked: false, frozen: false },
    freeze: DEF_FREEZE('val-v2.1', 1470),
    versionHistory: [
      { version: 'v2.1', date: '2026-07-09', by: '김비전', samples: 9800, change: '야간 데이터 추가 (라벨 누락 다수)' },
      { version: 'v2.0', date: '2026-05-18', by: '김비전', samples: 8200, change: '초기 수집' },
    ],
    usedModelsList: [],
    jobs: [],
  },
  {
    id: 'DS-1007', name: '배터리 혼입 감지셋', version: 'v0.9', domain: '자원 순환', dataType: 'image',
    samples: 3200, classCount: 3, period: '2026-06 ~ 진행 중', qualityScore: 72, qualityStatus: 'review',
    frozen: false, usedModels: 0, status: 'collecting', owner: '이순환', createdAt: '2026-06-05', updatedAt: '2026-07-11',
    description: '폐기물 반입 원료 내 배터리 혼입 감지용 이미지. 수집 진행 중.',
    composition: vision({ images: 3200, clips: 0, bboxes: 3800, dayNight: { day: 86, night: 14 },
      perCamera: [{ label: 'CAM-IN1', count: 1800 }, { label: 'CAM-IN2', count: 1400 }],
      perPlant: [{ label: '선별센터', count: 3200 }], normalAbnormal: { normal: 74, abnormal: 26 } }),
    classes: [
      mkClass('정상 원료', 2000, { recentAdded: 240 }),
      mkClass('배터리 혼입', 800, { lack: true, lackReason: 'anomalyLow', imbalance: true, recentAdded: 90 }),
      mkClass('기타 위험물', 400, { lack: true, lackReason: 'lowData', imbalance: true }),
    ],
    quality: mkQuality('review', { labelMissingRate: 2.1, duplicate: 8, corrupt: 1, lowRes: 12, imbalance: 5.0, drift: 3.0 }),
    split: { train: 70, val: 15, test: 15, splitBasis: 'LOT 단위 무작위', leakageChecked: false, frozen: false },
    freeze: DEF_FREEZE('val-v0.9', 480),
    versionHistory: [
      { version: 'v0.9', date: '2026-07-11', by: '이순환', samples: 3200, change: '수집 진행 중 (목표 8,000장)' },
    ],
    usedModelsList: [],
    jobs: [],
  },
  {
    id: 'DS-1008', name: '대기측정 시계열셋', version: 'v3.4', domain: '환경 안전', dataType: 'timeseries',
    samples: 26400, classCount: 4, period: '2025-08 ~ 2026-07', qualityScore: 89, qualityStatus: 'good',
    frozen: true, usedModels: 1, status: 'available', owner: '최환경', createdAt: '2025-08-12', updatedAt: '2026-07-01',
    description: '굴뚝 TMS 분진·SOx·NOx·유량 시계열. 이상 배출 예측 학습용.',
    composition: timeseries({ equipCount: 12, tagCount: 96, period: '11개월', samplingPeriod: '30초', missingRate: 1.2, faultCases: 74,
      normalAbnormal: { normal: 93, abnormal: 7 },
      equipGroups: [{ label: '소각로', count: 4 }, { label: '보일러', count: 5 }, { label: '건조로', count: 3 }] }),
    classes: [
      mkClass('정상 배출', 20800),
      mkClass('분진 초과', 2800),
      mkClass('SOx 초과', 1800),
      mkClass('센서 이상', 1000, { lack: true, lackReason: 'valLow' }),
    ],
    quality: mkQuality('good', { labelMissingRate: 0, tsMissingRate: 1.2, timeSyncIssue: 2, qualityCodeBad: 9, lowRes: 0, imbalance: 20, drift: 3.1 }),
    split: { train: 70, val: 15, test: 15, splitBasis: '기간 단위 분리 (시간 누수 방지)', leakageChecked: true, frozen: true },
    freeze: { version: 'val-v3.4', frozenAt: '2026-07-01', frozenBy: '최환경', samples: 3960, changeable: false },
    versionHistory: [
      { version: 'v3.4', date: '2026-07-01', by: '최환경', samples: 26400, change: '건조로 태그 추가 · 검증셋 동결' },
      { version: 'v3.2', date: '2026-04-20', by: '최환경', samples: 23800, change: '결측 구간 보정' },
    ],
    usedModelsList: [
      { id: 'M-2270', name: 'tms-forecast', version: 'v5', stage: '운영', metric: 'MAPE 6.1%' },
    ],
    jobs: [],
  },
  {
    id: 'DS-1009', name: '제품 표면 결함셋', version: 'v6.0', domain: '품질 검사', dataType: 'image',
    samples: 21200, classCount: 6, period: '2025-10 ~ 2026-07', qualityScore: 85, qualityStatus: 'review',
    frozen: false, usedModels: 2, status: 'reviewing', owner: '정품질', createdAt: '2025-10-08', updatedAt: '2026-07-08',
    description: '완제품 표면 스크래치·오염·변색·크랙 이미지. 재라벨링 검수 진행 중.',
    composition: vision({ images: 21200, clips: 0, bboxes: 38400, dayNight: { day: 100, night: 0 },
      perCamera: [{ label: 'INSP-01', count: 8200 }, { label: 'INSP-02', count: 7400 }, { label: 'INSP-03', count: 5600 }],
      perPlant: [{ label: '2공장', count: 12800 }, { label: '3공장', count: 8400 }], normalAbnormal: { normal: 70, abnormal: 30 } }),
    classes: [
      mkClass('정상', 10800),
      mkClass('스크래치', 3800, { recentAdded: 160 }),
      mkClass('오염', 2600),
      mkClass('변색', 2000),
      mkClass('크랙', 1400),
      mkClass('버(burr)', 600, { lack: true, lackReason: 'cameraBias', imbalance: true }),
    ],
    quality: mkQuality('review', { labelMissingRate: 2.4, duplicate: 14, corrupt: 3, lowRes: 10, imbalance: 18, drift: 2.8 }),
    split: { train: 70, val: 15, test: 15, splitBasis: '카메라·공장 단위 분리', leakageChecked: true, frozen: false },
    freeze: DEF_FREEZE('val-v6.0', 3180),
    versionHistory: [
      { version: 'v6.0', date: '2026-07-08', by: '정품질', samples: 21200, change: '3공장 데이터 추가 · 재라벨링 검수 중' },
      { version: 'v5.6', date: '2026-05-02', by: '정품질', samples: 18400, change: '크랙 클래스 세분화' },
    ],
    usedModelsList: [
      { id: 'M-2255', name: 'surface-defect', version: 'v11', stage: '운영', metric: 'mAP 0.921' },
      { id: 'M-2233', name: 'surface-defect', version: 'v10', stage: '보관', metric: 'mAP 0.905' },
    ],
    jobs: [],
  },
  {
    id: 'DS-1010', name: '작업자 행동 이벤트셋', version: 'v1.2', domain: '작업자 안전', dataType: 'event',
    samples: 12800, classCount: 5, period: '2026-04 ~ 진행 중', qualityScore: 76, qualityStatus: 'review',
    frozen: false, usedModels: 0, status: 'collecting', owner: '박안전', createdAt: '2026-04-18', updatedAt: '2026-07-11',
    description: '위험 구역 진입·넘어짐·비정상 자세 등 행동 이벤트 시퀀스. 수집·라벨링 진행 중.',
    composition: vision({ images: 0, clips: 12800, bboxes: 0, dayNight: { day: 76, night: 24 },
      resolutionDist: [{ label: '1080p', pct: 70 }, { label: '720p', pct: 30 }, { label: '4K', pct: 0 }],
      perCamera: [{ label: 'CCTV-10', count: 5200 }, { label: 'CCTV-11', count: 4400 }, { label: 'CCTV-12', count: 3200 }],
      perPlant: [{ label: '1공장', count: 7600 }, { label: '2공장', count: 5200 }], normalAbnormal: { normal: 84, abnormal: 16 } }),
    classes: [
      mkClass('정상 작업', 8200, { recentAdded: 180 }),
      mkClass('위험 구역 진입', 2200, { recentAdded: 90 }),
      mkClass('넘어짐', 900, { lack: true, lackReason: 'anomalyLow', imbalance: true }),
      mkClass('비정상 자세', 1000),
      mkClass('장비 미준수', 500, { lack: true, lackReason: 'nightLow', imbalance: true }),
    ],
    quality: mkQuality('review', { labelMissingRate: 4.0, duplicate: 10, corrupt: 2, lowRes: 14, videoLenAnomaly: 6, imbalance: 16, drift: 3.4 }),
    split: { train: 72, val: 14, test: 14, splitBasis: '작업자·시퀀스 단위 분리', leakageChecked: false, frozen: false },
    freeze: DEF_FREEZE('val-v1.2', 1792),
    versionHistory: [
      { version: 'v1.2', date: '2026-07-11', by: '박안전', samples: 12800, change: '2공장 이벤트 추가 · 라벨링 진행 중' },
      { version: 'v1.0', date: '2026-05-06', by: '박안전', samples: 9200, change: '초기 이벤트 수집' },
    ],
    usedModelsList: [],
    jobs: [],
  },
  {
    id: 'DS-1011', name: '통합 멀티모달 진단셋', version: 'v0.4', domain: '설비 예지보전', dataType: 'mixed',
    samples: 5400, classCount: 4, period: '2026-06 ~ 진행 중', qualityScore: 58, qualityStatus: 'needsFix',
    frozen: false, usedModels: 0, status: 'creating', owner: '한설비', createdAt: '2026-06-22', updatedAt: '2026-07-10',
    description: '영상 + 진동 시계열 + 이벤트 로그를 결합한 멀티모달 진단셋. 생성 초기 단계.',
    composition: vision({ images: 2600, clips: 800, bboxes: 3200, dayNight: { day: 80, night: 20 },
      perCamera: [{ label: '설비-CAM1', count: 1800 }, { label: '설비-CAM2', count: 1600 }],
      perPlant: [{ label: '3공장', count: 5400 }], normalAbnormal: { normal: 78, abnormal: 22 } }),
    classes: [
      mkClass('정상', 3400),
      mkClass('과열', 1000, { lack: true, lackReason: 'lowData', imbalance: true }),
      mkClass('진동 이상', 700, { lack: true, lackReason: 'lowData', imbalance: true }),
      mkClass('누유', 300, { lack: true, lackReason: 'anomalyLow', imbalance: true }),
    ],
    quality: mkQuality('needsFix', { labelMissingRate: 12.0, duplicate: 6, corrupt: 4, lowRes: 8, timeSyncIssue: 18, tsMissingRate: 4.2, imbalance: 11, drift: 4.6 }),
    split: { train: 70, val: 15, test: 15, splitBasis: '미확정 (생성 중)', leakageChecked: false, frozen: false },
    freeze: DEF_FREEZE('val-v0.4', 810),
    versionHistory: [
      { version: 'v0.4', date: '2026-07-10', by: '한설비', samples: 5400, change: '멀티모달 정합 구조 설계 · 시각 동기 보정 중' },
    ],
    usedModelsList: [],
    jobs: [],
  },
  {
    id: 'DS-1012', name: '폐기물 반입 검수셋(구)', version: 'v1.5', domain: '자원 순환', dataType: 'image',
    samples: 7400, classCount: 3, period: '2025-05 ~ 2025-12', qualityScore: 60, qualityStatus: 'needsFix',
    frozen: false, usedModels: 0, status: 'suspended', owner: '이순환', createdAt: '2025-05-02', updatedAt: '2026-02-10',
    description: '구형 반입 검수 이미지셋. 드리프트로 사용 중지, 신규 데이터셋으로 대체 예정.',
    composition: vision({ images: 7400, clips: 0, bboxes: 8200, dayNight: { day: 88, night: 12 },
      perCamera: [{ label: 'CAM-OLD1', count: 4200 }, { label: 'CAM-OLD2', count: 3200 }],
      perPlant: [{ label: '선별센터', count: 7400 }], normalAbnormal: { normal: 66, abnormal: 34 } }),
    classes: [
      mkClass('정상 반입', 4600),
      mkClass('부적합 반입', 2000),
      mkClass('위험물', 800, { lack: true, lackReason: 'anomalyLow' }),
    ],
    quality: mkQuality('needsFix', { labelMissingRate: 5.6, duplicate: 20, corrupt: 8, lowRes: 40, imbalance: 9, drift: 12.4 }),
    split: { train: 70, val: 15, test: 15, splitBasis: 'LOT 단위 무작위', leakageChecked: false, frozen: false },
    freeze: DEF_FREEZE('val-v1.5', 1110),
    versionHistory: [
      { version: 'v1.5', date: '2026-02-10', by: '이순환', samples: 7400, change: '드리프트 감지 · 사용 중지 처리' },
      { version: 'v1.0', date: '2025-05-02', by: '이순환', samples: 6200, change: '초기 구축' },
    ],
    usedModelsList: [],
    jobs: [],
  },
];

/* ── 기본 학습 작업 (정상 운영 시나리오) ────────────────────────────────────── */

const LOG_RUN = [
  '[09:12:04] 데이터셋 로드 완료 · 샘플 24,800',
  '[09:12:31] 검증셋 동결 확인 · 누수 검사 통과',
  '[09:13:02] 전처리 완료 · 증강 파이프라인 시작',
  '[09:20:18] epoch 12/40 · loss 0.184 · val mAP 0.871',
  '[09:34:52] epoch 21/40 · loss 0.142 · val mAP 0.898',
];
const LOG_PRE = [
  '[09:28:10] 데이터셋 로드 완료 · 샘플 32,000',
  '[09:28:44] 시계열 결측 보간 · 정규화 진행',
  '[09:31:20] 윈도우 분할 · 라벨 정렬 중',
];

const BASE_JOBS: TrainingJob[] = [
  { id: 'JOB-3301', name: 'vision-process-v14', targetModel: 'vision-process v14', datasetId: 'DS-1001', datasetName: '공정 이상 탐지 이미지셋', datasetVersion: 'v4.2', modelType: 'Object Detection', progress: 68, gpuPct: 74, eta: '10:48', stage: 'train', status: 'running', startedBy: '김비전', startedAt: '09:12', logs: LOG_RUN },
  { id: 'JOB-3302', name: 'vib-anomaly-v8', targetModel: 'vib-anomaly v8', datasetId: 'DS-1005', datasetName: '설비 진동 시계열셋', datasetVersion: 'v5.1', modelType: 'Time-Series Anomaly', progress: 34, gpuPct: 61, eta: '11:20', stage: 'preprocess', status: 'running', startedBy: '한설비', startedAt: '09:28', logs: LOG_PRE },
  { id: 'JOB-3303', name: 'waste-sort-v5', targetModel: 'waste-sort v5', datasetId: 'DS-1003', datasetName: '성상 선별 이미지셋', datasetVersion: 'v2.6', modelType: 'Object Detection', progress: 0, gpuPct: 0, eta: '대기 중', stage: 'prepare', status: 'queued', startedBy: '이순환', startedAt: '—', logs: ['[대기] 검수 완료 후 자동 시작 예약'] },
  { id: 'JOB-3290', name: 'ppe-safety-v10', targetModel: 'ppe-safety v10', datasetId: 'DS-1002', datasetName: 'PPE 안전 보호구 감지셋', datasetVersion: 'v3.0', modelType: 'Object Detection', progress: 100, gpuPct: 0, eta: '완료', stage: 'complete', status: 'done', startedBy: '박안전', startedAt: '07:20', logs: ['[08:58] 학습 완료 · val mAP 0.911 · 모델 등록'] },
  { id: 'JOB-3284', name: 'weld-defect-v6', targetModel: 'weld-defect v6', datasetId: 'DS-1004', datasetName: '용접 결함 영상셋', datasetVersion: 'v1.8', modelType: 'Video Classification', progress: 100, gpuPct: 0, eta: '완료', stage: 'complete', status: 'done', startedBy: '정품질', startedAt: '06:10', logs: ['[07:40] 학습 완료 · F1 0.893 · 모델 등록'] },
  { id: 'JOB-3298', name: 'surface-defect-v12', targetModel: 'surface-defect v12', datasetId: 'DS-1009', datasetName: '제품 표면 결함셋', datasetVersion: 'v6.0', modelType: 'Object Detection', progress: 46, gpuPct: 0, eta: '보류', stage: 'midValidate', status: 'paused', startedBy: '정품질', startedAt: '08:40', logs: ['[09:02] 중간 검증 지표 하락 · 데이터 검수 위해 일시 정지'] },
];

/* ── 기본 GPU 상태 ──────────────────────────────────────────────────────── */

function baseGpu(): GpuState {
  return {
    usedPct: 63, usedGpus: 5, totalGpus: 8, memUsedPct: 58, temp: 64, queueLen: 1,
    nodes: [
      { id: 'GPU-0', name: 'node-a/gpu0', model: 'A100 80G', usedPct: 92, memPct: 78, temp: 72, job: 'vision-process-v14' },
      { id: 'GPU-1', name: 'node-a/gpu1', model: 'A100 80G', usedPct: 88, memPct: 74, temp: 70, job: 'vision-process-v14' },
      { id: 'GPU-2', name: 'node-b/gpu0', model: 'A100 80G', usedPct: 64, memPct: 52, temp: 63, job: 'vib-anomaly-v8' },
      { id: 'GPU-3', name: 'node-b/gpu1', model: 'A100 80G', usedPct: 58, memPct: 48, temp: 61, job: 'vib-anomaly-v8' },
      { id: 'GPU-4', name: 'node-c/gpu0', model: 'L40S 48G', usedPct: 40, memPct: 34, temp: 55, job: 'vib-anomaly-v8' },
      { id: 'GPU-5', name: 'node-c/gpu1', model: 'L40S 48G', usedPct: 0, memPct: 6, temp: 42 },
      { id: 'GPU-6', name: 'node-d/gpu0', model: 'L40S 48G', usedPct: 0, memPct: 5, temp: 40 },
      { id: 'GPU-7', name: 'node-d/gpu1', model: 'L40S 48G', usedPct: 0, memPct: 5, temp: 41 },
    ],
  };
}

/* ── 시나리오 ────────────────────────────────────────────────────────────── */

export type Scenario =
  | 'normal' | 'clear' | 'collecting' | 'reviewPending' | 'lackClasses' | 'imbalance'
  | 'trainingRunning' | 'trainingFailed' | 'gpuHigh' | 'qualityLow' | 'frozen' | 'drift'
  | 'bulk' | 'empty' | 'apiOffline';

export const SCENARIOS: { id: Scenario; label: string }[] = [
  { id: 'normal', label: '정상 운영' },
  { id: 'clear', label: '이상 없음(모두 사용 가능)' },
  { id: 'collecting', label: '수집 중 다수' },
  { id: 'reviewPending', label: '검수 대기 급증' },
  { id: 'lackClasses', label: '데이터 부족 클래스 증가' },
  { id: 'imbalance', label: '클래스 불균형 심화' },
  { id: 'trainingRunning', label: '진행 중 학습 증가' },
  { id: 'trainingFailed', label: '학습 실패 발생' },
  { id: 'gpuHigh', label: 'GPU 포화' },
  { id: 'qualityLow', label: '품질 보완 필요' },
  { id: 'frozen', label: '동결 검증셋 다수' },
  { id: 'drift', label: '데이터 드리프트' },
  { id: 'bulk', label: '대량 데이터셋' },
  { id: 'empty', label: '빈 데이터' },
  { id: 'apiOffline', label: '전체 백엔드 장애' },
];

/* ── 파생 지표 (KPI·집계) ──────────────────────────────────────────────────
 * datasets·trainingJobs·gpu 배열을 단일 진실원본으로 KPI를 파생한다.
 *   · 전체 데이터셋 = datasets.length
 *   · 사용 가능 데이터 = status==='available'
 *   · 검수 대기 데이터 = status==='reviewing' (건수 + 샘플 합)
 *   · 데이터 부족 클래스 = 모든 데이터셋 classes 중 lack===true 합
 *   · 진행 중 학습 = trainingJobs status==='running'
 *   · GPU 사용 상태 = gpu.usedPct */
function deriveKpi(d: DatasetData): DatasetKpi {
  const reviewing = d.datasets.filter((x) => x.status === 'reviewing');
  return {
    total: d.datasets.length,
    available: d.datasets.filter((x) => x.status === 'available').length,
    reviewing: { count: reviewing.length, samples: reviewing.reduce((a, x) => a + x.samples, 0) },
    lackClass: d.datasets.reduce((a, x) => a + x.classes.filter((c) => c.lack).length, 0),
    running: d.trainingJobs.filter((j) => j.status === 'running').length,
    gpu: { usedPct: d.gpu.usedPct, usedGpus: d.gpu.usedGpus, totalGpus: d.gpu.totalGpus },
  };
}

/** 데이터셋·잡·GPU 파생값을 일괄 재계산한다. base()와 각 시나리오 끝에서 호출한다.
 *  낙관적 갱신(생성·동결) 후 store에서도 재호출해 KPI 카드=목록 정합을 유지한다. */
export function finalizeData(d: DatasetData): DatasetData {
  // 각 데이터셋의 classCount·frozen·usedModels를 내부 배열과 정합시키고, 학습 작업을 연결한다.
  d.datasets = d.datasets.map((x) => ({
    ...x,
    classCount: x.classes.length,
    frozen: x.split.frozen,
    usedModels: x.usedModelsList.length,
    jobs: d.trainingJobs.filter((j) => j.datasetId === x.id),
  }));
  d.kpi = deriveKpi(d);
  return d;
}

/** 데이터 수집·업로드 작업 — 원시 데이터 반입 현황 (정상 시나리오 기준) */
const BASE_INGEST: IngestJob[] = [
  { id: 'IN-3012', source: 'upload', dataType: 'image', name: '포장 2라인 스크래치 배치', sampleCount: 1240, sizeMB: 3200, progress: 100, status: 'pendingReview', labeled: false, startedBy: '김비전', startedAt: '09:20' },
  { id: 'IN-3011', source: 'camera', dataType: 'image', name: 'CAM-L1 자동 캡처', sampleCount: 860, sizeMB: 2100, progress: 62, status: 'collecting', labeled: false, startedBy: '시스템(스케줄)', startedAt: '08:00' },
  { id: 'IN-3010', source: 'eventStore', dataType: 'clip', name: '안전 이벤트 클립 수집', sampleCount: 320, sizeMB: 5400, progress: 100, status: 'pendingReview', labeled: false, startedBy: '박안전', startedAt: '07:40' },
  { id: 'IN-3009', source: 'upload', dataType: 'image', name: '야간 데이터 보강 업로드', sampleCount: 540, sizeMB: 1400, progress: 34, status: 'uploading', labeled: false, startedBy: '김비전', startedAt: '09:35' },
  { id: 'IN-3008', source: 'field', dataType: 'image', name: '2공장 반입 이미지', sampleCount: 2100, sizeMB: 6800, progress: 100, status: 'assigned', labeled: true, targetDataset: '공정 이상 탐지 이미지셋', startedBy: '이순환', startedAt: '어제 18:10' },
  { id: 'IN-3007', source: 'dcs', dataType: 'timeseries', name: '설비 진동 TAG 수집', sampleCount: 48, sizeMB: 120, progress: 100, status: 'assigned', labeled: true, targetDataset: '설비 예지보전 시계열셋', startedBy: '한설비', startedAt: '어제 14:30' },
  { id: 'IN-3006', source: 'camera', dataType: 'image', name: 'CAM-L3 자동 캡처', sampleCount: 0, sizeMB: 0, progress: 0, status: 'failed', labeled: false, startedBy: '시스템(스케줄)', startedAt: '09:05', note: '객체 저장소 연결 오류 — 재시도 필요' },
];

function base(): DatasetData {
  const d: DatasetData = {
    ok: true,
    freshness: { lastSync: '09:42:18', datasetRepo: 'ok', objectStore: 'ok', trainServer: 'ok', gpu: 'ok' },
    kpi: {
      total: 0, available: 0, reviewing: { count: 0, samples: 0 }, lackClass: 0, running: 0,
      gpu: { usedPct: 0, usedGpus: 0, totalGpus: 0 },
    },
    datasets: BASE_DATASETS.map((x) => ({
      ...x,
      classes: x.classes.map((c) => ({ ...c })),
      quality: { ...x.quality },
      split: { ...x.split },
      freeze: { ...x.freeze },
      composition: { ...x.composition },
      versionHistory: x.versionHistory.map((v) => ({ ...v })),
      usedModelsList: x.usedModelsList.map((m) => ({ ...m })),
      jobs: [],
    })),
    trainingJobs: BASE_JOBS.map((j) => ({ ...j, logs: [...j.logs] })),
    ingestJobs: BASE_INGEST.map((x) => ({ ...x })),
    gpu: baseGpu(),
  };
  return finalizeData(d);
}

export function apiOfflineData(): DatasetData {
  const d = base();
  d.ok = false;
  d.errorKind = 'apiOffline';
  return d;
}

function patchDataset(d: DatasetData, id: string, patch: Partial<Dataset>): void {
  d.datasets = d.datasets.map((x) => (x.id === id ? { ...x, ...patch } : x));
}

export function buildDatasetData(scenario: Scenario): DatasetData {
  if (scenario === 'apiOffline') return apiOfflineData();
  const d = base();

  switch (scenario) {
    case 'clear':
      // 검수 중·보완 필요·수집 중 데이터셋을 사용 가능으로 정리
      d.datasets = d.datasets.map((x) =>
        x.status === 'reviewing' || x.status === 'collecting' || x.status === 'needsFix'
          ? { ...x, status: 'available', qualityStatus: x.qualityStatus === 'good' ? 'good' : 'review' }
          : x);
      break;

    case 'collecting':
      patchDataset(d, 'DS-1003', { status: 'collecting' });
      patchDataset(d, 'DS-1009', { status: 'collecting' });
      patchDataset(d, 'DS-1006', { status: 'collecting' });
      // 활발한 수집·업로드 — 진행 중 반입 작업 추가
      d.ingestJobs = [
        { id: 'IN-3020', source: 'camera', dataType: 'image', name: 'CAM-L2 야간 자동 캡처', sampleCount: 1180, sizeMB: 2900, progress: 48, status: 'collecting', labeled: false, startedBy: '시스템(스케줄)', startedAt: '09:10' },
        { id: 'IN-3019', source: 'upload', dataType: 'image', name: '신규 결함 유형 업로드', sampleCount: 760, sizeMB: 1900, progress: 72, status: 'uploading', labeled: false, startedBy: '정품질', startedAt: '09:28' },
        { id: 'IN-3018', source: 'eventStore', dataType: 'clip', name: '환경 이벤트 클립 수집', sampleCount: 410, sizeMB: 6100, progress: 90, status: 'processing', labeled: false, startedBy: '최환경', startedAt: '08:50' },
        ...d.ingestJobs,
      ];
      break;

    case 'reviewPending':
      // 검수 대기 급증 → reviewing 다수
      ['DS-1006', 'DS-1007', 'DS-1010', 'DS-1001'].forEach((id) => patchDataset(d, id, { status: 'reviewing' }));
      break;

    case 'lackClasses': {
      // 데이터 부족 클래스 증가 — 여러 데이터셋에서 lack 플래그 확대
      d.datasets = d.datasets.map((x) => ({
        ...x,
        classes: x.classes.map((c, i) => (c.total < 2200 && !c.lack && i > 0 ? { ...c, lack: true, lackReason: 'lowData' as LackReason } : c)),
      }));
      break;
    }

    case 'imbalance':
      // 클래스 불균형 심화 — 품질 불균형 지수 상승 + imbalance 플래그
      d.datasets = d.datasets.map((x) => ({
        ...x,
        quality: { ...x.quality, imbalance: Math.round(x.quality.imbalance * 2.2 * 10) / 10 },
        classes: x.classes.map((c) => (c.total < 1600 ? { ...c, imbalance: true } : c)),
        qualityStatus: x.qualityStatus === 'good' ? 'review' : x.qualityStatus,
      }));
      break;

    case 'trainingRunning': {
      // 진행 중 학습 증가 — 대기·일시정지 잡을 실행 중으로 전환 + GPU 상승
      d.trainingJobs = d.trainingJobs.map((j) =>
        j.id === 'JOB-3303' ? { ...j, status: 'running', progress: 8, gpuPct: 55, eta: '12:05', stage: 'preprocess', startedAt: '09:40' }
          : j.id === 'JOB-3298' ? { ...j, status: 'running', progress: 52, gpuPct: 66, eta: '11:02', stage: 'train' }
            : j);
      d.gpu = { ...baseGpu(), usedPct: 86, usedGpus: 7, memUsedPct: 79, temp: 71, queueLen: 0 };
      break;
    }

    case 'trainingFailed':
      d.trainingJobs = d.trainingJobs.map((j) =>
        j.id === 'JOB-3301'
          ? { ...j, status: 'failed', progress: 72, gpuPct: 0, eta: '실패', stage: 'train', note: 'CUDA out of memory — 배치 크기 초과',
              logs: [...j.logs, '[09:41:12] RuntimeError: CUDA out of memory (batch=64) · 학습 중단'] }
          : j);
      d.gpu = { ...baseGpu(), usedPct: 44, usedGpus: 3, memUsedPct: 40 };
      break;

    case 'gpuHigh':
      d.gpu = {
        ...baseGpu(), usedPct: 98, usedGpus: 8, memUsedPct: 94, temp: 83, queueLen: 4,
        nodes: baseGpu().nodes.map((n) => ({ ...n, usedPct: Math.max(n.usedPct, 90), memPct: Math.max(n.memPct, 82), temp: Math.max(n.temp, 78), job: n.job ?? 'surface-defect-v12' })),
      };
      d.freshness = { ...d.freshness, gpu: 'delay' };
      break;

    case 'qualityLow':
      patchDataset(d, 'DS-1006', { qualityStatus: 'needsFix', qualityScore: 52, status: 'needsFix' });
      patchDataset(d, 'DS-1011', { qualityStatus: 'unusable', qualityScore: 41, status: 'needsFix' });
      patchDataset(d, 'DS-1003', { qualityStatus: 'needsFix', qualityScore: 60, status: 'needsFix' });
      d.datasets = d.datasets.map((x) =>
        x.id === 'DS-1006' ? { ...x, quality: { ...x.quality, labelMissingRate: 14.2, corrupt: 26, lowRes: 240, status: 'needsFix' } } : x);
      break;

    case 'frozen':
      // 동결 검증셋 다수 — reviewing/available 데이터셋 동결 처리
      d.datasets = d.datasets.map((x) =>
        x.status === 'available' || x.status === 'reviewing'
          ? { ...x, status: 'frozen', split: { ...x.split, frozen: true }, freeze: { ...x.freeze, frozenAt: '2026-07-12', frozenBy: x.owner, changeable: false } }
          : x);
      break;

    case 'drift':
      patchDataset(d, 'DS-1001', { qualityStatus: 'review', qualityScore: 79 });
      d.datasets = d.datasets.map((x) =>
        x.id === 'DS-1001' ? { ...x, quality: { ...x.quality, drift: 9.8, status: 'review' } }
          : x.id === 'DS-1008' ? { ...x, quality: { ...x.quality, drift: 11.2, status: 'needsFix' }, qualityStatus: 'needsFix', qualityScore: 71 }
            : x);
      break;

    case 'bulk': {
      const extra: Dataset[] = Array.from({ length: 8 }, (_, i) => {
        const src = BASE_DATASETS[i % BASE_DATASETS.length];
        const n = 2000 + i;
        return {
          ...src,
          id: `DS-20${String(10 + i).padStart(2, '0')}`,
          name: `${src.name} (파생 ${i + 1})`,
          version: 'v1.0',
          samples: n * 3,
          status: (['available', 'reviewing', 'collecting', 'needsFix'] as DatasetStatus[])[i % 4],
          classes: src.classes.map((c) => ({ ...c })),
          quality: { ...src.quality },
          split: { ...src.split },
          freeze: { ...src.freeze },
          composition: { ...src.composition },
          versionHistory: src.versionHistory.map((v) => ({ ...v })),
          usedModelsList: [],
          jobs: [],
        };
      });
      d.datasets = [...d.datasets, ...extra];
      break;
    }

    case 'empty':
      d.datasets = [];
      d.trainingJobs = [];
      d.ingestJobs = [];
      d.gpu = { usedPct: 0, usedGpus: 0, totalGpus: 8, memUsedPct: 0, temp: 38, queueLen: 0, nodes: [] };
      d.freshness = { lastSync: '—', datasetRepo: 'down', objectStore: 'down', trainServer: 'down', gpu: 'down' };
      break;

    case 'normal':
    default:
      break;
  }
  return finalizeData(d);
}
