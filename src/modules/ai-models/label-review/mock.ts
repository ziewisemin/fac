/**
 * ============================================================================
 * 파일: src/modules/ai-models/label-review/mock.ts
 * 목적: 오탐 검토·라벨링 페이지 Mock 데이터 + 타입 + 시나리오 빌더
 * 설명:
 *   - AI 판정 결과 중 오탐(False-Positive)·미탐(False-Negative)·판정 불일치·
 *     저신뢰 판정·사용자 신고·샘플 검토 건을 하나의 검토 큐로 모아, 운영자가
 *     이미지/영상을 보며 라벨을 수정하고 모델 개선용 학습 데이터로 관리한다.
 *   - 프론트는 백엔드 통합 API로만 데이터를 받는다(라벨 저장소·이벤트 저장소·
 *     영상 클립 저장소). 재학습·검증셋 반영은 "학습 데이터 관리"로 요청 이관한다.
 *   - 정합성 원칙: 검토 항목(items) 배열을 단일 진실원본으로 두고, KPI·집계·반복
 *     오탐 분석을 파생 함수(deriveKpi/finalize)로 계산한다. base()와 모든 시나리오
 *     끝에서 호출해 KPI 카드 숫자 = 목록 모달 개수가 항상 일치하게 한다.
 *   - 구분(kind)·검토 상태(status)·우선순위(priority)는 서로 다른 축으로 관리한다.
 * 주요 export: 타입/라벨 맵, buildReviewData, SCENARIOS, ReviewData
 * ============================================================================
 */

/* ── 라벨/톤 맵 ──────────────────────────────────────────────────────────── */

/** 구분 (오탐/미탐/판정 불일치/저신뢰 판정/사용자 신고/샘플 검토) */
export type Kind = 'fp' | 'fn' | 'mismatch' | 'lowConf' | 'userReport' | 'sample';
export const KIND: Record<Kind, { label: string; tone: string; icon: string }> = {
  fp: { label: '오탐', tone: 'amber', icon: 'thumbs-down' },
  fn: { label: '미탐', tone: 'red', icon: 'alert-triangle' },
  mismatch: { label: '판정 불일치', tone: 'violet', icon: 'git-compare' },
  lowConf: { label: '저신뢰 판정', tone: 'blue', icon: 'gauge' },
  userReport: { label: '사용자 신고', tone: 'blue', icon: 'flag' },
  sample: { label: '샘플 검토', tone: 'neutral', icon: 'flask-conical' },
};

/** 검토 상태 (신규 → 검증셋 반영). OPEN = 신규~검토 중~보류 */
export type ReviewStatus =
  | 'new' | 'assigned' | 'reviewing' | 'hold'
  | 'done' | 'rereview' | 'retrain' | 'validated';
export const REVIEW_STATUS: Record<ReviewStatus, { label: string; tone: string }> = {
  new: { label: '신규', tone: 'red' },
  assigned: { label: '담당자 배정', tone: 'blue' },
  reviewing: { label: '검토 중', tone: 'violet' },
  hold: { label: '보류', tone: 'amber' },
  done: { label: '검토 완료', tone: 'green' },
  rereview: { label: '재검토 요청', tone: 'amber' },
  retrain: { label: '재학습 후보', tone: 'blue' },
  validated: { label: '검증셋 반영', tone: 'green' },
};
/** 미검토(진행 중)로 집계되는 상태 */
export const OPEN_STATUS: ReviewStatus[] = ['new', 'assigned', 'reviewing', 'hold'];

/** 우선순위 (긴급/높음/보통/낮음) */
export type Priority = 'urgent' | 'high' | 'normal' | 'low';
export const PRIORITY: Record<Priority, { label: string; tone: string }> = {
  urgent: { label: '긴급', tone: 'red' },
  high: { label: '높음', tone: 'amber' },
  normal: { label: '보통', tone: 'blue' },
  low: { label: '낮음', tone: 'neutral' },
};

