/**
 * ============================================================================
 * 파일: src/modules/ai-models/model-versions/mock.ts
 * 목적: 모델 버전 관리 페이지 Mock 데이터 + 타입 + 시나리오 빌더
 * 설명:
 *   - 공장 AI 모델(객체 탐지·분류·OCR·이상 탐지·RUL·퓨전)의 버전·성능·검증·배포·
 *     롤백 상태를 통합 관리한다. 프론트는 백엔드 통합 API(AI Core·모델 저장소·추론
 *     서버)로만 데이터를 받으며, 배포·롤백·승인은 승인 기반 "요청" 형태로만 다룬다.
 *   - 정합성 원칙: 모델(models) 배열을 단일 진실원본으로 두고 KPI 6종을 파생 함수
 *     (deriveKpi/finalize)로 계산한다. base()와 모든 시나리오 끝에서 호출해 KPI 카드
 *     숫자 = 목록 모달 행 수가 항상 일치하게 한다. KpiModal은 동일한 술어(isXXX)를
 *     재사용한다.
 *   - 개발 상태·검증 상태·배포 상태는 서로 다른 축으로 분리해 관리한다.
 *   - 대표 성능은 항상 지표 이름과 함께 표기한다(예: "mAP 0.912", "MAE 5.2일").
 * ============================================================================
 */

/* ── 라벨/톤 맵 ──────────────────────────────────────────────────────────── */

/** 모델 유형 (분류축) */
export type ModelType = 'detection' | 'classification' | 'ocr' | 'anomaly' | 'rul' | 'fusion';
export const MODEL_TYPE: Record<ModelType, { label: string; icon: string; tone: string }> = {
  detection: { label: '객체 탐지', icon: 'scan-search', tone: 'blue' },
  classification: { label: '분류', icon: 'layers', tone: 'violet' },
  ocr: { label: 'OCR', icon: 'scroll-text', tone: 'green' },
  anomaly: { label: '이상 탐지', icon: 'activity', tone: 'amber' },
  rul: { label: 'RUL 예측', icon: 'gauge', tone: 'blue' },
  fusion: { label: '퓨전', icon: 'brain-circuit', tone: 'violet' },
};

/** 적용 도메인 */
export type Domain = 'quality' | 'predictive' | 'safety' | 'environment' | 'resource';
export const DOMAIN: Record<Domain, { label: string; tone: string }> = {
  quality: { label: '품질', tone: 'blue' },
  predictive: { label: '예지보전', tone: 'violet' },
  safety: { label: '안전', tone: 'red' },
  environment: { label: '환경', tone: 'green' },
  resource: { label: '자원순환', tone: 'amber' },
};

/** 개발 상태 (개발 중 → 운영 중 → 롤백) */
export type DevState =
  | 'developing' | 'trained' | 'validating' | 'approvalPending' | 'approved'
  | 'rejected' | 'deployed' | 'running' | 'rolledback';
export const DEV_STATE: Record<DevState, { label: string; tone: string }> = {
  developing: { label: '개발 중', tone: 'neutral' },
  trained: { label: '학습 완료', tone: 'blue' },
  validating: { label: '검증 중', tone: 'violet' },
  approvalPending: { label: '승인 대기', tone: 'amber' },
  approved: { label: '승인', tone: 'green' },
  rejected: { label: '반려', tone: 'red' },
  deployed: { label: '배포됨', tone: 'green' },
  running: { label: '운영 중', tone: 'green' },
  rolledback: { label: '롤백', tone: 'red' },
};

/** 검증 상태 */
export type ValState = 'unverified' | 'autoValidating' | 'fieldValidating' | 'passed' | 'conditional' | 'failed';
export const VAL_STATE: Record<ValState, { label: string; tone: string }> = {
  unverified: { label: '미검증', tone: 'neutral' },
  autoValidating: { label: '자동검증 중', tone: 'violet' },
  fieldValidating: { label: '현장검증 중', tone: 'violet' },
  passed: { label: '통과', tone: 'green' },
  conditional: { label: '조건부', tone: 'amber' },
  failed: { label: '실패', tone: 'red' },
};

/** 배포 상태 */
export type DeployState = 'notDeployed' | 'deployPending' | 'deploying' | 'deployed' | 'rolledback';
export const DEPLOY_STATE: Record<DeployState, { label: string; tone: string }> = {
  notDeployed: { label: '미배포', tone: 'neutral' },
  deployPending: { label: '배포 대기', tone: 'blue' },
  deploying: { label: '배포 중', tone: 'violet' },
  deployed: { label: '배포 완료', tone: 'green' },
  rolledback: { label: '롤백', tone: 'red' },
};

/** 연결 상태 (AI Core / 모델 저장소 / 추론 서버) */
export type Conn = 'ok' | 'delay' | 'down';
export const CONN: Record<Conn, { label: string; tone: string }> = {
  ok: { label: '정상', tone: 'green' },
  delay: { label: '지연', tone: 'amber' },
  down: { label: '오프라인', tone: 'red' },
};

/* ── 타입 ────────────────────────────────────────────────────────────────── */

