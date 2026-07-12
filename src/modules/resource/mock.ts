/**
 * ============================================================================
 * 파일: src/modules/resource/mock.ts
 * 목적: 자원 순환 운영 페이지 Mock 데이터 + 타입 + 시나리오 빌더
 * 설명:
 *   - 폐기물·부산물·재활용 원료의 투입 → 선별(자력·와전류·NIR·Vision·로봇) →
 *     금속/플라스틱 회수 → SRF 생산 → 잔재물 배출까지의 자원 순환 공정을
 *     AI Vision·NIR·금속검출·중량계·로봇 데이터 기반으로 실시간 감시한다.
 *   - 프론트는 백엔드 통합 API로만 데이터를 받는다(직접 PLC/로봇/카메라 연결 안 함).
 *     장비 제어는 권한·승인·안전 확인·백엔드 검증을 거친 "요청" 형태로만 제공한다.
 *   - 정합성 원칙: 선별 라인(lines)·이벤트(events)·SRF LOT(srfLots)·장치(devices)·
 *     로봇(robots)·회수 실적(recovery) 배열을 단일 진실원본으로 두고, KPI·보조
 *     숫자·집계를 파생 함수(deriveKpi/finalize)로 계산한다. base()와 모든 시나리오
 *     끝에서 호출해 KPI 카드 숫자 = 목록 모달 개수/합계가 항상 일치하게 한다.
 *   - 위험도(긴급/주의/관찰/정보)와 처리 상태(신규~종료)는 별도 축으로 관리한다.
 * ============================================================================
 */

/* ── 라벨/톤 맵 ──────────────────────────────────────────────────────────── */

/** 위험도 (긴급/주의/관찰/정보) — 처리 상태와 혼합하지 않는다 */
export type Severity = 'urgent' | 'warn' | 'watch' | 'info';
export const SEVERITY: Record<Severity, { label: string; tone: string }> = {
  urgent: { label: '긴급', tone: 'red' },
  warn: { label: '주의', tone: 'amber' },
  watch: { label: '관찰', tone: 'blue' },
  info: { label: '정보', tone: 'neutral' },
};

/** 처리 상태 (신규 → 종료) */
export type EventStatus =
  | 'new' | 'confirmed' | 'assigned' | 'fieldCheck' | 'resorting' | 'acting'
  | 'normalized' | 'resolved' | 'closed' | 'falsePositive';
export const EVENT_STATUS: Record<EventStatus, { label: string; tone: string }> = {
  new: { label: '신규', tone: 'red' },
  confirmed: { label: '확인', tone: 'amber' },
  assigned: { label: '담당자 배정', tone: 'blue' },
  fieldCheck: { label: '현장 확인 중', tone: 'violet' },
  resorting: { label: '재선별 중', tone: 'violet' },
  acting: { label: '조치 중', tone: 'violet' },
  normalized: { label: '정상화 확인', tone: 'green' },
  resolved: { label: '조치 완료', tone: 'green' },
  closed: { label: '종료', tone: 'neutral' },
  falsePositive: { label: '오탐', tone: 'neutral' },
};
/** 미처리로 집계되는 상태 (진행 중) */
export const OPEN_STATUS: EventStatus[] = ['new', 'confirmed', 'assigned', 'fieldCheck', 'resorting', 'acting'];

/** 선별 라인 운영 상태 (단순 가동/주의로 표현하지 않는다) */
export type OpState =
  | 'run' | 'nearLimit' | 'overLimit' | 'recoveryLow' | 'throughputLow'
  | 'sortLow' | 'sensorFault' | 'cameraOffline' | 'nirDown' | 'robotCheck'
  | 'dataDelay' | 'paused' | 'maint';
export const OP_STATE: Record<OpState, { label: string; tone: string }> = {
  run: { label: '정상 가동', tone: 'green' },
  nearLimit: { label: '기준 근접', tone: 'amber' },
  overLimit: { label: '기준 초과', tone: 'red' },
  recoveryLow: { label: '회수율 저하', tone: 'amber' },
  throughputLow: { label: '처리량 저하', tone: 'amber' },
  sortLow: { label: '선별 성능 저하', tone: 'amber' },
  sensorFault: { label: '센서 이상', tone: 'red' },
  cameraOffline: { label: '카메라 오프라인', tone: 'red' },
  nirDown: { label: 'NIR 분석 중단', tone: 'red' },
  robotCheck: { label: '로봇 점검 필요', tone: 'amber' },
  dataDelay: { label: '데이터 수신 지연', tone: 'amber' },
  paused: { label: '일시 정지', tone: 'neutral' },
  maint: { label: '정비 중', tone: 'blue' },
};

/** 데이터 상태 (센서/계량/영상 수신) */
export type DataState = 'ok' | 'delay' | 'partial' | 'down' | 'frozen';
export const DATA_STATE: Record<DataState, { label: string; tone: string }> = {
  ok: { label: '정상 수신', tone: 'green' },
  delay: { label: '수신 지연', tone: 'amber' },
  partial: { label: '일부 누락', tone: 'amber' },
  down: { label: '수신 중단', tone: 'red' },
  frozen: { label: '값 고정', tone: 'amber' },
};

/** 공정 단계 */
export type Stage =
  | 'feed' | 'shred' | 'magnetic' | 'eddy' | 'nir' | 'vision' | 'robot' | 'srf' | 'residue' | 'mrv';
export const STAGE: Record<Stage, { label: string; short: string; icon: string }> = {
  feed: { label: '원료 투입', short: '투입', icon: 'boxes' },
  shred: { label: '파쇄', short: '파쇄', icon: 'settings' },
  magnetic: { label: '자력 선별', short: '자력', icon: 'magnet' },
  eddy: { label: '와전류 선별', short: '와전류', icon: 'zap' },
  nir: { label: 'NIR 재질 선별', short: 'NIR', icon: 'scan-search' },
  vision: { label: 'AI Vision 선별', short: 'Vision', icon: 'video' },
  robot: { label: '로봇 선별', short: '로봇', icon: 'bot' },
  srf: { label: 'SRF 생산', short: 'SRF', icon: 'flame' },
  residue: { label: '잔재물 배출', short: '잔재물', icon: 'trash-2' },
  mrv: { label: '탄소 감축 MRV', short: 'MRV', icon: 'leaf' },
};

/** 원료 유형 */
export type MaterialKind = 'plastic' | 'resin' | 'metal' | 'mixed' | 'byproduct' | 'packaging' | 'battery';
export const MATERIAL: Record<MaterialKind, { label: string }> = {
  plastic: { label: '폐플라스틱' },
  resin: { label: '폐합성수지' },
  metal: { label: '폐금속' },
  mixed: { label: '혼합 폐기물' },
  byproduct: { label: '산업 부산물' },
  packaging: { label: '포장 폐기물' },
  battery: { label: '폐배터리 혼입 원료' },
};

/** AI Vision 감지 객체 */
export type DetKind =
  | 'ferrous' | 'nonferrous' | 'pvc' | 'pet' | 'pe' | 'battery' | 'glass'
  | 'wood' | 'rubber' | 'wire' | 'hazard' | 'bulky' | 'contaminant';
export const DET_KIND: Record<DetKind, { label: string; tone: string }> = {
  ferrous: { label: '철금속', tone: 'blue' },
  nonferrous: { label: '비철금속', tone: 'violet' },
  pvc: { label: 'PVC', tone: 'red' },
  pet: { label: 'PET', tone: 'green' },
  pe: { label: 'PE', tone: 'green' },
  battery: { label: '배터리', tone: 'red' },
  glass: { label: '유리', tone: 'amber' },
  wood: { label: '목재', tone: 'amber' },
  rubber: { label: '고무', tone: 'neutral' },
  wire: { label: '전선', tone: 'violet' },
  hazard: { label: '위험 이물', tone: 'red' },
  bulky: { label: '대형 이물', tone: 'amber' },
  contaminant: { label: '오염 물질', tone: 'amber' },
};

/** 이벤트 유형 */
export type EventKind =
  | 'pvcOver' | 'battery' | 'metalLow' | 'foreignUp' | 'robotMiss' | 'nirLow'
  | 'jam' | 'throughputDrop' | 'residueUp' | 'srfSpec' | 'camDirty' | 'sensorLost';
export const EVENT_KIND: Record<EventKind, { label: string; icon: string }> = {
  pvcOver: { label: 'PVC 기준 초과', icon: 'scan-search' },
  battery: { label: '배터리 의심 물체 감지', icon: 'battery-warning' },
  metalLow: { label: '금속 회수율 저하', icon: 'magnet' },
  foreignUp: { label: '이물 증가', icon: 'alert-triangle' },
  robotMiss: { label: '로봇 미선별 증가', icon: 'bot' },
  nirLow: { label: 'NIR 신뢰도 저하', icon: 'scan-search' },
  jam: { label: '컨베이어 적체', icon: 'settings' },
  throughputDrop: { label: '처리량 급감', icon: 'trending-down' },
  residueUp: { label: '잔재물 증가', icon: 'trash-2' },
  srfSpec: { label: 'SRF 규격 부적합', icon: 'flame' },
  camDirty: { label: '카메라 오염', icon: 'video' },
  sensorLost: { label: '센서 연결 끊김', icon: 'wifi-off' },
};