/** 오탐 원인 유형 (표적 재학습을 위한 원인 태깅) */
export type FpCause = 'similar' | 'boundary' | 'lighting' | 'lensDirt' | 'productChange' | 'drift' | 'labelAmbiguous';
export const FP_CAUSE: Record<FpCause, { label: string; tone: string; hint: string; fix: string }> = {
  similar: { label: '유사 패턴 혼동', tone: 'amber', hint: '정상 패턴을 결함으로 오인', fix: '유사 정상 샘플 보강' },
  boundary: { label: '경계 사례', tone: 'blue', hint: '정상/이상 경계의 모호한 사례', fix: '경계 사례 라벨 보강' },
  lighting: { label: '조명·반사 변화', tone: 'violet', hint: '반사광·역광을 결함으로 오인', fix: '다양한 조명 샘플 보강' },
  lensDirt: { label: '렌즈 오염', tone: 'amber', hint: '카메라 렌즈 이물을 결함으로 오인', fix: '카메라 청소 + 오염 샘플 제외' },
  productChange: { label: '제품·원료 변경', tone: 'blue', hint: '학습에 없던 신규 제품·원료', fix: '신규 제품 데이터 수집' },
  drift: { label: '모델 드리프트', tone: 'red', hint: '데이터 분포 변화로 성능 저하', fix: '최신 데이터로 재학습' },
  labelAmbiguous: { label: '라벨 정의 모호', tone: 'neutral', hint: '클래스 정의가 불명확', fix: '라벨 가이드 정비' },
};

/** 검출 클래스 (품질·안전·환경 혼합 + 정상) */
export type DetClass =
  | 'scratch' | 'dent' | 'foreign' | 'malform' | 'contam'
  | 'noHelmet' | 'noGloves' | 'intrusion' | 'flame' | 'leak' | 'smoke' | 'normal';
export const CLASS: Record<DetClass, { label: string; tone: string; group: '품질' | '안전' | '환경' | '정상' }> = {
  scratch: { label: '스크래치', tone: 'amber', group: '품질' },
  dent: { label: '찍힘', tone: 'amber', group: '품질' },
  foreign: { label: '이물', tone: 'red', group: '품질' },
  malform: { label: '미성형', tone: 'violet', group: '품질' },
  contam: { label: '오염', tone: 'amber', group: '품질' },
  noHelmet: { label: '안전모 미착용', tone: 'red', group: '안전' },
  noGloves: { label: '장갑 미착용', tone: 'amber', group: '안전' },
  intrusion: { label: '보행자 침입', tone: 'red', group: '안전' },
  flame: { label: '화염', tone: 'red', group: '환경' },
  leak: { label: '누출', tone: 'red', group: '환경' },
  smoke: { label: '연기', tone: 'amber', group: '환경' },
  normal: { label: '정상', tone: 'green', group: '정상' },
};
/** 클래스 선택 UI 순서 (정상 우선 노출) */
export const CLASS_ORDER: DetClass[] = [
  'normal', 'scratch', 'dent', 'foreign', 'malform', 'contam',
  'noHelmet', 'noGloves', 'intrusion', 'flame', 'leak', 'smoke',
];

/** 검토 대상 모델 */
export type ModelKey = 'surface' | 'ppe' | 'env' | 'weld' | 'leak' | 'pack';
export const MODEL: Record<ModelKey, { name: string; version: string; dataset: string }> = {
  surface: { name: '표면 결함 검출', version: 'surface-defect v4.2', dataset: 'DS-surface-2026Q2' },
  ppe: { name: '안전보호구 검출', version: 'ppe-detect v3.8', dataset: 'DS-ppe-2026Q1' },
  env: { name: '환경 위험 감지', version: 'env-hazard v2.5', dataset: 'DS-env-2026Q2' },
  weld: { name: '용접 결함 검출', version: 'weld-defect v1.2', dataset: 'DS-weld-2026Q2' },
  leak: { name: '누출 감지', version: 'leak-detect v2.0', dataset: 'DS-leak-2026Q1' },
  pack: { name: '포장 검사', version: 'pack-inspect v1.5', dataset: 'DS-pack-2026Q2' },
};