/** 성능 지표 행 (검증·현장 값 + 이전 버전 대비) */
export interface MetricRow {
  name: string;      // 지표 이름 (예: mAP, Precision, MAE)
  suffix: string;    // 단위 접미사 ('%', '', '일', '시간', ' FPS')
  digits: number;    // 소수 자릿수
  up: boolean;       // true=높을수록 좋음, false=낮을수록 좋음
  val: number;       // 검증 값
  field: number;     // 현장 운영 값
  vsPrev: number;    // 이전 버전 대비 검증 값 증감
}

/** 버전 스냅샷 (버전 비교용) */
export interface VersionSnap {
  version: number;
  label: string;             // v12
  metrics: { name: string; suffix: string; digits: number; up: boolean; val: number; field: number }[];
}

/** 원인 후보 */
export interface CauseCandidate { rank: number; label: string; source: string; deviation: string }
/** 배포 이력 */
export interface DeployRecord { time: string; version: string; action: string; by: string; result: string; tone: string }
/** 변경 이력 */
export interface ChangeRecord { version: string; date: string; summary: string; author: string }

/** 데이터셋 요약 (학습 데이터 관리 링크용) */
export interface DatasetRef { name: string; version: string; samples: number; classes: number; period: string }

/** 검증 상세 */
export interface Validation {
  autoPass: boolean;
  fieldPass: boolean;
  perfPass: boolean;
  fpUnder: boolean;
  fnUnder: boolean;
  inferTime: string;
  resource: string;
  datasetIntegrity: boolean;
  vsPrevImprove: string;
}

/** 배포 상세 */
export interface DeployInfo {
  scope: string;          // 대상 공장·라인·카메라·설비
  method: string;         // 배포 방식
  schedule: string;       // 예약
  impactDevices: number;  // 영향받는 장치 수
  downtime: string;       // 예상 중단 시간
  progress: number;       // 진행률 %
  stage: string;          // 현재 단계
}

/** 운영 모니터링 상세 */
export interface MonitorInfo {
  fieldPerf: string;      // 현장 성능 (지표명 포함)
  fp: string;             // 오탐률
  fn: string;             // 미탐률
  failRate: string;       // 추론 실패율
  inferMs: string;        // 평균 추론시간
  reReview: string;       // 작업자 재판정률
  drift: string;          // 드리프트
  causes: CauseCandidate[]; // 입력 분포 변화 원인 후보
}

/** 모델 (단일 진실원본) */
export interface Model {
  id: string;             // 기술 모델명 (예: weld-defect-det)
  label: string;          // 한글 표시명
  version: number;
  fullId: string;         // `${id}:v${version}`
  type: ModelType;
  domain: Domain;
  devState: DevState;
  valState: ValState;
  deployState: DeployState;
  metric: { name: string; value: string };   // 대표 성능 (지표명 + 값)
  metrics: MetricRow[];   // 유형별 지표 세트
  versions: VersionSnap[];// 버전 스냅샷 (비교용)
  perfWindows: { label: string; validation: string; field: string }[]; // 대표 지표 24h/7d/30d
  target: { factory: string; lines: string[]; cameras: string[] };
  targetSummary: string;
  lastDeploy: string;
  owner: string;
  drift: number;          // %
  datasetRef: DatasetRef;
  labelPending: { fp: number; fn: number };
  prevVersion: number | null;
  nextCandidate: string | null;
  framework: string;
  fileSize: string;
  hash: string;
  inputSpec: string;
  outputSpec: string;
  description: string;
  createdAt: string;
  validation: Validation;
  deploy: DeployInfo;
  monitor: MonitorInfo;
  deployHistory: DeployRecord[];
  changeLog: ChangeRecord[];
}

/** KPI (배열에서 파생) */
export interface ModelKpi {
  operating: number;
  validationPending: number;
  approvalPending: number;
  deploying: number;
  drift: number;
  rollback: number;
}

export interface ModelData {
  ok: boolean;
  errorKind?: 'apiOffline';
  freshness: { lastSync: string; aiCore: Conn; registry: Conn; inferServer: Conn };
  kpi: ModelKpi;
  models: Model[];
}

/* ── KPI 파생 술어 (KpiModal에서 동일 재사용) ─────────────────────────────── */

export const DRIFT_LIMIT = 5;
export const isOperating = (m: Model) => m.deployState === 'deployed';
export const isValidationPending = (m: Model) =>
  m.valState === 'unverified' || m.valState === 'autoValidating' || m.valState === 'fieldValidating';
export const isApprovalPending = (m: Model) => m.devState === 'approvalPending';
export const isDeploying = (m: Model) => m.deployState === 'deploying' || m.deployState === 'deployPending';
export const isDrift = (m: Model) => m.deployState === 'deployed' && m.drift >= DRIFT_LIMIT;
export const isRollback = (m: Model) => m.deployState === 'rolledback' || m.devState === 'rolledback';

export type KpiKey = 'operating' | 'validationPending' | 'approvalPending' | 'deploying' | 'drift' | 'rollback';
export const KPI_PREDICATE: Record<KpiKey, (m: Model) => boolean> = {
  operating: isOperating,
  validationPending: isValidationPending,
  approvalPending: isApprovalPending,
  deploying: isDeploying,
  drift: isDrift,
  rollback: isRollback,
};