/** 품질 검사 상태 */
export type QcState = 'pass' | 'near' | 'fail' | 'waiting' | 'recheck';
export const QC_STATE: Record<QcState, { label: string; tone: string }> = {
  pass: { label: '적합', tone: 'green' },
  near: { label: '기준 근접', tone: 'amber' },
  fail: { label: '부적합', tone: 'red' },
  waiting: { label: '검사 대기', tone: 'neutral' },
  recheck: { label: '재검 중', tone: 'violet' },
};

/** 출하 상태 */
export type ShipState = 'ready' | 'shipped' | 'hold' | 'inspect';
export const SHIP_STATE: Record<ShipState, { label: string; tone: string }> = {
  ready: { label: '출하 대기', tone: 'blue' },
  shipped: { label: '출하 완료', tone: 'green' },
  hold: { label: '출하 보류', tone: 'red' },
  inspect: { label: '검사 중', tone: 'amber' },
};

/** 장치 종류 */
export type DeviceKind =
  | 'conveyor' | 'shredder' | 'magnet' | 'eddy' | 'nir' | 'camera' | 'robot' | 'scale' | 'gate' | 'press';
export const DEVICE_KIND: Record<DeviceKind, { label: string; icon: string }> = {
  conveyor: { label: '컨베이어', icon: 'settings' },
  shredder: { label: '파쇄기', icon: 'settings' },
  magnet: { label: '자력 선별기', icon: 'magnet' },
  eddy: { label: '와전류 선별기', icon: 'zap' },
  nir: { label: 'NIR 센서', icon: 'scan-search' },
  camera: { label: 'Vision 카메라', icon: 'video' },
  robot: { label: '로봇 선별기', icon: 'bot' },
  scale: { label: '계량기', icon: 'gauge' },
  gate: { label: '배출 게이트', icon: 'sliders-horizontal' },
  press: { label: '압축·성형 설비', icon: 'boxes' },
};

/** 장치 상태 */
export type DeviceState = 'ok' | 'throughputLow' | 'overload' | 'sensorFault' | 'commDelay' | 'offline' | 'maint' | 'paused';
export const DEVICE_STATE: Record<DeviceState, { label: string; tone: string }> = {
  ok: { label: '정상', tone: 'green' },
  throughputLow: { label: '처리량 저하', tone: 'amber' },
  overload: { label: '과부하', tone: 'red' },
  sensorFault: { label: '센서 이상', tone: 'red' },
  commDelay: { label: '통신 지연', tone: 'amber' },
  offline: { label: '오프라인', tone: 'red' },
  maint: { label: '정비 중', tone: 'blue' },
  paused: { label: '일시 정지', tone: 'neutral' },
};

/** 제어 요청 상태 (승인 기반 요청 흐름) */
export type CtrlState = 'requested' | 'awaitApproval' | 'running' | 'done' | 'failed' | 'noResponse';
export const CTRL_STATE: Record<CtrlState, { label: string; tone: string }> = {
  requested: { label: '요청 중', tone: 'blue' },
  awaitApproval: { label: '승인 대기', tone: 'amber' },
  running: { label: '실행 중', tone: 'violet' },
  done: { label: '실행 완료', tone: 'green' },
  failed: { label: '실행 실패', tone: 'red' },
  noResponse: { label: '장치 응답 없음', tone: 'red' },
};

/* ── 타입 ────────────────────────────────────────────────────────────────── */

export interface HistoryStep { time: string; label: string; by?: string }
export interface CauseCandidate { rank: number; label: string; source: string; deviation: string; evidence?: string }

/** 실시간 선별 라인 현황 (단일 진실원본 일부) */
export interface SortLine {
  id: string;
  stage: Stage;
  line: string;          // 선별 1라인 / 전체 공정
  targetLabel: string;   // 목표 항목 (예: 금속 회수율)
  value: string;         // 현재 값 (문자열: 94.2% / Recall 91% / 2.1)
  unit: string;          // 단위
  target: string;        // 목표 또는 기준
  throughput: string;    // 처리량 (예: 82 t/h · 해당 없음)
  recovery: string;      // 회수율 (예: 94.2% · 해당 없음)
  aiConf: string;        // AI 신뢰도 (예: 97% · 해당 없음)
  deviceState: DeviceState | 'na';
  deviceNote?: string;   // 장치 상태 원인 (예: 로봇 1대 점검)
  dataState: DataState;
  opState: OpState;
  opCause?: string;      // 운영 상태 원인
}

/** AI 감지 박스 (% 단위) */
export interface DetBox { label: string; kind: DetKind; x: number; y: number; w: number; h: number; trackId?: string }
export interface Roi { label: string; x: number; y: number; w: number; h: number }

/** 실시간 AI Vision 선별 피드 */
export interface VisionFeed {
  id: string;
  camera: string;
  line: string;
  stage: Stage;
  status: 'ok' | 'offline';
  lastFrame: string;     // 마지막 프레임 시각
  latencyMs: number;     // 영상 지연 시간(ms)
  eventId?: string;
  severity?: Severity;
  detail?: string;       // 감지 요약
  confidence?: number;
  detectCount?: number;  // 감지 수량
  robotResult?: string;  // 로봇 처리 결과
  boxes: DetBox[];
  roi?: Roi;
}

/** NIR 재질 분석 현황 */
export interface NirReading {
  id: string;
  line: string;
  material: string;      // 현재 원료
  pvc: number;           // %
  pet: number;
  pe: number;
  etc: number;
  confidence: number;    // 분류 신뢰도 %
  spectrum: 'good' | 'noisy' | 'poor'; // 스펙트럼 품질
  status: 'ok' | 'lowConf' | 'contaminated' | 'calNeeded' | 'delay' | 'down';
  lastCal: string;       // 마지막 교정일
  lastRecv: string;      // 마지막 수신
  pvcLimit: number;      // 허용 기준(%)
  lot?: string;          // 관련 원료 LOT
}
export const NIR_STATUS: Record<NirReading['status'], { label: string; tone: string }> = {
  ok: { label: '정상', tone: 'green' },
  lowConf: { label: '신뢰도 저하', tone: 'amber' },
  contaminated: { label: '센서 오염', tone: 'amber' },
  calNeeded: { label: '교정 필요', tone: 'amber' },
  delay: { label: '데이터 지연', tone: 'amber' },
  down: { label: '분석 중단', tone: 'red' },
};

/** 즉시 확인 필요 이벤트 */
export interface RcEvent {
  id: string;
  time: string;
  line: string;
  stage: Stage;
  kind: EventKind;
  material?: DetKind;    // 감지 물질
  severity: Severity;
  aiConf: number;        // AI 신뢰도 %
  value: string;         // 현재 값
  limit: string;         // 기준 값
  status: EventStatus;
  assignee?: string;
  elapsedMin: number;
  trend: number[];
  visionId?: string;
  nirId?: string;
  deviceId?: string;
  robotId?: string;
  lotId?: string;
  causes: CauseCandidate[];
  recommend: string;
  history: HistoryStep[];
}

/** 자원 흐름 단계 (Sankey 스타일 단계형) */
export interface FlowStage {
  key: string;
  label: string;
  weight: number;        // 중량(t)
  ratio: number;         // 투입 대비 %
  lossFromPrev?: number; // 전 단계 대비 손실(t)
  tone: string;
  vsYesterday: number;   // 전일 대비 %p (증감)
}

/** 질량수지 */
export interface MassBalance {
  input: number;         // 총 투입량
  recovered: number;     // 총 회수량
  srf: number;           // SRF 생산량
  residue: number;       // 잔재물량
  inProcess: number;     // 공정 중 재고
  moisture: number;      // 수분 보정량
  diffPct: number;       // 질량수지 차이 %
  completeness: number;  // 데이터 완전성 %
  note?: string;         // 차이 원인
}

/** 추세 (탭별 시계열 + 목표선) */
export type TrendKey = 'input' | 'recovery' | 'metal' | 'srf' | 'residueRate' | 'co2';
export const TREND_META: Record<TrendKey, { label: string; unit: string }> = {
  input: { label: '원료 투입량', unit: 't' },
  recovery: { label: '자원 회수율', unit: '%' },
  metal: { label: '금속 회수량', unit: 't' },
  srf: { label: 'SRF 생산량', unit: 't' },
  residueRate: { label: '잔재물률', unit: '%' },
  co2: { label: 'CO₂ 저감량', unit: 'tCO₂e' },
};
export interface MetricTrend {
  key: TrendKey;
  series: { t: string; value: number; target: number }[];
  unit: string;
}

/** 선별 품질 현황 (회수물별) */
export interface QualityItem {
  id: string;
  product: string;       // 회수물 종류 (SRF/철스크랩/PET 등)
  output: string;        // 생산량
  purity: number;        // 순도 %
  moisture: number;      // 수분 %
  chlorine: number;      // 염소 함량 %
  foreign: number;       // 이물 함량 %
  calorie: number;       // 발열량 (kcal/kg)
  grade: string;         // 품질 등급
  qc: QcState;
  spec: boolean;         // 규격 적합
  chlorineLimit: number;
  lot?: string;
}