/* ── 반복 오탐 분석 → 워크스페이스 큐 필터 (그룹 카드 클릭 시) ───────────────── */
export type WsFilterBy = 'class' | 'camera' | 'hour' | 'model';
/** 그룹 차원(by)의 오탐 전부를 큐로 (value 없음 = 카드 전체). value가 있으면 그 값만. */
export interface WsFilter { by: WsFilterBy; value?: string }
export const WS_FILTER_LABEL: Record<WsFilterBy, string> = { class: '클래스별 오탐', camera: '카메라별 오탐', hour: '시간대별 오탐', model: '모델 버전별 오탐' };
/** 항목이 워크스페이스 큐 필터에 해당하는지. value가 없으면 그 차원의 오탐 전부 통과. */
export function matchWsFilter(i: ReviewItem, f: WsFilter): boolean {
  if (!(i.kind === 'fp' || i.kind === 'mismatch' || i.kind === 'lowConf')) return false;
  if (f.value === undefined) return true; // 카드(그룹 전체) 선택 → 오탐 전부
  switch (f.by) {
    case 'class': return CLASS[i.aiVerdict as DetClass].label === f.value;
    case 'camera': return i.camera === f.value;
    case 'hour': return `${i.occurredAt.slice(0, 2)}시대` === f.value;
    case 'model': return MODEL[i.modelKey].version === f.value;
  }
}

/** 미디어 종류 */
export type Media = 'image' | 'video';

/* ── 타입 ────────────────────────────────────────────────────────────────── */

/** AI 감지/라벨 도형 (% 단위). points가 있으면 폴리곤(세그멘테이션), 없으면 박스. */
export interface Box { label: string; cls: DetClass; x: number; y: number; w: number; h: number; confidence: number; points?: { x: number; y: number }[] }
export interface Roi { label: string; x: number; y: number; w: number; h: number }

/** 검토 항목 (단일 진실원본) */
export interface ReviewItem {
  id: string;
  kind: Kind;
  media: Media;
  thumbnailTone: string;   // 썸네일 그라데이션용 톤
  classLabel: DetClass;    // 실제/현장 후보 클래스
  aiVerdict: DetClass;     // 모델이 예측한 클래스
  aiConfidence: number;    // AI 신뢰도 %
  workerVerdict?: DetClass; // 작업자 확정 클래스
  modelKey: ModelKey;
  camera: string;
  equip: string;
  plant: string;
  line: string;
  occurredAt: string;      // HH:MM
  priority: Priority;
  assignee?: string;
  status: ReviewStatus;
  boxes: Box[];
  roi?: Roi;
  reason?: string;         // 검토 사유
  memo?: string;
  fpCause?: FpCause;       // 오탐 원인 유형 (표적 재학습용 태깅)
  freezeCandidate: boolean; // 동결 검증셋 후보
  retrainCandidate: boolean; // 재학습 후보
}

/** 모델별 오탐 학습 개선 추적 (재학습 전/후 오탐률) */
export interface FpImprove {
  modelKey: ModelKey;
  fpBefore: number;    // 재학습 전 오탐률 %
  fpAfter: number;     // 재학습 후 오탐률 %
  lastRetrain: string; // 마지막 재학습일
  contributed: number; // 반영된 검토 샘플 수
  cycles: number;      // 누적 재학습 횟수
}

/** KPI (items에서 파생) */
export interface ReviewKpi {
  fpPending: number;   // 오탐 검토 대기
  fnPending: number;   // 미탐 검토 대기
  urgent: number;      // 긴급 검토
  unassigned: number;  // 담당자 미지정
  freeze: number;      // 동결 검증셋 후보
  recurrence: { pct: number; deltaP: number }; // 주간 재발률(헤드라인)
}

export interface ReviewData {
  ok: boolean;
  errorKind?: 'apiOffline';
  freshness: {
    lastSync: string;
    labelStore: 'ok' | 'delay' | 'down';
    eventStore: 'ok' | 'delay' | 'down';
    clipStore: 'ok' | 'delay' | 'down';
    reviewed: number;    // 오늘 검토 완료 건
    total: number;       // 오늘 유입 건
  };
  kpi: ReviewKpi;
  items: ReviewItem[];
  /** 주간 재발률 헤드라인 (KPI 파생 원본) */
  recurrence: { pct: number; deltaP: number; prevPct: number };
  /** 모델별 오탐 학습 개선 추적 */
  fpImprovement: FpImprove[];
}

/* ── 파생 헬퍼 ───────────────────────────────────────────────────────────── */

/** id 문자열을 이용한 결정적 좌표 생성 (박스 목업 위치) */
function seedPos(id: string, salt: number): number {
  let h = salt;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 1000;
  return h;
}