/* ── 성능 지표 템플릿 ────────────────────────────────────────────────────── */

interface Tmpl { name: string; suffix: string; digits: number; up: boolean; val: number }

const METRIC_TEMPLATES: Record<ModelType, Tmpl[]> = {
  detection: [
    { name: 'Precision', suffix: '%', digits: 1, up: true, val: 93.8 },
    { name: 'Recall', suffix: '%', digits: 1, up: true, val: 91.2 },
    { name: 'F1', suffix: '', digits: 3, up: true, val: 0.925 },
    { name: 'mAP', suffix: '', digits: 3, up: true, val: 0.912 },
    { name: '오탐률', suffix: '%', digits: 1, up: false, val: 4.1 },
    { name: '미탐률', suffix: '%', digits: 1, up: false, val: 3.6 },
    { name: 'FPS', suffix: ' FPS', digits: 0, up: true, val: 42 },
  ],
  classification: [
    { name: 'Accuracy', suffix: '%', digits: 1, up: true, val: 96.4 },
    { name: 'Precision', suffix: '%', digits: 1, up: true, val: 95.1 },
    { name: 'Recall', suffix: '%', digits: 1, up: true, val: 94.3 },
    { name: 'F1', suffix: '', digits: 3, up: true, val: 0.947 },
  ],
  ocr: [
    { name: '문자 정확도', suffix: '%', digits: 1, up: true, val: 98.2 },
    { name: '단어 정확도', suffix: '%', digits: 1, up: true, val: 95.6 },
    { name: '미인식률', suffix: '%', digits: 1, up: false, val: 1.8 },
    { name: '오인식률', suffix: '%', digits: 1, up: false, val: 2.1 },
  ],
  anomaly: [
    { name: 'F1', suffix: '', digits: 3, up: true, val: 0.933 },
    { name: '오탐률', suffix: '%', digits: 1, up: false, val: 3.4 },
    { name: '사전 감지시간', suffix: '시간', digits: 1, up: true, val: 6.2 },
  ],
  rul: [
    { name: 'MAE', suffix: '일', digits: 1, up: false, val: 5.2 },
    { name: 'RMSE', suffix: '일', digits: 1, up: false, val: 7.1 },
    { name: '구간 포함률', suffix: '%', digits: 1, up: true, val: 92.4 },
    { name: '7일 이전 감지율', suffix: '%', digits: 1, up: true, val: 88.6 },
  ],
  fusion: [
    { name: '시계열 F1', suffix: '', digits: 3, up: true, val: 0.918 },
    { name: 'Vision F1', suffix: '', digits: 3, up: true, val: 0.931 },
    { name: '퓨전 F1', suffix: '', digits: 3, up: true, val: 0.947 },
    { name: '오탐 감소율', suffix: '%', digits: 1, up: true, val: 38.2 },
  ],
};

/** 대표 지표 이름 (유형별 헤드라인) */
const HEADLINE: Record<ModelType, string> = {
  detection: 'mAP',
  classification: 'Accuracy',
  ocr: '문자 정확도',
  anomaly: 'F1',
  rul: 'MAE',
  fusion: '퓨전 F1',
};

const FRAMEWORK: Record<ModelType, string> = {
  detection: 'PyTorch 2.3 · YOLOv8',
  classification: 'PyTorch 2.3 · EfficientNet',
  ocr: 'PaddleOCR 2.7',
  anomaly: 'PyTorch · Autoencoder',
  rul: 'LightGBM · LSTM',
  fusion: 'PyTorch · Multimodal',
};

const IO_SPEC: Record<ModelType, { input: string; output: string }> = {
  detection: { input: '1280×720 RGB 프레임', output: 'bbox[] · class · score' },
  classification: { input: '384×384 RGB 패치', output: 'class · softmax score' },
  ocr: { input: '가변 크기 그레이스케일', output: 'text · char confidence' },
  anomaly: { input: '진동·온도 시계열 (256 window)', output: 'anomaly score · flag' },
  rul: { input: '센서 피처 벡터 (48)', output: 'RUL(일) · 신뢰구간' },
  fusion: { input: '시계열 + Vision 임베딩', output: 'fused score · class' },
};

function round(n: number, digits: number): number {
  const f = Math.pow(10, digits);
  return Math.round(n * f) / f;
}
export function fmtMetric(val: number, m: { suffix: string; digits: number }): string {
  return `${val.toFixed(m.digits)}${m.suffix}`;
}

/** 드리프트 반영 현장 값 계산 */
function fieldOf(t: Tmpl, drift: number): number {
  const f = drift / 100;
  const raw = t.up ? t.val * (1 - f * 0.6) : t.val * (1 + f * 1.2);
  return round(raw, t.digits);
}
/** 버전 스케일 (오래된 버전일수록 소폭 열세) */
function scaleVal(t: Tmpl, step: number): number {
  const factor = t.up ? 1 - step * 0.014 : 1 + step * 0.014;
  return round(t.val * factor, t.digits);
}