/** SRF 생산 LOT */
export interface SrfLot {
  id: string;
  time: string;          // 생산 시각
  amount: number;        // 생산량(t)
  grade: string;         // 품질 등급
  calorie: number;       // 발열량
  moisture: number;      // 수분 %
  chlorine: number;      // 염소 %
  foreign: number;       // 이물 %
  qc: QcState;
  ship: ShipState;
  materialLots: string[];// 관련 원료 LOT
}

/** 장치·센서 상태 */
export interface Device {
  id: string;
  name: string;
  kind: DeviceKind;
  line: string;
  state: DeviceState;
  throughput: string;    // 처리량
  load: number;          // 부하율 %
  sensor: 'ok' | 'fault' | 'na';
  comm: 'ok' | 'delay' | 'down';
  lastRecv: string;
  alarm?: string;
  maint: string;         // 정비 상태/예정
}

/** 로봇 선별 상태 */
export interface Robot {
  id: string;
  name: string;
  line: string;
  state: DeviceState;
  picksPerMin: number;   // 분당 픽 수
  successRate: number;   // 성공률 %
  missCount: number;     // 미선별 건수
  gripper: 'ok' | 'worn' | 'fault';
  visionLink: 'ok' | 'delay' | 'down';
  zone: string;          // 작업 영역
  lastError?: string;
  lastCheck: string;     // 마지막 점검일
}

/** 원료/제품 LOT */
export interface Lot {
  id: string;
  type: 'material' | 'product';
  // 원료
  supplier?: string;
  inboundDate?: string;
  material?: MaterialKind;
  weight?: number;
  moisture?: number;
  composition?: string;
  hazard?: boolean;
  feedLine?: string;
  feedTime?: string;
  // 제품
  product?: string;
  output?: number;
  line?: string;
  qc?: QcState;
  relatedLots?: string[];
  ship?: ShipState;
}

/** AI 선별 성능 (Vision / NIR) */
export interface AiPerf {
  channel: 'vision' | 'nir';
  label: string;
  detection: number;     // 검출률 %
  precision: number;     // 정밀도 %
  recall: number;        // Recall %
  falsePos: number;      // 오탐률 %
  falseNeg: number;      // 미탐률 %
  reReview: number;      // 작업자 재판정률 %
  robotSuccess?: number; // 로봇 선별 성공률 %
  model: string;         // 모델 버전
  lastRun: string;       // 마지막 분석 시각
  degradeCause?: string; // 성능 저하 원인 후보
}

/** 탄소 감축 MRV */
export interface Carbon {
  total: number;         // CO₂ 저감량 tCO₂e
  period: string;        // 산정 기간
  baseline: string;      // 기준 시나리오
  byMetal: number;       // 금속 회수 저감
  bySrf: number;         // SRF 대체 효과
  byLandfill: number;    // 매립 회피 효과
  transport: number;     // 운송 배출(차감)
  completeness: number;  // 데이터 완전성 %
  verify: 'done' | 'review' | 'lackData' | 'needFix' | 'verified';
  formula: string;       // 산식 버전
  targetPct: number;     // 목표 대비 %
}
export const CARBON_VERIFY: Record<Carbon['verify'], { label: string; tone: string }> = {
  done: { label: '산정 완료', tone: 'green' },
  review: { label: '검토 중', tone: 'amber' },
  lackData: { label: '데이터 부족', tone: 'red' },
  needFix: { label: '보완 필요', tone: 'amber' },
  verified: { label: '검증 완료', tone: 'green' },
};

/** KPI (배열에서 파생) */
export interface RcKpi {
  input: { value: number; targetPct: number; vsYesterday: number };
  recovery: { value: number; target: number; deltaP: number };
  metal: { value: number; ferrous: number; nonferrous: number };
  srf: { value: number; spec: number; waiting: number };
  fault: { total: number; urgent: number; check: number };
  co2: { value: number; targetPct: number };
}

export interface RcData {
  ok: boolean;
  errorKind?: 'apiOffline';
  freshness: {
    lastRecv: string;
    backend: 'ok' | 'delay' | 'down';
    visionAi: 'ok' | 'delay' | 'down';
    nir: 'ok' | 'delay' | 'down';
    linesOk: number;
    linesTotal: number;
    scale: 'ok' | 'delay' | 'down';
  };
  kpi: RcKpi;
  lines: SortLine[];
  events: RcEvent[];
  visionFeeds: VisionFeed[];
  nir: NirReading[];
  flow: FlowStage[];
  mass: MassBalance;
  trends: MetricTrend[];
  quality: QualityItem[];
  srfLots: SrfLot[];
  devices: Device[];
  robots: Robot[];
  lots: Lot[];
  aiPerf: AiPerf[];
  carbon: Carbon;
  /** 회수 실적 헤드라인 (KPI 파생 원본) */
  recovery: { inputT: number; inputTargetPct: number; inputVsYesterday: number; recoveryPct: number; recoveryTarget: number; ferrousT: number; nonferrousT: number };
  visionDown: boolean;
  nirDown: boolean;
  scaleDown: boolean;
}

/* ── 파생 헬퍼 ───────────────────────────────────────────────────────────── */

const H = (steps: [string, string, string?][]): HistoryStep[] => steps.map(([time, label, by]) => ({ time, label, by }));
const sp = (base: number, arr: number[]): number[] => arr.map((d) => Math.max(0, Math.round((base + d) * 10) / 10));

/* ── 기본 데이터 (정상 운영 시나리오) ────────────────────────────────────── */

const BASE_LINES: SortLine[] = [
  { id: 'L-1', stage: 'magnetic', line: '선별 1라인', targetLabel: '금속 회수율', value: '94.2', unit: '%', target: '목표 92%', throughput: '82 t/h', recovery: '94.2%', aiConf: '97%', deviceState: 'ok', dataState: 'ok', opState: 'run' },
  { id: 'L-2', stage: 'nir', line: '선별 2라인', targetLabel: 'PVC 함량', value: '2.1', unit: '%', target: '기준 2.0% 이하', throughput: '65 t/h', recovery: '91.4%', aiConf: '92%', deviceState: 'ok', dataState: 'ok', opState: 'overLimit', opCause: 'NIR PVC 함량 기준(2.0%) 초과 — 재선별 검토' },
  { id: 'L-3', stage: 'robot', line: '선별 3라인', targetLabel: '이물·배터리 감지', value: 'Recall 91', unit: '%', target: '목표 93%', throughput: '48 t/h', recovery: '89.8%', aiConf: '91%', deviceState: 'maint', deviceNote: '로봇 1대 점검', dataState: 'ok', opState: 'robotCheck', opCause: '로봇 선별기 1대 점검 중 — Recall 목표 미달' },
  { id: 'L-4', stage: 'mrv', line: '전체 공정', targetLabel: '데이터 완전성', value: '88', unit: '%', target: '목표 95%', throughput: '해당 없음', recovery: '해당 없음', aiConf: '해당 없음', deviceState: 'na', dataState: 'partial', opState: 'dataDelay', opCause: '계량·MRV 데이터 일부 누락 — 완전성 88%' },
  { id: 'L-5', stage: 'eddy', line: '선별 1라인', targetLabel: '비철 회수율', value: '90.6', unit: '%', target: '목표 88%', throughput: '80 t/h', recovery: '90.6%', aiConf: '95%', deviceState: 'ok', dataState: 'ok', opState: 'run' },
  { id: 'L-6', stage: 'vision', line: '선별 3라인', targetLabel: '이물 검출률', value: '95.4', unit: '%', target: '목표 93%', throughput: '48 t/h', recovery: '89.8%', aiConf: '94%', deviceState: 'ok', dataState: 'ok', opState: 'run' },
  { id: 'L-7', stage: 'srf', line: 'SRF 라인', targetLabel: '규격 적합률', value: '96.1', unit: '%', target: '목표 95%', throughput: '58 t/h', recovery: '—', aiConf: '—', deviceState: 'ok', dataState: 'ok', opState: 'run' },
  { id: 'L-8', stage: 'shred', line: '전처리 라인', targetLabel: '파쇄 처리량', value: '128', unit: 't/h', target: '목표 120 t/h', throughput: '128 t/h', recovery: '—', aiConf: '—', deviceState: 'ok', dataState: 'ok', opState: 'run' },
];