/** 기본 박스 1개 생성 (id 기반 결정적 위치) */
function autoBox(id: string, cls: DetClass, confidence: number): Box {
  const x = 18 + (seedPos(id, 7) % 40);
  const y = 20 + (seedPos(id, 13) % 34);
  const w = 20 + (seedPos(id, 17) % 18);
  const h = 20 + (seedPos(id, 23) % 18);
  return { label: CLASS[cls].label, cls, x, y, w, h, confidence };
}

interface ItemSeed {
  id: string;
  kind: Kind;
  classLabel: DetClass;
  aiVerdict: DetClass;
  aiConfidence: number;
  workerVerdict?: DetClass;
  modelKey: ModelKey;
  camera: string;
  equip: string;
  plant: string;
  line: string;
  occurredAt: string;
  priority: Priority;
  assignee?: string;
  status: ReviewStatus;
  media?: Media;
  freezeCandidate?: boolean;
  retrainCandidate?: boolean;
  reason?: string;
  memo?: string;
  fpCause?: FpCause;
  boxes?: Box[];
  roi?: Roi;
}

/** 오탐/불일치 항목에 결정적 오탐 원인을 부여한다 (명시값 우선). */
const FP_CAUSE_POOL: FpCause[] = ['similar', 'boundary', 'lighting', 'lensDirt', 'productChange', 'drift', 'labelAmbiguous'];
function autoFpCause(id: string): FpCause {
  return FP_CAUSE_POOL[seedPos(id, 5) % FP_CAUSE_POOL.length];
}

/** 구분별 썸네일 톤 (감지 클래스 톤을 기본으로) */
function toneOf(seed: ItemSeed): string {
  // 오탐은 모델이 감지한 클래스(aiVerdict) 톤, 미탐은 놓친 실제 클래스 톤
  const base = seed.kind === 'fn' || seed.kind === 'userReport' ? seed.classLabel : seed.aiVerdict;
  return CLASS[base].tone;
}

function mkItem(s: ItemSeed): ReviewItem {
  // 박스: 오탐/불일치/저신뢰는 모델 감지 클래스, 미탐/신고는 놓친 실제 클래스로 목업
  const boxCls = s.kind === 'fn' || s.kind === 'userReport' ? s.classLabel : s.aiVerdict;
  const boxes = s.boxes ?? (boxCls === 'normal' ? [] : [autoBox(s.id, boxCls, s.aiConfidence)]);
  return {
    id: s.id,
    kind: s.kind,
    media: s.media ?? 'image',
    thumbnailTone: toneOf(s),
    classLabel: s.classLabel,
    aiVerdict: s.aiVerdict,
    aiConfidence: s.aiConfidence,
    workerVerdict: s.workerVerdict,
    modelKey: s.modelKey,
    camera: s.camera,
    equip: s.equip,
    plant: s.plant,
    line: s.line,
    occurredAt: s.occurredAt,
    priority: s.priority,
    assignee: s.assignee,
    status: s.status,
    boxes,
    roi: s.roi,
    reason: s.reason,
    memo: s.memo,
    // 오탐·불일치는 원인 태깅(명시값 우선, 없으면 결정적 배정)으로 표적 재학습을 지원한다.
    fpCause: s.fpCause ?? (s.kind === 'fp' || s.kind === 'mismatch' ? autoFpCause(s.id) : undefined),
    freezeCandidate: s.freezeCandidate ?? false,
    retrainCandidate: s.retrainCandidate ?? false,
  };
}

/* ── 기본 데이터 (정상 운영 시나리오) ────────────────────────────────────── */