interface Seed {
  id: string; label: string; version: number; type: ModelType; domain: Domain;
  devState: DevState; valState: ValState; deployState: DeployState; drift: number;
  owner: string; factory: string; lines: string[]; cameras: string[];
  dataset: DatasetRef; labelPending: { fp: number; fn: number };
  lastDeploy: string; createdAt: string; nextCandidate?: string | null;
  deployInfo?: Partial<DeployInfo>;
}

function expand(s: Seed): Model {
  const tmpls = METRIC_TEMPLATES[s.type];
  const io = IO_SPEC[s.type];
  const metrics: MetricRow[] = tmpls.map((t) => {
    const prev = scaleVal(t, 1);
    return {
      name: t.name, suffix: t.suffix, digits: t.digits, up: t.up,
      val: t.val, field: fieldOf(t, s.drift),
      vsPrev: round(t.val - prev, t.digits),
    };
  });
  const head = metrics.find((m) => m.name === HEADLINE[s.type]) ?? metrics[0];

  // 버전 스냅샷 3종 (현재 · 직전 · 그 이전)
  const versions: VersionSnap[] = [0, 1, 2]
    .filter((step) => s.version - step >= 1)
    .map((step) => ({
      version: s.version - step,
      label: `v${s.version - step}`,
      metrics: tmpls.map((t) => ({
        name: t.name, suffix: t.suffix, digits: t.digits, up: t.up,
        val: scaleVal(t, step), field: fieldOf({ ...t, val: scaleVal(t, step) }, s.drift),
      })),
    }));

  const perfWindows = [
    { label: '24시간', j: 1.0 },
    { label: '7일', j: t7 },
    { label: '30일', j: t30 },
  ].map((w) => ({
    label: w.label,
    validation: fmtMetric(round(head.val * w.j, head.digits), head),
    field: fmtMetric(round(head.field * w.j, head.digits), head),
  }));

  const fpRow = metrics.find((m) => m.name === '오탐률');
  const fnRow = metrics.find((m) => m.name === '미탐률');
  const failRate = round(0.4 + s.drift * 0.14, 2);
  const inferMs = 38 + Math.round(s.drift * 3);
  const reReview = round(3.2 + s.drift * 0.5, 1);

  const validation: Validation = {
    autoPass: s.valState === 'passed' || s.valState === 'conditional' || s.valState === 'fieldValidating',
    fieldPass: s.valState === 'passed',
    perfPass: s.valState === 'passed' || s.valState === 'conditional',
    fpUnder: s.drift < 6 && s.valState !== 'failed',
    fnUnder: s.drift < 6 && s.valState !== 'failed',
    inferTime: `${inferMs}ms (기준 100ms)`,
    resource: `GPU ${34 + Math.round(s.drift)}% · MEM ${(2.6 + s.drift * 0.1).toFixed(1)}GB`,
    datasetIntegrity: s.valState !== 'failed',
    vsPrevImprove: `${head.vsPrev >= 0 ? '+' : ''}${fmtMetric(head.vsPrev, head)}`,
  };

  const deploy: DeployInfo = {
    scope: `${s.factory} · ${s.lines.join('·')} · 카메라/설비 ${s.cameras.length}대`,
    method: '무중단 핫스왑 (전체)',
    schedule: '즉시',
    impactDevices: s.cameras.length,
    downtime: '무중단 (0분)',
    progress: s.deployState === 'deployed' ? 100 : s.deployState === 'deploying' ? 45 : 0,
    stage: s.deployState === 'deployed' ? '운영 반영 완료'
      : s.deployState === 'deploying' ? '카나리 20% 반영 중'
      : s.deployState === 'deployPending' ? '승인 후 배포 대기' : '미배포',
    ...s.deployInfo,
  };

  const monitor: MonitorInfo = {
    fieldPerf: `${head.name} ${fmtMetric(head.field, head)}`,
    fp: fpRow ? fmtMetric(fpRow.field, fpRow) : `${round(4 + s.drift * 0.5, 1)}%`,
    fn: fnRow ? fmtMetric(fnRow.field, fnRow) : `${round(3.5 + s.drift * 0.4, 1)}%`,
    failRate: `${failRate}%`,
    inferMs: `${inferMs}ms`,
    reReview: `${reReview}%`,
    drift: `${s.drift.toFixed(1)}%`,
    causes: s.drift >= DRIFT_LIMIT
      ? [
          { rank: 1, label: '입력 조명·환경 조건 변화', source: '현장 프레임 분포', deviation: `분포 이동 +${(s.drift * 1.4).toFixed(0)}%` },
          { rank: 2, label: '신규 원료·부품 성상 유입', source: '데이터셋 커버리지', deviation: '미학습 클래스 관측' },
        ]
      : [{ rank: 1, label: '유의미한 입력 분포 변화 없음', source: '현장 프레임 분포', deviation: '기준 이내' }],
  };

  const deployHistory: DeployRecord[] = buildDeployHistory(s);
  const changeLog: ChangeRecord[] = buildChangeLog(s);

  return {
    id: s.id, label: s.label, version: s.version, fullId: `${s.id}:v${s.version}`,
    type: s.type, domain: s.domain, devState: s.devState, valState: s.valState, deployState: s.deployState,
    metric: { name: head.name, value: fmtMetric(head.val, head) },
    metrics, versions, perfWindows,
    target: { factory: s.factory, lines: s.lines, cameras: s.cameras },
    targetSummary: `${s.factory} · ${s.lines.length}개 라인 · ${s.cameras.length}대`,
    lastDeploy: s.lastDeploy, owner: s.owner, drift: s.drift,
    datasetRef: s.dataset, labelPending: s.labelPending,
    prevVersion: s.version > 1 ? s.version - 1 : null,
    nextCandidate: s.nextCandidate ?? null,
    framework: FRAMEWORK[s.type], fileSize: `${52 + (s.id.length % 40)} MB`,
    hash: `sha256:${s.id.replace(/[^a-z0-9]/g, '').slice(0, 8)}${s.version}f4c`,
    inputSpec: io.input, outputSpec: io.output,
    description: `${DOMAIN[s.domain].label} 도메인 ${MODEL_TYPE[s.type].label} 모델. ${s.label} 용도로 운영/검증한다.`,
    createdAt: s.createdAt,
    validation, deploy, monitor, deployHistory, changeLog,
  };
}