const BASE_FEEDS: VisionFeed[] = [
  { id: 'V-1', camera: 'CAM-L1-MAG', line: '선별 1라인', stage: 'magnetic', status: 'ok', lastFrame: '방금', latencyMs: 120, boxes: [] },
  { id: 'V-2', camera: 'CAM-L1-EDY', line: '선별 1라인', stage: 'eddy', status: 'ok', lastFrame: '방금', latencyMs: 130, boxes: [] },
  { id: 'V-3', camera: 'CAM-L2-NIR', line: '선별 2라인', stage: 'nir', status: 'ok', lastFrame: '1초 전', latencyMs: 140, detail: 'PVC 혼입 관찰', severity: 'warn', confidence: 87, detectCount: 3, boxes: [{ label: 'PVC', kind: 'pvc', x: 42, y: 30, w: 20, h: 26, trackId: 'T-2213' }] },
  { id: 'V-4', camera: 'CAM-L3-ROB', line: '선별 3라인', stage: 'robot', status: 'ok', lastFrame: '방금', latencyMs: 110, detail: '이물 다수 감지', severity: 'watch', confidence: 90, detectCount: 5, robotResult: '4/5 선별', boxes: [{ label: '대형 이물', kind: 'bulky', x: 28, y: 34, w: 26, h: 30, trackId: 'T-3187' }] },
  { id: 'V-5', camera: 'CAM-L3-VIS', line: '선별 3라인', stage: 'vision', status: 'ok', lastFrame: '방금', latencyMs: 125, boxes: [] },
  { id: 'V-6', camera: 'CAM-SRF-01', line: 'SRF 라인', stage: 'srf', status: 'ok', lastFrame: '1초 전', latencyMs: 150, boxes: [] },
  { id: 'V-7', camera: 'CAM-FEED-01', line: '전처리 라인', stage: 'feed', status: 'ok', lastFrame: '방금', latencyMs: 115, boxes: [] },
  { id: 'V-8', camera: 'CAM-SHR-01', line: '전처리 라인', stage: 'shred', status: 'ok', lastFrame: '2초 전', latencyMs: 160, boxes: [] },
  { id: 'V-9', camera: 'CAM-RES-01', line: '잔재물 배출', stage: 'residue', status: 'ok', lastFrame: '방금', latencyMs: 120, boxes: [] },
  { id: 'V-10', camera: 'CAM-L2-VIS', line: '선별 2라인', stage: 'vision', status: 'ok', lastFrame: '1초 전', latencyMs: 135, boxes: [] },
  { id: 'V-11', camera: 'CAM-L1-VIS', line: '선별 1라인', stage: 'vision', status: 'ok', lastFrame: '방금', latencyMs: 118, boxes: [] },
  { id: 'V-12', camera: 'CAM-GATE-01', line: '배출 게이트', stage: 'residue', status: 'offline', lastFrame: '4분 전', latencyMs: 0, boxes: [] },
];

const BASE_NIR: NirReading[] = [
  { id: 'N-1', line: '선별 2라인', material: '혼합 폐플라스틱', pvc: 2.1, pet: 41, pe: 38, etc: 18.9, confidence: 92, spectrum: 'good', status: 'ok', lastCal: '2026-06-20', lastRecv: '방금', pvcLimit: 2.0, lot: 'MAT-2261' },
  { id: 'N-2', line: '선별 1라인', material: '경질 플라스틱', pvc: 0.8, pet: 55, pe: 33, etc: 11.2, confidence: 95, spectrum: 'good', status: 'ok', lastCal: '2026-06-20', lastRecv: '방금', pvcLimit: 2.0, lot: 'MAT-2258' },
  { id: 'N-3', line: 'SRF 라인', material: '연질 혼합수지', pvc: 1.4, pet: 22, pe: 61, etc: 15.6, confidence: 90, spectrum: 'good', status: 'ok', lastCal: '2026-06-18', lastRecv: '1초 전', pvcLimit: 2.0, lot: 'MAT-2263' },
];

const BASE_FLOW: FlowStage[] = [
  { key: 'feed', label: '원료 투입', weight: 1920, ratio: 100, tone: 'accent', vsYesterday: 3.8 },
  { key: 'shred', label: '전처리·파쇄', weight: 1872, ratio: 97.5, lossFromPrev: 48, tone: 'blue', vsYesterday: 3.5 },
  { key: 'metal', label: '금속 회수', weight: 521, ratio: 27.1, lossFromPrev: 0, tone: 'violet', vsYesterday: 2.1 },
  { key: 'plastic', label: '재활용 원료', weight: 264, ratio: 13.8, tone: 'green', vsYesterday: 1.4 },
  { key: 'srf', label: 'SRF 생산', weight: 1020, ratio: 53.1, tone: 'amber', vsYesterday: 4.2 },
  { key: 'residue', label: '잔재물', weight: 115, ratio: 6.0, tone: 'neutral', vsYesterday: -0.6 },
  { key: 'disposal', label: '최종 처분', weight: 100, ratio: 5.2, tone: 'red', vsYesterday: -0.4 },
];

const BASE_MASS: MassBalance = {
  input: 1920, recovered: 785, srf: 1020, residue: 115, inProcess: 38, moisture: 24, diffPct: 0.9, completeness: 88,
  note: '차이 1% 이내 · 계량 데이터 정상 (MRV 데이터 완전성 88%)',
};

function trendSeries(base: number, amp: number, target: number, up = false): { t: string; value: number; target: number }[] {
  const hrs = ['03시', '04시', '05시', '06시', '07시', '08시', '09시', '현재'];
  return hrs.map((t, i) => {
    const v = base + Math.sin(i * 0.8) * amp + (up ? i * amp * 0.15 : 0);
    return { t, value: Math.round(v * 10) / 10, target };
  });
}
function baseTrends(): MetricTrend[] {
  return [
    { key: 'input', unit: 't', series: trendSeries(240, 14, 250, true) },
    { key: 'recovery', unit: '%', series: trendSeries(82, 1.4, 78) },
    { key: 'metal', unit: 't', series: trendSeries(64, 5, 62, true) },
    { key: 'srf', unit: 't', series: trendSeries(196, 10, 190, true) },
    { key: 'residueRate', unit: '%', series: trendSeries(6, 0.6, 8) },
    { key: 'co2', unit: 'tCO₂e', series: trendSeries(320, 16, 300, true) },
  ];
}

const BASE_QUALITY: QualityItem[] = [
  { id: 'Q-1', product: 'SRF (고형연료)', output: '1,020 t', purity: 96, moisture: 12.4, chlorine: 0.42, foreign: 1.8, calorie: 4820, grade: '2급', qc: 'pass', spec: true, chlorineLimit: 0.5, lot: 'SRF-0712-03' },
  { id: 'Q-2', product: '철 스크랩', output: '398 t', purity: 98, moisture: 2.1, chlorine: 0, foreign: 0.9, calorie: 0, grade: 'A', qc: 'pass', spec: true, chlorineLimit: 0, lot: 'MET-0712-01' },
  { id: 'Q-3', product: '비철 (알루미늄)', output: '123 t', purity: 94, moisture: 1.4, chlorine: 0, foreign: 2.4, calorie: 0, grade: 'B', qc: 'pass', spec: true, chlorineLimit: 0, lot: 'MET-0712-02' },
  { id: 'Q-4', product: '재활용 PET', output: '162 t', purity: 91, moisture: 4.2, chlorine: 0.1, foreign: 3.1, calorie: 0, grade: 'B', qc: 'near', spec: true, chlorineLimit: 0.3, lot: 'PET-0712-01' },
  { id: 'Q-5', product: '재활용 PE', output: '102 t', purity: 89, moisture: 5.1, chlorine: 0.2, foreign: 3.8, calorie: 0, grade: 'B', qc: 'near', spec: true, chlorineLimit: 0.3, lot: 'PE-0712-01' },
  { id: 'Q-6', product: 'SRF (검사 대기)', output: '62 t', purity: 0, moisture: 0, chlorine: 0, foreign: 0, calorie: 0, grade: '—', qc: 'waiting', spec: false, chlorineLimit: 0.5, lot: 'SRF-0712-04' },
];

// SRF LOT — 규격 적합 합계 1,521t / 검사 대기 62t → 총 1,583t (KPI SRF 파생 원본)
const BASE_SRF: SrfLot[] = [
  { id: 'SRF-0712-01', time: '06:20', amount: 512, grade: '1급', calorie: 5120, moisture: 10.8, chlorine: 0.31, foreign: 1.2, qc: 'pass', ship: 'shipped', materialLots: ['MAT-2251', 'MAT-2252'] },
  { id: 'SRF-0712-02', time: '07:40', amount: 498, grade: '2급', calorie: 4880, moisture: 12.1, chlorine: 0.44, foreign: 1.6, qc: 'pass', ship: 'ready', materialLots: ['MAT-2255'] },
  { id: 'SRF-0712-03', time: '08:50', amount: 511, grade: '2급', calorie: 4820, moisture: 12.4, chlorine: 0.42, foreign: 1.8, qc: 'pass', ship: 'ready', materialLots: ['MAT-2258', 'MAT-2261'] },
  { id: 'SRF-0712-04', time: '09:30', amount: 62, grade: '—', calorie: 0, moisture: 0, chlorine: 0, foreign: 0, qc: 'waiting', ship: 'inspect', materialLots: ['MAT-2263'] },
];