function baseItems(): ReviewItem[] {
  const seeds: ItemSeed[] = [
    // ── 미검토(OPEN) ──────────────────────────────────────────
    { id: 'RV-3101', kind: 'fp', classLabel: 'normal', aiVerdict: 'scratch', aiConfidence: 71, modelKey: 'surface', camera: 'CAM-QC-01', equip: '프레스 #3', plant: '아산 1공장', line: '표면검사 라인', occurredAt: '09:38', priority: 'urgent', status: 'new', roi: { label: '검사 ROI', x: 20, y: 16, w: 58, h: 62 } },
    { id: 'RV-3102', kind: 'fp', classLabel: 'normal', aiVerdict: 'foreign', aiConfidence: 64, modelKey: 'surface', camera: 'CAM-QC-04', equip: '도장 라인', plant: '아산 1공장', line: '표면검사 라인', occurredAt: '09:31', priority: 'high', assignee: '김검토', status: 'assigned' },
    { id: 'RV-3103', kind: 'fn', classLabel: 'noHelmet', aiVerdict: 'normal', aiConfidence: 55, modelKey: 'ppe', camera: 'CAM-SF-02', equip: '출입구 A', plant: '아산 2공장', line: '안전 구역', occurredAt: '09:26', priority: 'urgent', status: 'new', freezeCandidate: true },
    { id: 'RV-3104', kind: 'fn', classLabel: 'leak', aiVerdict: 'normal', aiConfidence: 48, modelKey: 'env', camera: 'CAM-EV-01', equip: '약품 탱크', plant: '아산 2공장', line: '환경 설비', occurredAt: '09:20', priority: 'high', assignee: '박안전', status: 'reviewing', media: 'video' },
    { id: 'RV-3105', kind: 'mismatch', classLabel: 'dent', aiVerdict: 'scratch', aiConfidence: 82, modelKey: 'surface', camera: 'CAM-QC-02', equip: '프레스 #1', plant: '아산 1공장', line: '표면검사 라인', occurredAt: '09:14', priority: 'normal', status: 'new' },
    { id: 'RV-3106', kind: 'lowConf', classLabel: 'contam', aiVerdict: 'contam', aiConfidence: 58, modelKey: 'surface', camera: 'CAM-QC-05', equip: '세정 설비', plant: '아산 1공장', line: '표면검사 라인', occurredAt: '09:08', priority: 'normal', assignee: '이품질', status: 'assigned' },
    { id: 'RV-3107', kind: 'userReport', classLabel: 'intrusion', aiVerdict: 'normal', aiConfidence: 40, modelKey: 'ppe', camera: 'CAM-SF-05', equip: '컨베이어 구역', plant: '아산 2공장', line: '안전 구역', occurredAt: '08:59', priority: 'urgent', status: 'new', media: 'video' },
    { id: 'RV-3108', kind: 'fp', classLabel: 'normal', aiVerdict: 'smoke', aiConfidence: 69, modelKey: 'env', camera: 'CAM-EV-03', equip: '건조로', plant: '아산 2공장', line: '환경 설비', occurredAt: '08:52', priority: 'normal', assignee: '최환경', status: 'hold', media: 'video' },
    { id: 'RV-3109', kind: 'sample', classLabel: 'normal', aiVerdict: 'normal', aiConfidence: 95, modelKey: 'surface', camera: 'CAM-QC-03', equip: '검사 스테이션', plant: '아산 1공장', line: '표면검사 라인', occurredAt: '08:44', priority: 'low', status: 'new', freezeCandidate: true },
    { id: 'RV-3110', kind: 'fp', classLabel: 'normal', aiVerdict: 'noGloves', aiConfidence: 73, modelKey: 'ppe', camera: 'CAM-SF-01', equip: '조립 셀', plant: '아산 2공장', line: '안전 구역', occurredAt: '08:37', priority: 'normal', assignee: '김검토', status: 'reviewing' },

    // ── 검토 완료/후속 ────────────────────────────────────────
    { id: 'RV-3095', kind: 'fp', classLabel: 'normal', aiVerdict: 'scratch', aiConfidence: 66, workerVerdict: 'normal', modelKey: 'surface', camera: 'CAM-QC-01', equip: '프레스 #3', plant: '아산 1공장', line: '표면검사 라인', occurredAt: '08:10', priority: 'normal', assignee: '김검토', status: 'done', retrainCandidate: true, reason: '반사광을 스크래치로 오인' },
    { id: 'RV-3096', kind: 'fn', classLabel: 'foreign', aiVerdict: 'normal', aiConfidence: 44, workerVerdict: 'foreign', modelKey: 'surface', camera: 'CAM-QC-04', equip: '도장 라인', plant: '아산 1공장', line: '표면검사 라인', occurredAt: '07:52', priority: 'high', assignee: '이품질', status: 'retrain', retrainCandidate: true, freezeCandidate: true, reason: '저조도에서 이물 미검출' },
    { id: 'RV-3097', kind: 'mismatch', classLabel: 'dent', aiVerdict: 'malform', aiConfidence: 78, workerVerdict: 'dent', modelKey: 'surface', camera: 'CAM-QC-02', equip: '프레스 #1', plant: '아산 1공장', line: '표면검사 라인', occurredAt: '07:33', priority: 'normal', assignee: '박안전', status: 'done', reason: '찍힘/미성형 클래스 혼동' },
    { id: 'RV-3098', kind: 'fp', classLabel: 'normal', aiVerdict: 'flame', aiConfidence: 61, workerVerdict: 'normal', modelKey: 'env', camera: 'CAM-EV-02', equip: '용해로', plant: '아산 2공장', line: '환경 설비', occurredAt: '07:05', priority: 'high', assignee: '최환경', status: 'validated', freezeCandidate: true, media: 'video', reason: '조명 반사를 화염으로 오인' },
    { id: 'RV-3099', kind: 'lowConf', classLabel: 'malform', aiVerdict: 'malform', aiConfidence: 59, workerVerdict: 'malform', modelKey: 'surface', camera: 'CAM-QC-05', equip: '세정 설비', plant: '아산 1공장', line: '표면검사 라인', occurredAt: '06:48', priority: 'low', assignee: '이품질', status: 'done' },
    { id: 'RV-3100', kind: 'fp', classLabel: 'normal', aiVerdict: 'dent', aiConfidence: 68, workerVerdict: 'normal', modelKey: 'surface', camera: 'CAM-QC-01', equip: '프레스 #3', plant: '아산 1공장', line: '표면검사 라인', occurredAt: '06:20', priority: 'normal', assignee: '김검토', status: 'rereview', reason: '재검토 요청 — 경계 사례' },
  ];
  return seeds.map(mkItem);
}