const t7 = 0.996;
const t30 = 0.99;

function buildDeployHistory(s: Seed): DeployRecord[] {
  const rows: DeployRecord[] = [];
  if (s.deployState === 'deployed' || s.deployState === 'deploying') {
    rows.push({ time: s.lastDeploy, version: `v${s.version}`, action: s.deployState === 'deploying' ? '배포 진행' : '배포 완료', by: s.owner, result: s.deployState === 'deploying' ? '카나리 반영 중' : '정상 반영', tone: s.deployState === 'deploying' ? 'violet' : 'green' });
  }
  if (s.deployState === 'rolledback') {
    rows.push({ time: s.lastDeploy, version: `v${s.version}`, action: '롤백', by: s.owner, result: `v${Math.max(1, s.version - 1)} 복원`, tone: 'red' });
  }
  if (s.version > 1) rows.push({ time: '2026-06-28 14:10', version: `v${s.version - 1}`, action: '배포 완료', by: s.owner, result: '정상 반영', tone: 'green' });
  if (s.version > 2) rows.push({ time: '2026-06-12 09:30', version: `v${s.version - 2}`, action: '배포 완료', by: s.owner, result: '정상 반영', tone: 'green' });
  return rows;
}

function buildChangeLog(s: Seed): ChangeRecord[] {
  const rows: ChangeRecord[] = [
    { version: `v${s.version}`, date: s.createdAt, summary: `${s.label} 데이터셋 ${s.dataset.version} 재학습 · 현장 오탐 보정 반영`, author: s.owner },
  ];
  if (s.version > 1) rows.push({ version: `v${s.version - 1}`, date: '2026-06-25', summary: '클래스 불균형 보정 · 증강 파이프라인 개선', author: s.owner });
  if (s.version > 2) rows.push({ version: `v${s.version - 2}`, date: '2026-06-08', summary: '초기 현장 배포 버전', author: s.owner });
  return rows;
}

/* ── 기본 시드 (정상 운영 시나리오) ──────────────────────────────────────── */

const D = (name: string, ver: string, samples: number, classes: number): DatasetRef =>
  ({ name, version: ver, samples, classes, period: '2026-04 ~ 2026-06' });