const BASE_DEVICES: Device[] = [
  { id: 'D-1', name: '투입 컨베이어 C-01', kind: 'conveyor', line: '전처리 라인', state: 'ok', throughput: '128 t/h', load: 72, sensor: 'ok', comm: 'ok', lastRecv: '방금', maint: '정상 · 차기 2026-08-10' },
  { id: 'D-2', name: '1차 파쇄기 SH-01', kind: 'shredder', line: '전처리 라인', state: 'ok', throughput: '128 t/h', load: 78, sensor: 'ok', comm: 'ok', lastRecv: '방금', maint: '정상 · 날 교체 2026-07-25' },
  { id: 'D-3', name: '자력 선별기 MG-01', kind: 'magnet', line: '선별 1라인', state: 'ok', throughput: '82 t/h', load: 64, sensor: 'ok', comm: 'ok', lastRecv: '방금', maint: '정상' },
  { id: 'D-4', name: '와전류 선별기 EC-01', kind: 'eddy', line: '선별 1라인', state: 'ok', throughput: '80 t/h', load: 66, sensor: 'ok', comm: 'ok', lastRecv: '방금', maint: '정상' },
  { id: 'D-5', name: 'NIR 센서 NR-02', kind: 'nir', line: '선별 2라인', state: 'ok', throughput: '65 t/h', load: 58, sensor: 'ok', comm: 'ok', lastRecv: '방금', maint: '교정 2026-06-20' },
  { id: 'D-6', name: 'Vision 카메라 CAM-L3', kind: 'camera', line: '선별 3라인', state: 'ok', throughput: '—', load: 40, sensor: 'ok', comm: 'ok', lastRecv: '방금', maint: '정상' },
  { id: 'D-7', name: '로봇 선별기 RB-02', kind: 'robot', line: '선별 3라인', state: 'maint', throughput: '48 t/h', load: 55, sensor: 'ok', comm: 'ok', lastRecv: '방금', alarm: '그리퍼 마모 점검 중', maint: '점검 중 · 예정 완료 10:30' },
  { id: 'D-8', name: '계량기 WS-05', kind: 'scale', line: '전체 공정', state: 'throughputLow', throughput: '—', load: 0, sensor: 'fault', comm: 'delay', lastRecv: '48초 전', alarm: '계량 데이터 일부 누락 — MRV 완전성 저하', maint: '점검 요청' },
  { id: 'D-9', name: 'SRF 성형 프레스 PR-01', kind: 'press', line: 'SRF 라인', state: 'ok', throughput: '58 t/h', load: 70, sensor: 'ok', comm: 'ok', lastRecv: '방금', maint: '정상' },
  { id: 'D-10', name: '배출 게이트 GT-01', kind: 'gate', line: '잔재물 배출', state: 'ok', throughput: '—', load: 30, sensor: 'ok', comm: 'ok', lastRecv: '방금', maint: '정상' },
];

const BASE_ROBOTS: Robot[] = [
  { id: 'R-1', name: '로봇 선별기 RB-01', line: '선별 3라인', state: 'ok', picksPerMin: 72, successRate: 93.4, missCount: 12, gripper: 'ok', visionLink: 'ok', zone: '3라인 A구역', lastCheck: '2026-07-08' },
  { id: 'R-2', name: '로봇 선별기 RB-02', line: '선별 3라인', state: 'maint', picksPerMin: 48, successRate: 88.1, missCount: 31, gripper: 'worn', visionLink: 'ok', zone: '3라인 B구역', lastError: '그리퍼 흡착력 저하', lastCheck: '2026-07-02' },
];

const BASE_LOTS: Lot[] = [
  { id: 'MAT-2261', type: 'material', supplier: '성거자원(주)', inboundDate: '2026-07-12', material: 'mixed', weight: 42, moisture: 14.2, composition: 'PET 41 · PE 38 · PVC 2.1 · 기타', hazard: false, feedLine: '선별 2라인', feedTime: '08:40' },
  { id: 'MAT-2263', type: 'material', supplier: '천안리사이클', inboundDate: '2026-07-12', material: 'battery', weight: 38, moisture: 11.8, composition: '연질수지 · 배터리 혼입 의심', hazard: true, feedLine: '선별 3라인', feedTime: '09:10' },
  { id: 'MAT-2258', type: 'material', supplier: '성거자원(주)', inboundDate: '2026-07-11', material: 'plastic', weight: 55, moisture: 9.4, composition: 'PET 55 · PE 33 · 기타', hazard: false, feedLine: '선별 1라인', feedTime: '07:20' },
  { id: 'SRF-0712-03', type: 'product', product: 'SRF 2급', output: 511, line: 'SRF 라인', qc: 'pass', relatedLots: ['MAT-2258', 'MAT-2261'], ship: 'ready' },
  { id: 'MET-0712-01', type: 'product', product: '철 스크랩 A', output: 398, line: '선별 1라인', qc: 'pass', relatedLots: ['MAT-2258'], ship: 'ready' },
];

const BASE_AIPERF: AiPerf[] = [
  { channel: 'vision', label: 'AI Vision 선별', detection: 95.4, precision: 93.8, recall: 91.2, falsePos: 4.1, falseNeg: 3.6, reReview: 5.2, robotSuccess: 91.0, model: 'vision-sort v4.2', lastRun: '방금' },
  { channel: 'nir', label: 'NIR 재질 분석', detection: 96.8, precision: 94.5, recall: 93.1, falsePos: 3.2, falseNeg: 2.8, reReview: 4.0, model: 'nir-cls v2.7', lastRun: '1초 전' },
];

const BASE_CARBON: Carbon = {
  total: 2610, period: '2026-07 (월 누적)', baseline: '전량 매립·소각 대비',
  byMetal: 980, bySrf: 1120, byLandfill: 610, transport: -100, completeness: 88, verify: 'review', formula: 'MRV v1.3', targetPct: 103,
};

/* ── 이벤트 생성기 ───────────────────────────────────────────────────────── */

interface EvSeed {
  id: string; time: string; line: string; stage: Stage; kind: EventKind;
  severity: Severity; status: EventStatus; aiConf?: number; value?: string; limit?: string;
  material?: DetKind; assignee?: string; elapsedMin?: number;
  visionId?: string; nirId?: string; deviceId?: string; robotId?: string; lotId?: string;
  causes?: CauseCandidate[]; recommend?: string;
}

const CAUSE_POOL: Record<EventKind, CauseCandidate[]> = {
  pvcOver: [
    { rank: 1, label: '원료 PVC 함량 상승', source: 'NIR NR-02', deviation: '정상 대비 +18%', evidence: 'Vision PVC 조각 감지' },
    { rank: 2, label: 'NIR 분류 임계값 근접', source: 'NIR 분류기', deviation: '신뢰도 -4%p' },
  ],
  battery: [
    { rank: 1, label: '배터리 혼입 원료 유입', source: 'CAM-L3-ROB', deviation: '고온·형상 이상', evidence: 'Vision 배터리 형상 감지' },
    { rank: 2, label: '공급처 원료 성상 변화', source: 'LOT MAT-2263', deviation: '위험물 감지 플래그' },
  ],
  metalLow: [
    { rank: 1, label: '자력 벨트 부착 저하', source: '자력 선별기 MG-01', deviation: '회수율 -6%p' },
    { rank: 2, label: '원료 금속 함량 변화', source: '계량 WS-05', deviation: '금속 비율 -3%' },
  ],
  foreignUp: [
    { rank: 1, label: '전처리 파쇄 입도 편차', source: '파쇄기 SH-01', deviation: '이물 +22%', evidence: 'Vision 이물 다수' },
    { rank: 2, label: '원료 오염도 상승', source: 'CAM-L3-VIS', deviation: '오염 물질 감지' },
  ],
  robotMiss: [
    { rank: 1, label: '로봇 그리퍼 흡착력 저하', source: '로봇 RB-02', deviation: '성공률 -5%p' },
    { rank: 2, label: 'Vision 좌표 지연', source: 'CAM-L3-ROB', deviation: '영상 지연 +40ms' },
  ],
  nirLow: [
    { rank: 1, label: 'NIR 센서 표면 오염', source: 'NIR NR-02', deviation: '스펙트럼 잡음 증가' },
    { rank: 2, label: '교정 유효기간 근접', source: 'NIR 교정', deviation: '신뢰도 -6%p' },
  ],
  jam: [
    { rank: 1, label: '컨베이어 과적', source: '컨베이어 C-01', deviation: '부하율 +18%' },
    { rank: 2, label: '대형 이물 적체', source: 'CAM-SHR-01', deviation: '대형 이물 감지' },
  ],
  throughputDrop: [
    { rank: 1, label: '전처리 라인 속도 저하', source: '파쇄기 SH-01', deviation: '처리량 -24%' },
    { rank: 2, label: '상류 원료 공급 부족', source: '계량 WS-05', deviation: '투입량 급감' },
  ],
  residueUp: [
    { rank: 1, label: '선별 성능 저하로 잔재물 증가', source: '선별 3라인', deviation: '잔재물률 +2.4%p' },
    { rank: 2, label: '원료 품질 저하', source: 'LOT MAT-2263', deviation: '재활용 가능률 하락' },
  ],
  srfSpec: [
    { rank: 1, label: 'SRF 염소 함량 상승', source: 'SRF 품질 검사', deviation: '염소 +0.12%p' },
    { rank: 2, label: 'PVC 잔류로 염소 상승', source: 'NIR NR-02', deviation: 'PVC 잔류 +1.2%' },
  ],
  camDirty: [
    { rank: 1, label: '카메라 렌즈 분진 오염', source: 'CAM-L3-VIS', deviation: '검출률 -8%p' },
    { rank: 2, label: '조명 조건 변화', source: 'Vision 조명', deviation: '밝기 편차' },
  ],
  sensorLost: [
    { rank: 1, label: '계량기 통신 단절', source: '계량 WS-05', deviation: '48초 미수신' },
    { rank: 2, label: '네트워크 지연', source: '통합 게이트웨이', deviation: '패킷 손실' },
  ],
};