/* ── 파생 지표 (KPI·집계) ──────────────────────────────────────────────────
 * items 배열을 단일 진실원본으로 KPI를 파생한다.
 *   · 오탐 검토 대기 = kind==='fp' & OPEN
 *   · 미탐 검토 대기 = kind==='fn' & OPEN
 *   · 긴급 검토      = priority==='urgent' & OPEN
 *   · 담당자 미지정  = assignee 없음 & OPEN
 *   · 동결 검증셋 후보 = freezeCandidate===true (상태 무관)
 *   · 주간 재발률    = recurrence 헤드라인 (반복 오탐 분석으로 연결) */
function deriveKpi(d: ReviewData): ReviewKpi {
  const open = d.items.filter((i) => OPEN_STATUS.includes(i.status));
  return {
    fpPending: open.filter((i) => i.kind === 'fp').length,
    fnPending: open.filter((i) => i.kind === 'fn').length,
    urgent: open.filter((i) => i.priority === 'urgent').length,
    unassigned: open.filter((i) => !i.assignee).length,
    freeze: d.items.filter((i) => i.freezeCandidate).length,
    recurrence: { pct: d.recurrence.pct, deltaP: d.recurrence.deltaP },
  };
}

/** 파생 지표를 일괄 재계산한다. base()와 각 시나리오 변경 끝에서 호출한다. */
function finalize(d: ReviewData): ReviewData {
  d.kpi = deriveKpi(d);
  const reviewed = d.items.filter((i) => !OPEN_STATUS.includes(i.status)).length;
  d.freshness = { ...d.freshness, reviewed, total: d.items.length };
  return d;
}

/** 스토어 뮤테이션 후 KPI·신선도를 재계산한다 (카드=목록 정합 유지). */
export function reindex(d: ReviewData): ReviewData {
  return finalize({ ...d });
}

function base(): ReviewData {
  const d: ReviewData = {
    ok: true,
    freshness: { lastSync: '09:42:10', labelStore: 'ok', eventStore: 'ok', clipStore: 'ok', reviewed: 0, total: 0 },
    kpi: {
      fpPending: 0, fnPending: 0, urgent: 0, unassigned: 0, freeze: 0,
      recurrence: { pct: 0, deltaP: 0 },
    },
    items: baseItems(),
    recurrence: { pct: 3.4, deltaP: -0.6, prevPct: 4.0 },
    fpImprovement: [
      { modelKey: 'surface', fpBefore: 8.2, fpAfter: 4.1, lastRetrain: '2026-07-06', contributed: 1240, cycles: 3 },
      { modelKey: 'ppe', fpBefore: 6.5, fpAfter: 3.8, lastRetrain: '2026-06-28', contributed: 860, cycles: 2 },
      { modelKey: 'env', fpBefore: 9.1, fpAfter: 5.6, lastRetrain: '2026-07-02', contributed: 540, cycles: 2 },
    ],
  };
  return finalize(d);
}