const BASE_SEEDS: Seed[] = [
  // ── 운영 중 (배포 완료) 5종 ─────────────────────────────────────────────
  { id: 'weld-defect-det', label: '용접 결함 탐지', version: 12, type: 'detection', domain: 'quality',
    devState: 'running', valState: 'passed', deployState: 'deployed', drift: 2.1, owner: '이비전',
    factory: '천안 1공장', lines: ['용접 A라인', '용접 B라인'], cameras: ['CAM-W1', 'CAM-W2', 'CAM-W3', 'CAM-W4'],
    dataset: D('용접 결함 데이터셋', 'v6', 48200, 7), labelPending: { fp: 18, fn: 6 },
    lastDeploy: '2026-07-09 10:20', createdAt: '2026-07-08', nextCandidate: 'weld-defect-det:v13(학습 완료)' },
  { id: 'surface-scratch-cls', label: '표면 스크래치 분류', version: 8, type: 'classification', domain: 'quality',
    devState: 'running', valState: 'passed', deployState: 'deployed', drift: 6.8, owner: '박모델',
    factory: '천안 1공장', lines: ['도장 라인'], cameras: ['CAM-P1', 'CAM-P2'],
    dataset: D('표면 결함 데이터셋', 'v4', 31400, 5), labelPending: { fp: 41, fn: 12 },
    lastDeploy: '2026-06-30 16:05', createdAt: '2026-06-29' },
  { id: 'label-ocr', label: '라벨 문자 인식', version: 5, type: 'ocr', domain: 'quality',
    devState: 'running', valState: 'passed', deployState: 'deployed', drift: 1.4, owner: '정검증',
    factory: '아산 2공장', lines: ['포장 라인'], cameras: ['CAM-L1', 'CAM-L2', 'CAM-L3'],
    dataset: D('라벨 OCR 데이터셋', 'v3', 22800, 62), labelPending: { fp: 9, fn: 4 },
    lastDeploy: '2026-07-05 11:40', createdAt: '2026-07-04' },
  { id: 'bearing-anomaly', label: '베어링 이상 탐지', version: 9, type: 'anomaly', domain: 'predictive',
    devState: 'running', valState: 'passed', deployState: 'deployed', drift: 5.6, owner: '최배포',
    factory: '천안 1공장', lines: ['압축기 1~4호기'], cameras: ['VIB-01', 'VIB-02', 'VIB-03', 'VIB-04'],
    dataset: D('설비 진동 데이터셋', 'v5', 18600, 3), labelPending: { fp: 27, fn: 9 },
    lastDeploy: '2026-07-01 08:15', createdAt: '2026-06-30' },
  { id: 'valve-rul', label: '밸브 잔존수명 예측', version: 5, type: 'rul', domain: 'predictive',
    devState: 'running', valState: 'passed', deployState: 'deployed', drift: 3.2, owner: '최배포',
    factory: '아산 2공장', lines: ['유틸리티 밸브 12기'], cameras: ['SEN-V01', 'SEN-V02'],
    dataset: D('밸브 수명 데이터셋', 'v4', 9800, 1), labelPending: { fp: 5, fn: 8 },
    lastDeploy: '2026-06-27 13:50', createdAt: '2026-06-26' },
  // ── 승인 대기 2종 ───────────────────────────────────────────────────────
  { id: 'ppe-helmet-det', label: '안전모 착용 탐지', version: 3, type: 'detection', domain: 'safety',
    devState: 'approvalPending', valState: 'conditional', deployState: 'notDeployed', drift: 0, owner: '김안전',
    factory: '천안 1공장', lines: ['출입 게이트', '고소 작업 구역'], cameras: ['CAM-G1', 'CAM-G2', 'CAM-H1'],
    dataset: D('PPE 안전 데이터셋', 'v2', 27600, 4), labelPending: { fp: 33, fn: 15 },
    lastDeploy: '—', createdAt: '2026-07-10' },
  { id: 'defect-cls-cand', label: '결함 분류 후보', version: 2, type: 'classification', domain: 'quality',
    devState: 'approvalPending', valState: 'passed', deployState: 'notDeployed', drift: 0, owner: '박모델',
    factory: '천안 1공장', lines: ['검사 라인'], cameras: ['CAM-I1', 'CAM-I2'],
    dataset: D('통합 결함 데이터셋', 'v3', 40100, 9), labelPending: { fp: 12, fn: 7 },
    lastDeploy: '—', createdAt: '2026-07-11' },
  // ── 검증 대기 2종 ───────────────────────────────────────────────────────
  { id: 'intrusion-fusion', label: '침입 퓨전 감지', version: 4, type: 'fusion', domain: 'safety',
    devState: 'validating', valState: 'fieldValidating', deployState: 'notDeployed', drift: 0, owner: '김안전',
    factory: '아산 2공장', lines: ['외곽 경계 구역'], cameras: ['CAM-F1', 'CAM-F2', 'RADAR-1'],
    dataset: D('경계 침입 데이터셋', 'v2', 14200, 3), labelPending: { fp: 21, fn: 11 },
    lastDeploy: '—', createdAt: '2026-07-09' },
  { id: 'emission-anomaly-cand', label: '배출 이상 탐지 후보', version: 6, type: 'anomaly', domain: 'environment',
    devState: 'trained', valState: 'autoValidating', deployState: 'notDeployed', drift: 0, owner: '정검증',
    factory: '천안 1공장', lines: ['배출구 TMS'], cameras: ['SEN-E01', 'SEN-E02'],
    dataset: D('배출 감시 데이터셋', 'v3', 12600, 2), labelPending: { fp: 8, fn: 5 },
    lastDeploy: '—', createdAt: '2026-07-10' },
  // ── 배포 진행 2종 ───────────────────────────────────────────────────────
  { id: 'waste-sort-det', label: '폐기물 선별 탐지', version: 7, type: 'detection', domain: 'resource',
    devState: 'deployed', valState: 'passed', deployState: 'deploying', drift: 0, owner: '최배포',
    factory: '아산 2공장', lines: ['선별 2라인', '선별 3라인'], cameras: ['CAM-S1', 'CAM-S2', 'CAM-S3'],
    dataset: D('폐기물 선별 데이터셋', 'v5', 36700, 8), labelPending: { fp: 24, fn: 10 },
    lastDeploy: '2026-07-12 09:05', createdAt: '2026-07-11',
    deployInfo: { method: '카나리 배포 (20%→100%)', progress: 45, stage: '카나리 20% 반영 중' } },
  { id: 'leak-det', label: '누유 탐지', version: 4, type: 'detection', domain: 'safety',
    devState: 'approved', valState: 'passed', deployState: 'deployPending', drift: 0, owner: '김안전',
    factory: '천안 1공장', lines: ['설비 하부 구역'], cameras: ['CAM-K1', 'CAM-K2'],
    dataset: D('누유 탐지 데이터셋', 'v3', 15900, 2), labelPending: { fp: 14, fn: 6 },
    lastDeploy: '—', createdAt: '2026-07-11',
    deployInfo: { method: '일부 배포 (1개 라인)', schedule: '2026-07-13 06:00 예약', progress: 0, stage: '승인 후 배포 대기' } },
  // ── 최근 롤백 1종 ───────────────────────────────────────────────────────
  { id: 'vibration-rul', label: '진동 기반 잔존수명', version: 6, type: 'rul', domain: 'predictive',
    devState: 'rolledback', valState: 'passed', deployState: 'rolledback', drift: 7.4, owner: '최배포',
    factory: '아산 2공장', lines: ['송풍기 3기'], cameras: ['SEN-B01', 'SEN-B02'],
    dataset: D('송풍기 수명 데이터셋', 'v4', 8200, 1), labelPending: { fp: 6, fn: 13 },
    lastDeploy: '2026-07-11 22:40', createdAt: '2026-07-05',
    deployInfo: { progress: 0, stage: 'v5로 롤백 완료' } },
];