const RECOMMEND: Record<EventKind, string> = {
  pvcOver: 'NIR 재선별 강화 및 해당 원료 LOT 확인 — SRF 염소 상승 예방을 위해 재선별 요청 검토',
  battery: '즉시 투입 일시 중지 요청 후 현장 확인 — 배터리 발화 위험, 안전 확인 필수',
  metalLow: '자력·와전류 선별기 벨트 상태 점검 및 원료 금속 함량 확인',
  foreignUp: '전처리 파쇄 입도·이물 제거 상태 점검, Vision 이물 감지 재확인',
  robotMiss: '로봇 그리퍼 점검 및 Vision-로봇 좌표 동기화 확인',
  nirLow: 'NIR 센서 청소·교정 상태 점검, 분류 신뢰도 저하 원인 확인',
  jam: '컨베이어 적체 해소 및 투입 처리량 조정 요청',
  throughputDrop: '전처리 라인 속도·상류 공급 상태 점검',
  residueUp: '선별 성능 점검 및 재선별 라인 가동 검토',
  srfSpec: 'SRF 생산 LOT 출하 보류 후 재검, 원료 PVC·염소 함량 재선별',
  camDirty: 'Vision 카메라 렌즈 청소 및 조명 조건 점검',
  sensorLost: '계량기·통신 상태 점검, MRV 데이터 완전성 영향 확인',
};

function mkEvent(s: EvSeed): RcEvent {
  const open = OPEN_STATUS.includes(s.status);
  const last = s.status === 'falsePositive' ? '오탐 등록'
    : s.status === 'closed' ? '종료'
    : s.status === 'normalized' ? '정상화 확인' : '조치 완료';
  const kindLabel = EVENT_KIND[s.kind].label;
  const history = open
    ? H([[s.time, `최초 감지 (${kindLabel})`], [s.time, '관제 확인', '순환관제']])
    : H([[s.time, `최초 감지 (${kindLabel})`], [s.time, '관제 확인', '순환관제'], [s.time, last, s.assignee ?? '순환관제']]);
  return {
    id: s.id, time: s.time, line: s.line, stage: s.stage, kind: s.kind, material: s.material,
    severity: s.severity, aiConf: s.aiConf ?? 90, value: s.value ?? '—', limit: s.limit ?? '—',
    status: s.status, assignee: s.assignee, elapsedMin: open ? (s.elapsedMin ?? 5) : 0,
    trend: sp(88, [-4, -2, 0, 1, 3, 4, 5, 6]),
    visionId: s.visionId, nirId: s.nirId, deviceId: s.deviceId, robotId: s.robotId, lotId: s.lotId,
    causes: s.causes ?? CAUSE_POOL[s.kind].map((c) => ({ ...c })),
    recommend: s.recommend ?? RECOMMEND[s.kind],
    history,
  };
}

/** 정상 시나리오 기본 이벤트 (미처리 7 = 긴급 2 + 확인필요 5, 처리 완료 4) */
function baseEvents(): RcEvent[] {
  return [
    // 미처리 — 긴급 2
    mkEvent({ id: 'RC-5101', time: '09:38', line: '선별 3라인', stage: 'robot', kind: 'battery', severity: 'urgent', status: 'new', aiConf: 88, value: '배터리 형상 1건', limit: '0건', material: 'battery', elapsedMin: 3, visionId: 'V-4', robotId: 'R-2', lotId: 'MAT-2263' }),
    mkEvent({ id: 'RC-5102', time: '09:34', line: '선별 2라인', stage: 'nir', kind: 'pvcOver', severity: 'urgent', status: 'confirmed', aiConf: 91, value: 'PVC 2.1%', limit: '2.0% 이하', material: 'pvc', assignee: '김선별', elapsedMin: 7, visionId: 'V-3', nirId: 'N-1', lotId: 'MAT-2261' }),
    // 미처리 — 확인 필요 5
    mkEvent({ id: 'RC-5103', time: '09:28', line: '선별 3라인', stage: 'robot', kind: 'robotMiss', severity: 'warn', status: 'assigned', aiConf: 86, value: '미선별 31건', limit: '20건 이하', assignee: '박정비', elapsedMin: 12, robotId: 'R-2', deviceId: 'D-7' }),
    mkEvent({ id: 'RC-5104', time: '09:20', line: '선별 1라인', stage: 'magnetic', kind: 'metalLow', severity: 'warn', status: 'new', aiConf: 84, value: '회수율 90.1%', limit: '목표 92%', elapsedMin: 18, deviceId: 'D-3' }),
    mkEvent({ id: 'RC-5105', time: '09:12', line: '전체 공정', stage: 'mrv', kind: 'sensorLost', severity: 'warn', status: 'confirmed', aiConf: 95, value: '계량 미수신 48초', limit: '수신 지연 30초', elapsedMin: 22, deviceId: 'D-8' }),
    mkEvent({ id: 'RC-5106', time: '09:05', line: '선별 3라인', stage: 'vision', kind: 'foreignUp', severity: 'watch', status: 'new', aiConf: 82, value: '이물 +22%', limit: '기준 +10%', material: 'contaminant', elapsedMin: 30, visionId: 'V-5' }),
    mkEvent({ id: 'RC-5107', time: '08:55', line: 'SRF 라인', stage: 'srf', kind: 'srfSpec', severity: 'watch', status: 'assigned', aiConf: 90, value: '염소 0.42%', limit: '0.5% 이하', assignee: '정품질', elapsedMin: 40, lotId: 'SRF-0712-03' }),
    // 처리 완료 4
    mkEvent({ id: 'RC-5088', time: '08:10', line: '선별 2라인', stage: 'nir', kind: 'nirLow', severity: 'warn', status: 'resolved', assignee: '김선별' }),
    mkEvent({ id: 'RC-5081', time: '07:30', line: '전처리 라인', stage: 'shred', kind: 'jam', severity: 'watch', status: 'normalized', assignee: '박정비' }),
    mkEvent({ id: 'RC-5074', time: '06:50', line: '선별 3라인', stage: 'vision', kind: 'camDirty', severity: 'watch', status: 'closed', assignee: '박정비' }),
    mkEvent({ id: 'RC-5066', time: '06:05', line: '선별 1라인', stage: 'eddy', kind: 'metalLow', severity: 'info', status: 'falsePositive' }),
  ];
}

/* ── 시나리오 ────────────────────────────────────────────────────────────── */

export type Scenario =
  | 'normal' | 'clear' | 'pvcNear' | 'pvcExceed' | 'battery' | 'metalLow'
  | 'foreignSurge' | 'robotFail' | 'nirLowConf' | 'cameraDirty' | 'cameraOffline'
  | 'nirOffline' | 'jam' | 'throughputDrop' | 'srfChlorine' | 'srfWaiting'
  | 'massMismatch' | 'scaleLost' | 'mrvLackData' | 'visionFault' | 'apiDelay'
  | 'lineStopped' | 'bulk' | 'empty' | 'apiOffline';

export const SCENARIOS: { id: Scenario; label: string }[] = [
  { id: 'normal', label: '정상 운영' },
  { id: 'clear', label: '긴급 이벤트 없음' },
  { id: 'pvcNear', label: 'PVC 기준 근접' },
  { id: 'pvcExceed', label: 'PVC 기준 초과' },
  { id: 'battery', label: '배터리 감지' },
  { id: 'metalLow', label: '금속 회수율 저하' },
  { id: 'foreignSurge', label: 'Vision 이물 급증' },
  { id: 'robotFail', label: '로봇 선별 실패 증가' },
  { id: 'nirLowConf', label: 'NIR 신뢰도 저하' },
  { id: 'cameraDirty', label: '카메라 오염' },
  { id: 'cameraOffline', label: '카메라 오프라인' },
  { id: 'nirOffline', label: 'NIR 센서 오프라인' },
  { id: 'jam', label: '컨베이어 적체' },
  { id: 'throughputDrop', label: '처리량 급감' },
  { id: 'srfChlorine', label: 'SRF 염소 기준 초과' },
  { id: 'srfWaiting', label: 'SRF 품질 검사 대기' },
  { id: 'massMismatch', label: '질량수지 불일치' },
  { id: 'scaleLost', label: '계량 데이터 누락' },
  { id: 'mrvLackData', label: '탄소 MRV 데이터 부족' },
  { id: 'visionFault', label: 'Vision AI 장애' },
  { id: 'apiDelay', label: '백엔드 API 지연' },
  { id: 'lineStopped', label: '일부 라인 정지' },
  { id: 'bulk', label: '대량 이벤트' },
  { id: 'empty', label: '빈 데이터' },
  { id: 'apiOffline', label: '전체 백엔드 장애' },
];

/* ── 파생 지표 (KPI·집계) ──────────────────────────────────────────────────
 * recovery(회수 실적)·srfLots·events 배열을 단일 진실원본으로 KPI를 파생한다.
 *   · 선별 이상 = events: OPEN 이벤트 수 / 긴급 = OPEN & urgent / 확인필요 = 나머지 OPEN
 *   · SRF 생산량 = srfLots 합계 / 규격적합 = qc==='pass' 합 / 검사대기 = qc==='waiting' 합
 *   · 금속 회수량 = recovery.ferrousT + nonferrousT
 *   · 투입량/회수율/CO₂ = recovery/carbon 헤드라인 (추세·흐름·MRV로 연결) */