export function apiOfflineData(): ReviewData {
  const d = base();
  d.ok = false;
  d.errorKind = 'apiOffline';
  return d;
}

/* ── 시나리오 ────────────────────────────────────────────────────────────── */

export type Scenario =
  | 'normal' | 'clear' | 'fpSurge' | 'fnPending' | 'urgent' | 'unassigned'
  | 'freezeCandidates' | 'highRecurrence' | 'bulkReview' | 'cameraFp'
  | 'modelVersionFp' | 'empty' | 'apiOffline';

export const SCENARIOS: { id: Scenario; label: string }[] = [
  { id: 'normal', label: '정상 운영' },
  { id: 'clear', label: '긴급 검토 없음' },
  { id: 'fpSurge', label: '오탐 급증' },
  { id: 'fnPending', label: '미탐 검토 대기' },
  { id: 'urgent', label: '긴급 검토 다수' },
  { id: 'unassigned', label: '담당자 미지정 다수' },
  { id: 'freezeCandidates', label: '동결 검증셋 후보' },
  { id: 'highRecurrence', label: '주간 재발률 급등' },
  { id: 'bulkReview', label: '대량 일괄 검토' },
  { id: 'cameraFp', label: '특정 카메라 오탐 집중' },
  { id: 'modelVersionFp', label: '특정 모델 버전 오탐' },
  { id: 'empty', label: '빈 데이터' },
  { id: 'apiOffline', label: '전체 백엔드 장애' },
];

/** 시나리오용 오탐 항목 다건 생성기 */
function fpBatch(prefix: string, count: number, over: Partial<ItemSeed>): ReviewItem[] {
  const cams = ['CAM-QC-01', 'CAM-QC-02', 'CAM-QC-04', 'CAM-SF-01', 'CAM-EV-03'];
  const cls: DetClass[] = ['scratch', 'foreign', 'dent', 'contam', 'malform'];
  return Array.from({ length: count }, (_, i) =>
    mkItem({
      id: `${prefix}${String(i + 1).padStart(2, '0')}`,
      kind: 'fp', classLabel: 'normal', aiVerdict: cls[i % cls.length], aiConfidence: 60 + (i % 18),
      modelKey: 'surface', camera: cams[i % cams.length], equip: '프레스 #' + (1 + (i % 3)),
      plant: '아산 1공장', line: '표면검사 라인', occurredAt: `09:${String(10 + i).padStart(2, '0')}`,
      priority: i % 5 === 0 ? 'urgent' : i % 2 === 0 ? 'high' : 'normal',
      status: (['new', 'assigned', 'reviewing'] as ReviewStatus[])[i % 3],
      ...over,
    }),
  );
}