/* ── 시나리오 ────────────────────────────────────────────────────────────── */

export type Scenario =
  | 'normal' | 'clear' | 'validationPending' | 'approvalPending' | 'deploying'
  | 'driftDetected' | 'rollback' | 'deployFailed' | 'validationFailed'
  | 'conditionalApproval' | 'bulkModels' | 'empty' | 'apiOffline';

export const SCENARIOS: { id: Scenario; label: string }[] = [
  { id: 'normal', label: '정상 운영' },
  { id: 'clear', label: '정상 (이슈 없음)' },
  { id: 'validationPending', label: '검증 대기 증가' },
  { id: 'approvalPending', label: '승인 대기 증가' },
  { id: 'deploying', label: '배포 진행 중' },
  { id: 'driftDetected', label: '성능 저하(드리프트)' },
  { id: 'rollback', label: '최근 롤백' },
  { id: 'deployFailed', label: '배포 실패' },
  { id: 'validationFailed', label: '검증 실패' },
  { id: 'conditionalApproval', label: '조건부 승인' },
  { id: 'bulkModels', label: '대량 모델' },
  { id: 'empty', label: '빈 데이터' },
  { id: 'apiOffline', label: '전체 백엔드 장애' },
];

export function deriveKpi(models: Model[]): ModelKpi {
  return {
    operating: models.filter(isOperating).length,
    validationPending: models.filter(isValidationPending).length,
    approvalPending: models.filter(isApprovalPending).length,
    deploying: models.filter(isDeploying).length,
    drift: models.filter(isDrift).length,
    rollback: models.filter(isRollback).length,
  };
}

function finalize(d: ModelData): ModelData {
  d.kpi = deriveKpi(d.models);
  return d;
}

/* ── 신규 모델 등록 (폼 입력 → 완전한 Model 생성) ───────────────────────────── */

/** 모델 등록 입력 (신규 모델 또는 기존 모델의 새 버전) */
export interface NewModelInput {
  mode: 'new' | 'version';
  id: string;            // 모델명(기술)
  label: string;         // 표시명
  version: number;
  type: ModelType;
  domain: Domain;
  owner: string;
  framework?: string;
  datasetName?: string;
  datasetVersion?: string;
  description?: string;
}

/** 폼 입력을 완전한 Model로 확장한다. 신규 등록은 학습 완료·미검증·미배포 상태. */
export function buildNewModel(inp: NewModelInput): Model {
  const seed: Seed = {
    id: inp.id, label: inp.label, version: inp.version, type: inp.type, domain: inp.domain,
    devState: 'trained', valState: 'unverified', deployState: 'notDeployed', drift: 0,
    owner: inp.owner, factory: '전체', lines: [], cameras: [],
    dataset: { name: inp.datasetName || '미지정', version: inp.datasetVersion || 'v1', samples: 0, classes: 0, period: '—' },
    labelPending: { fp: 0, fn: 0 },
    lastDeploy: '미배포', createdAt: '2026-07-13', nextCandidate: null,
  };
  const m = expand(seed);
  // 내부 키(id)는 모델명+버전으로 유일하게, 표시용 fullId는 expand가 생성한 값 유지.
  return {
    ...m,
    id: `${inp.id}-v${inp.version}`,
    description: inp.description || `신규 등록 모델 (${inp.mode === 'version' ? '새 버전' : '신규 모델'}) — 검증 전.`,
    framework: inp.framework || m.framework,
  };
}

function base(): ModelData {
  const d: ModelData = {
    ok: true,
    freshness: { lastSync: '09:42:18', aiCore: 'ok', registry: 'ok', inferServer: 'ok' },
    kpi: { operating: 0, validationPending: 0, approvalPending: 0, deploying: 0, drift: 0, rollback: 0 },
    models: BASE_SEEDS.map(expand),
  };
  return finalize(d);
}