function deriveKpi(d: RcData): RcKpi {
  const open = d.events.filter((e) => OPEN_STATUS.includes(e.status));
  const urgent = open.filter((e) => e.severity === 'urgent').length;
  const specT = d.srfLots.filter((l) => l.qc === 'pass').reduce((a, l) => a + l.amount, 0);
  const waitT = d.srfLots.filter((l) => l.qc === 'waiting' || l.qc === 'recheck').reduce((a, l) => a + l.amount, 0);
  const srfTotal = d.srfLots.reduce((a, l) => a + l.amount, 0);
  const r = d.recovery;
  return {
    input: { value: r.inputT, targetPct: r.inputTargetPct, vsYesterday: r.inputVsYesterday },
    recovery: { value: r.recoveryPct, target: r.recoveryTarget, deltaP: Math.round((r.recoveryPct - r.recoveryTarget) * 10) / 10 },
    metal: { value: r.ferrousT + r.nonferrousT, ferrous: r.ferrousT, nonferrous: r.nonferrousT },
    srf: { value: srfTotal, spec: specT, waiting: waitT },
    fault: { total: open.length, urgent, check: open.length - urgent },
    co2: { value: d.carbon.total, targetPct: d.carbon.targetPct },
  };
}

/** 파생 지표를 일괄 재계산한다. base()와 각 시나리오 변경 끝에서 호출한다. */
function finalize(d: RcData): RcData {
  d.kpi = deriveKpi(d);
  // 라인 가동 수 = 정상 가동/근접 등 데이터 있는 라인 중 정지·오프라인이 아닌 라인
  const physical = d.lines.filter((l) => l.deviceState !== 'na');
  const running = physical.filter((l) => l.opState !== 'paused' && l.opState !== 'maint').length;
  d.freshness = { ...d.freshness, linesOk: running, linesTotal: physical.length };
  return d;
}

function base(): RcData {
  const d: RcData = {
    ok: true,
    freshness: { lastRecv: '09:42:18', backend: 'ok', visionAi: 'ok', nir: 'ok', linesOk: 0, linesTotal: 0, scale: 'delay' },
    kpi: {
      input: { value: 0, targetPct: 0, vsYesterday: 0 },
      recovery: { value: 0, target: 0, deltaP: 0 },
      metal: { value: 0, ferrous: 0, nonferrous: 0 },
      srf: { value: 0, spec: 0, waiting: 0 },
      fault: { total: 0, urgent: 0, check: 0 },
      co2: { value: 0, targetPct: 0 },
    },
    lines: BASE_LINES.map((l) => ({ ...l })),
    events: baseEvents(),
    visionFeeds: BASE_FEEDS.map((f) => ({ ...f, boxes: [...f.boxes] })),
    nir: BASE_NIR.map((n) => ({ ...n })),
    flow: BASE_FLOW.map((f) => ({ ...f })),
    mass: { ...BASE_MASS },
    trends: baseTrends(),
    quality: BASE_QUALITY.map((q) => ({ ...q })),
    srfLots: BASE_SRF.map((l) => ({ ...l, materialLots: [...l.materialLots] })),
    devices: BASE_DEVICES.map((x) => ({ ...x })),
    robots: BASE_ROBOTS.map((x) => ({ ...x })),
    lots: BASE_LOTS.map((x) => ({ ...x })),
    aiPerf: BASE_AIPERF.map((x) => ({ ...x })),
    carbon: { ...BASE_CARBON },
    recovery: { inputT: 1920, inputTargetPct: 96, inputVsYesterday: 3.8, recoveryPct: 82.4, recoveryTarget: 78, ferrousT: 398, nonferrousT: 123 },
    visionDown: false,
    nirDown: false,
    scaleDown: false,
  };
  return finalize(d);
}

export function apiOfflineData(): RcData {
  const d = base();
  d.ok = false;
  d.errorKind = 'apiOffline';
  return d;
}

function patchLine(d: RcData, id: string, patch: Partial<SortLine>): void {
  d.lines = d.lines.map((l) => (l.id === id ? { ...l, ...patch } : l));
}