export function buildReviewData(scenario: Scenario): ReviewData {
  if (scenario === 'apiOffline') return apiOfflineData();
  const d = base();

  switch (scenario) {
    case 'clear':
      // 긴급 open 항목을 검토 완료 처리 (긴급 검토 0)
      d.items = d.items.map((i) =>
        OPEN_STATUS.includes(i.status) && i.priority === 'urgent'
          ? { ...i, status: 'done', workerVerdict: i.kind === 'fp' ? 'normal' : i.classLabel, reason: '검토 완료' }
          : i,
      );
      break;

    case 'fpSurge':
      // 오탐 대량 유입 → 오탐 검토 대기 급증
      d.items = [...fpBatch('RV-32', 10, {}), ...d.items];
      d.recurrence = { pct: 6.8, deltaP: 2.8, prevPct: 4.0 };
      break;

    case 'fnPending': {
      // 미탐 대기 다수 추가
      const fns = Array.from({ length: 6 }, (_, i) =>
        mkItem({
          id: `RV-33${String(i + 1).padStart(2, '0')}`, kind: 'fn', classLabel: (['noHelmet', 'leak', 'foreign', 'intrusion', 'flame', 'noGloves'] as DetClass[])[i],
          aiVerdict: 'normal', aiConfidence: 38 + i * 3, modelKey: i % 2 === 0 ? 'ppe' : 'env',
          camera: `CAM-SF-0${1 + (i % 5)}`, equip: '안전 구역 ' + (1 + i), plant: '아산 2공장', line: '안전 구역',
          occurredAt: `09:${String(15 + i).padStart(2, '0')}`, priority: i < 2 ? 'urgent' : 'high',
          status: (['new', 'assigned', 'reviewing'] as ReviewStatus[])[i % 3], freezeCandidate: i % 3 === 0,
        }),
      );
      d.items = [...fns, ...d.items];
      break;
    }

    case 'urgent':
      // 다수 open 항목을 긴급으로 상향
      d.items = d.items.map((i, idx) =>
        OPEN_STATUS.includes(i.status) && idx % 2 === 0 ? { ...i, priority: 'urgent' } : i,
      );
      break;

    case 'unassigned':
      // open 항목 담당자 대거 해제
      d.items = d.items.map((i) => (OPEN_STATUS.includes(i.status) ? { ...i, assignee: undefined, status: i.status === 'assigned' ? 'new' : i.status } : i));
      break;

    case 'freezeCandidates':
      // 검토 완료된 오탐/미탐을 동결 검증셋 후보로 대거 등록
      d.items = d.items.map((i) =>
        (i.kind === 'fp' || i.kind === 'fn') ? { ...i, freezeCandidate: true } : i,
      );
      break;

    case 'highRecurrence': {
      // 동일 클래스(스크래치) 반복 오탐 집중 + 재발률 급등
      const rep = fpBatch('RV-34', 8, { aiVerdict: 'scratch', camera: 'CAM-QC-01', equip: '프레스 #3' });
      d.items = [...rep, ...d.items];
      d.recurrence = { pct: 9.8, deltaP: 5.4, prevPct: 4.4 };
      break;
    }

    case 'bulkReview': {
      // 동일 유형·카메라·모델·클래스 대량 유입 → 일괄 검토 데모
      const bulk = Array.from({ length: 16 }, (_, i) =>
        mkItem({
          id: `RV-35${String(i + 1).padStart(2, '0')}`, kind: 'fp', classLabel: 'normal', aiVerdict: 'contam', aiConfidence: 62 + (i % 10),
          modelKey: 'surface', camera: 'CAM-QC-05', equip: '세정 설비', plant: '아산 1공장', line: '표면검사 라인',
          occurredAt: `09:${String(1 + i).padStart(2, '0')}`, priority: 'normal', status: 'new',
        }),
      );
      d.items = [...bulk, ...d.items];
      break;
    }

    case 'cameraFp': {
      // 특정 카메라(CAM-QC-04)에 오탐 집중
      const cam = fpBatch('RV-36', 9, { camera: 'CAM-QC-04', equip: '도장 라인', aiVerdict: 'foreign' });
      d.items = [...cam, ...d.items];
      d.recurrence = { pct: 7.2, deltaP: 3.0, prevPct: 4.2 };
      break;
    }

    case 'modelVersionFp': {
      // 특정 모델 버전(env-hazard v2.5)에 오탐 집중
      const mv = Array.from({ length: 8 }, (_, i) =>
        mkItem({
          id: `RV-37${String(i + 1).padStart(2, '0')}`, kind: 'fp', classLabel: 'normal',
          aiVerdict: (['smoke', 'flame', 'leak'] as DetClass[])[i % 3], aiConfidence: 60 + (i % 12),
          modelKey: 'env', camera: `CAM-EV-0${1 + (i % 3)}`, equip: '환경 설비 ' + (1 + i), plant: '아산 2공장', line: '환경 설비',
          occurredAt: `09:${String(5 + i).padStart(2, '0')}`, priority: i % 4 === 0 ? 'high' : 'normal',
          status: (['new', 'assigned', 'reviewing'] as ReviewStatus[])[i % 3], media: 'video',
        }),
      );
      d.items = [...mv, ...d.items];
      d.recurrence = { pct: 8.1, deltaP: 3.9, prevPct: 4.2 };
      break;
    }

    case 'empty':
      d.items = [];
      d.recurrence = { pct: 0, deltaP: 0, prevPct: 0 };
      d.freshness = { ...d.freshness, lastSync: '—', labelStore: 'down', eventStore: 'down', clipStore: 'down' };
      break;

    case 'normal':
    default:
      break;
  }
  return finalize(d);
}