export function apiOfflineData(): ModelData {
  const d = base();
  d.ok = false;
  d.errorKind = 'apiOffline';
  return d;
}

function patch(d: ModelData, id: string, fn: (s: Seed) => Seed): void {
  const seed = BASE_SEEDS.find((x) => x.id === id);
  if (!seed) return;
  d.models = d.models.map((m) => (m.id === id ? expand(fn({ ...seed })) : m));
}

export function buildModelData(scenario: Scenario): ModelData {
  if (scenario === 'apiOffline') return apiOfflineData();
  const d = base();

  switch (scenario) {
    case 'clear':
      // 드리프트·롤백 이슈 해소
      patch(d, 'surface-scratch-cls', (s) => ({ ...s, drift: 2.4 }));
      patch(d, 'bearing-anomaly', (s) => ({ ...s, drift: 3.1 }));
      patch(d, 'vibration-rul', (s) => ({ ...s, drift: 2.2, devState: 'running', deployState: 'deployed', lastDeploy: '2026-07-06 09:00' }));
      break;

    case 'validationPending':
      patch(d, 'defect-cls-cand', (s) => ({ ...s, devState: 'validating', valState: 'autoValidating' }));
      patch(d, 'leak-det', (s) => ({ ...s, devState: 'validating', valState: 'fieldValidating', deployState: 'notDeployed' }));
      break;

    case 'approvalPending':
      patch(d, 'intrusion-fusion', (s) => ({ ...s, devState: 'approvalPending', valState: 'passed' }));
      patch(d, 'emission-anomaly-cand', (s) => ({ ...s, devState: 'approvalPending', valState: 'passed' }));
      break;

    case 'deploying':
      patch(d, 'leak-det', (s) => ({ ...s, deployState: 'deploying', devState: 'deployed', lastDeploy: '2026-07-12 09:30', deployInfo: { method: '카나리 배포 (20%→100%)', progress: 30, stage: '카나리 20% 반영 중' } }));
      break;

    case 'driftDetected':
      patch(d, 'weld-defect-det', (s) => ({ ...s, drift: 8.2 }));
      patch(d, 'valve-rul', (s) => ({ ...s, drift: 6.1 }));
      break;

    case 'rollback':
      patch(d, 'surface-scratch-cls', (s) => ({ ...s, devState: 'rolledback', deployState: 'rolledback', drift: 9.1, lastDeploy: '2026-07-12 07:20', deployInfo: { progress: 0, stage: 'v7로 롤백 완료' } }));
      break;

    case 'deployFailed':
      patch(d, 'waste-sort-det', (s) => ({ ...s, devState: 'rolledback', deployState: 'rolledback', lastDeploy: '2026-07-12 09:22', deployInfo: { progress: 0, stage: '배포 실패 — 자동 롤백 완료' } }));
      break;

    case 'validationFailed':
      patch(d, 'emission-anomaly-cand', (s) => ({ ...s, devState: 'rejected', valState: 'failed' }));
      break;

    case 'conditionalApproval':
      patch(d, 'intrusion-fusion', (s) => ({ ...s, devState: 'approved', valState: 'conditional' }));
      break;

    case 'bulkModels': {
      const types: ModelType[] = ['detection', 'classification', 'ocr', 'anomaly', 'rul', 'fusion'];
      const domains: Domain[] = ['quality', 'predictive', 'safety', 'environment', 'resource'];
      const devs: DevState[] = ['running', 'validating', 'approvalPending', 'deployed', 'trained'];
      const deploys: DeployState[] = ['deployed', 'notDeployed', 'deploying', 'deployPending', 'deployed'];
      const vals: ValState[] = ['passed', 'autoValidating', 'conditional', 'passed', 'fieldValidating'];
      const extra: Model[] = Array.from({ length: 14 }, (_, i) =>
        expand({
          id: `aux-model-${i + 1}`, label: `보조 모델 ${i + 1}`, version: 2 + (i % 6),
          type: types[i % types.length], domain: domains[i % domains.length],
          devState: devs[i % devs.length], valState: vals[i % vals.length], deployState: deploys[i % deploys.length],
          drift: i % 4 === 0 ? 6 + (i % 3) : 2 + (i % 3), owner: ['이비전', '박모델', '정검증', '최배포', '김안전'][i % 5],
          factory: i % 2 === 0 ? '천안 1공장' : '아산 2공장', lines: [`라인 ${i + 1}`], cameras: [`CAM-X${i}`, `CAM-Y${i}`],
          dataset: D(`보조 데이터셋 ${i + 1}`, `v${1 + (i % 4)}`, 8000 + i * 900, 2 + (i % 6)),
          labelPending: { fp: 4 + i, fn: 2 + (i % 5) }, lastDeploy: '2026-07-10 10:00', createdAt: '2026-07-09',
        }),
      );
      d.models = [...d.models, ...extra];
      break;
    }

    case 'empty':
      d.models = [];
      d.freshness = { lastSync: '—', aiCore: 'down', registry: 'down', inferServer: 'down' };
      break;

    case 'normal':
    default:
      break;
  }
  return finalize(d);
}