export function buildRcData(scenario: Scenario): RcData {
  if (scenario === 'apiOffline') return apiOfflineData();
  const d = base();

  switch (scenario) {
    case 'clear':
      // 긴급 이벤트 제거 (미처리 유지되 긴급만 해소)
      d.events = d.events.filter((e) => !(OPEN_STATUS.includes(e.status) && e.severity === 'urgent'));
      patchLine(d, 'L-2', { value: '1.6', opState: 'run', opCause: undefined });
      d.visionFeeds = d.visionFeeds.map((f) => (f.id === 'V-3' ? { ...f, severity: undefined, detail: undefined, boxes: [] } : f));
      break;

    case 'pvcNear':
      patchLine(d, 'L-2', { value: '1.9', opState: 'nearLimit', opCause: 'PVC 함량 기준(2.0%) 근접 — 재선별 강화' });
      d.nir = d.nir.map((n) => (n.id === 'N-1' ? { ...n, pvc: 1.9 } : n));
      break;

    case 'pvcExceed': {
      patchLine(d, 'L-2', { value: '2.6', opState: 'overLimit', opCause: 'PVC 함량 2.6% — 기준 초과, 재선별 요청 필요' });
      d.nir = d.nir.map((n) => (n.id === 'N-1' ? { ...n, pvc: 2.6, status: 'ok' } : n));
      d.events = [
        mkEvent({ id: 'RC-5210', time: '09:40', line: '선별 2라인', stage: 'nir', kind: 'pvcOver', severity: 'urgent', status: 'new', aiConf: 93, value: 'PVC 2.6%', limit: '2.0% 이하', material: 'pvc', elapsedMin: 2, visionId: 'V-3', nirId: 'N-1', lotId: 'MAT-2261' }),
        ...d.events,
      ];
      d.visionFeeds = d.visionFeeds.map((f) => (f.id === 'V-3' ? { ...f, severity: 'urgent', detail: 'PVC 다량 혼입 감지', confidence: 93, detectCount: 6, boxes: [{ label: 'PVC', kind: 'pvc', x: 30, y: 26, w: 40, h: 40, trackId: 'T-2290' }], roi: { label: 'NIR 선별 벨트', x: 22, y: 18, w: 56, h: 60 } } : f));
      break;
    }

    case 'battery': {
      d.events = [
        mkEvent({ id: 'RC-5220', time: '09:41', line: '선별 3라인', stage: 'robot', kind: 'battery', severity: 'urgent', status: 'new', aiConf: 90, value: '배터리 형상 2건', limit: '0건', material: 'battery', elapsedMin: 1, visionId: 'V-4', robotId: 'R-2', lotId: 'MAT-2263' }),
        ...d.events,
      ];
      d.visionFeeds = d.visionFeeds.map((f) => (f.id === 'V-4' ? { ...f, severity: 'urgent', detail: '배터리 의심 물체 감지', confidence: 90, detectCount: 2, robotResult: '즉시 배출', boxes: [{ label: '배터리', kind: 'battery', x: 34, y: 30, w: 24, h: 26, trackId: 'T-3200' }], roi: { label: '로봇 선별 구역', x: 26, y: 22, w: 48, h: 52 } } : f));
      d.lots = d.lots.map((l) => (l.id === 'MAT-2263' ? { ...l, hazard: true } : l));
      break;
    }

    case 'metalLow':
      patchLine(d, 'L-1', { value: '88.4', opState: 'recoveryLow', opCause: '금속 회수율 88.4% — 목표(92%) 미달, 자력 벨트 점검 권고' });
      d.events = [
        mkEvent({ id: 'RC-5230', time: '09:39', line: '선별 1라인', stage: 'magnetic', kind: 'metalLow', severity: 'warn', status: 'new', aiConf: 87, value: '회수율 88.4%', limit: '목표 92%', elapsedMin: 3, deviceId: 'D-3' }),
        ...d.events,
      ];
      d.recovery = { ...d.recovery, ferrousT: 372, recoveryPct: 80.1 };
      break;

    case 'foreignSurge': {
      d.events = [
        mkEvent({ id: 'RC-5240', time: '09:40', line: '선별 3라인', stage: 'vision', kind: 'foreignUp', severity: 'urgent', status: 'new', aiConf: 89, value: '이물 +38%', limit: '기준 +10%', material: 'contaminant', elapsedMin: 2, visionId: 'V-5' }),
        ...d.events,
      ];
      d.visionFeeds = d.visionFeeds.map((f) => (f.id === 'V-5' ? { ...f, severity: 'urgent', detail: '이물 급증 감지', confidence: 89, detectCount: 9, boxes: [{ label: '대형 이물', kind: 'bulky', x: 20, y: 26, w: 30, h: 34 }, { label: '오염 물질', kind: 'contaminant', x: 58, y: 40, w: 22, h: 24 }] } : f));
      break;
    }

    case 'robotFail':
      patchLine(d, 'L-3', { value: 'Recall 84', opState: 'sortLow', opCause: '로봇 선별 성공률 급락 — 미선별 급증' });
      d.robots = d.robots.map((r) => (r.id === 'R-2' ? { ...r, state: 'sensorFault', successRate: 79.2, missCount: 58, gripper: 'fault', lastError: '그리퍼 구동 오류' } : r));
      d.events = [
        mkEvent({ id: 'RC-5250', time: '09:38', line: '선별 3라인', stage: 'robot', kind: 'robotMiss', severity: 'warn', status: 'new', aiConf: 85, value: '미선별 58건', limit: '20건 이하', elapsedMin: 4, robotId: 'R-2', deviceId: 'D-7' }),
        ...d.events,
      ];
      break;

    case 'nirLowConf':
      d.nir = d.nir.map((n) => (n.id === 'N-1' ? { ...n, confidence: 74, spectrum: 'noisy', status: 'lowConf' } : n));
      patchLine(d, 'L-2', { aiConf: '74%', opState: 'sortLow', opCause: 'NIR 분류 신뢰도 74% — 재질 분류 정확도 저하' });
      d.events = [
        mkEvent({ id: 'RC-5260', time: '09:36', line: '선별 2라인', stage: 'nir', kind: 'nirLow', severity: 'warn', status: 'new', aiConf: 74, value: '신뢰도 74%', limit: '90% 이상', elapsedMin: 6, nirId: 'N-1', deviceId: 'D-5' }),
        ...d.events,
      ];
      break;

    case 'cameraDirty':
      d.visionFeeds = d.visionFeeds.map((f) => (f.id === 'V-5' ? { ...f, severity: 'warn', detail: '카메라 렌즈 오염 의심', confidence: 68 } : f));
      d.aiPerf = d.aiPerf.map((p) => (p.channel === 'vision' ? { ...p, detection: 86.2, degradeCause: '카메라 렌즈 오염' } : p));
      d.events = [
        mkEvent({ id: 'RC-5270', time: '09:33', line: '선별 3라인', stage: 'vision', kind: 'camDirty', severity: 'watch', status: 'new', aiConf: 68, value: '검출률 86%', limit: '93% 이상', elapsedMin: 9, visionId: 'V-5', deviceId: 'D-6' }),
        ...d.events,
      ];
      break;

    case 'cameraOffline':
      d.visionFeeds = d.visionFeeds.map((f) => (['V-5', 'V-4'].includes(f.id) ? { ...f, status: 'offline', lastFrame: '3분 전', latencyMs: 0, boxes: [], severity: undefined, detail: undefined } : f));
      patchLine(d, 'L-3', { deviceState: 'offline', deviceNote: '카메라 오프라인', opState: 'cameraOffline', opCause: '3라인 Vision 카메라 오프라인 — 영상 감시 제한' });
      break;

    case 'nirOffline':
      d.nirDown = true;
      d.freshness = { ...d.freshness, nir: 'down' };
      d.nir = d.nir.map((n) => (n.id === 'N-1' ? { ...n, status: 'down', lastRecv: '5분 전' } : n));
      patchLine(d, 'L-2', { dataState: 'down', opState: 'nirDown', opCause: 'NIR 분석 중단 — 재질 분류 비활성, Vision 선별은 유지' });
      break;

    case 'jam':
      patchLine(d, 'L-8', { value: '86', opState: 'throughputLow', opCause: '컨베이어 적체 — 처리량 128→86 t/h 저하' });
      d.devices = d.devices.map((x) => (x.id === 'D-1' ? { ...x, state: 'overload', load: 94, alarm: '컨베이어 과적 · 적체 발생' } : x));
      d.events = [
        mkEvent({ id: 'RC-5280', time: '09:37', line: '전처리 라인', stage: 'shred', kind: 'jam', severity: 'warn', status: 'new', aiConf: 88, value: '부하율 94%', limit: '85% 이하', elapsedMin: 5, deviceId: 'D-1', visionId: 'V-8' }),
        ...d.events,
      ];
      break;

    case 'throughputDrop':
      patchLine(d, 'L-8', { value: '72', opState: 'throughputLow', opCause: '처리량 급감 128→72 t/h — 상류 공급 점검 필요' });
      d.recovery = { ...d.recovery, inputT: 1610, inputTargetPct: 81, inputVsYesterday: -12.4 };
      d.events = [
        mkEvent({ id: 'RC-5290', time: '09:35', line: '전처리 라인', stage: 'shred', kind: 'throughputDrop', severity: 'warn', status: 'new', aiConf: 90, value: '72 t/h', limit: '120 t/h', elapsedMin: 7, deviceId: 'D-2' }),
        ...d.events,
      ];
      break;

    case 'srfChlorine': {
      d.quality = d.quality.map((q) => (q.id === 'Q-1' ? { ...q, chlorine: 0.62, qc: 'fail', spec: false, grade: '부적합' } : q));
      d.srfLots = d.srfLots.map((l) => (l.id === 'SRF-0712-03' ? { ...l, chlorine: 0.62, qc: 'fail', ship: 'hold' } : l));
      d.events = [
        mkEvent({ id: 'RC-5300', time: '09:34', line: 'SRF 라인', stage: 'srf', kind: 'srfSpec', severity: 'urgent', status: 'new', aiConf: 92, value: '염소 0.62%', limit: '0.5% 이하', elapsedMin: 8, lotId: 'SRF-0712-03' }),
        ...d.events,
      ];
      break;
    }

    case 'srfWaiting':
      // 검사 대기 LOT 추가 → SRF KPI 검사대기 증가 (규격적합 합은 그대로)
      d.srfLots = [
        ...d.srfLots,
        { id: 'SRF-0712-05', time: '09:38', amount: 88, grade: '—', calorie: 0, moisture: 0, chlorine: 0, foreign: 0, qc: 'waiting', ship: 'inspect', materialLots: ['MAT-2261'] },
      ];
      d.quality = [
        ...d.quality,
        { id: 'Q-7', product: 'SRF (검사 대기)', output: '88 t', purity: 0, moisture: 0, chlorine: 0, foreign: 0, calorie: 0, grade: '—', qc: 'waiting', spec: false, chlorineLimit: 0.5, lot: 'SRF-0712-05' },
      ];
      break;

    case 'massMismatch':
      d.mass = { ...d.mass, diffPct: 4.2, note: '질량수지 차이 4.2% (3% 초과) — 계량 데이터·재고 이동 점검 필요, 회수율·탄소 저감 신뢰도 낮음' };
      d.carbon = { ...d.carbon, verify: 'needFix', completeness: 72 };
      break;

    case 'scaleLost':
      d.scaleDown = true;
      d.freshness = { ...d.freshness, scale: 'down' };
      d.devices = d.devices.map((x) => (x.id === 'D-8' ? { ...x, state: 'offline', comm: 'down', sensor: 'fault', lastRecv: '4분 전', alarm: '계량기 수신 중단 — 회수율·질량수지 신뢰도 경고' } : x));
      d.mass = { ...d.mass, completeness: 61, note: '계량 데이터 수신 중단 — 질량수지·회수율 신뢰도 낮음' };
      break;

    case 'mrvLackData':
      d.carbon = { ...d.carbon, verify: 'lackData', completeness: 58 };
      patchLine(d, 'L-4', { value: '58', opState: 'dataDelay', opCause: 'MRV 데이터 완전성 58% — 탄소 저감 산정 신뢰도 낮음' });
      break;

    case 'visionFault':
      d.visionDown = true;
      d.freshness = { ...d.freshness, visionAi: 'down' };
      break;

    case 'apiDelay':
      d.freshness = { ...d.freshness, backend: 'delay', lastRecv: '09:40:51 (지연)' };
      d.lines = d.lines.map((l) => ({ ...l, dataState: l.dataState === 'ok' ? 'delay' : l.dataState }));
      break;

    case 'lineStopped':
      patchLine(d, 'L-3', { deviceState: 'paused', opState: 'paused', opCause: '3라인 일시 정지 — 로봇 점검' });
      patchLine(d, 'L-6', { deviceState: 'paused', opState: 'paused', opCause: '3라인 Vision 정지' });
      d.devices = d.devices.map((x) => (x.line === '선별 3라인' ? { ...x, state: 'paused' } : x));
      break;

    case 'bulk': {
      const kinds: EventKind[] = ['pvcOver', 'battery', 'metalLow', 'foreignUp', 'robotMiss', 'nirLow', 'jam', 'srfSpec'];
      const lines = ['선별 1라인', '선별 2라인', '선별 3라인', 'SRF 라인', '전처리 라인'];
      const stages: Stage[] = ['magnetic', 'nir', 'robot', 'srf', 'shred'];
      const extra: RcEvent[] = Array.from({ length: 12 }, (_, i) =>
        mkEvent({
          id: `RC-55${String(10 + i).padStart(2, '0')}`, time: `09:${String(10 + i).padStart(2, '0')}`,
          line: lines[i % lines.length], stage: stages[i % stages.length], kind: kinds[i % kinds.length],
          severity: i % 4 === 0 ? 'urgent' : i % 2 === 0 ? 'warn' : 'watch',
          status: (['new', 'confirmed', 'assigned', 'fieldCheck', 'resorting'] as EventStatus[])[i % 5],
          aiConf: 80 + (i % 15), value: '기준 초과', limit: '기준', elapsedMin: 2 + i,
        }),
      );
      d.events = [...extra, ...d.events];
      break;
    }

    case 'empty':
      d.lines = []; d.events = []; d.visionFeeds = []; d.nir = []; d.flow = [];
      d.trends = []; d.quality = []; d.srfLots = []; d.devices = []; d.robots = []; d.lots = []; d.aiPerf = [];
      d.freshness = { lastRecv: '—', backend: 'down', visionAi: 'down', nir: 'down', linesOk: 0, linesTotal: 0, scale: 'down' };
      break;

    case 'normal':
    default:
      break;
  }
  return finalize(d);
}
