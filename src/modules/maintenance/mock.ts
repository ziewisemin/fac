/**
 * ============================================================================
 * 파일: src/modules/maintenance/mock.ts
 * 목적: 예지 보전 페이지 Mock 데이터 + 타입 + 시나리오 빌더
 * 설명 (실제 시스템 설계 반영):
 *   - 비침습 감시: DCS·OPC 데이터는 Read-Only 수집, AI는 제어하지 않고 권고만 한다.
 *   - 알람 등급은 CRITICAL(즉시 확인)/WATCH(점검 권고)/INFO(추세 관찰) 표준을 쓴다.
 *   - Health(낮을수록 위험)와 이상 점수(높을수록 위험)는 서로 다른 지표다.
 *   - RUL은 모든 설비에 제공되지 않는다: 일 단위 / 위험 구간 / 데이터 부족 /
 *     신뢰도 부족 / 분석 중 / 산출 불가를 명확히 구분한다.
 *   - 감시 방식(퓨전/시계열/Vision/계통 간접/자산대장)과 퓨전 판정(적용 규칙 포함)을
 *     표시해 모든 설비가 동일 수준으로 예측되는 것처럼 보이지 않게 한다.
 *   - WATCH·CRITICAL에는 설명 가능한 AI(기여 TAG Top-5·원인 후보)를 제공하며,
 *     원인 후보는 확정 원인이 아니라 "우선 점검 후보"로 표현한다.
 *   - 실제 API 연결 시 화면 구조를 바꾸지 않도록 데이터 형태를 고정한다.
 * ============================================================================
 */

/* ── 알람 등급 (시스템 표준) ─────────────────────────────────────────────── */

/** 알람 등급 — CRITICAL/WATCH/INFO + 정상 */
export type Grade = 'critical' | 'watch' | 'info' | 'normal';
export const GRADE: Record<Grade, { label: string; ko: string; tone: string }> = {
  critical: { label: 'CRITICAL', ko: '즉시 확인', tone: 'red' },
  watch: { label: 'WATCH', ko: '점검 권고', tone: 'amber' },
  info: { label: 'INFO', ko: '추세 관찰', tone: 'blue' },
  normal: { label: '정상', ko: '정상', tone: 'green' },
};

/* ── 감시 방식 / 퓨전 ────────────────────────────────────────────────────── */

/** 설비별 감시 수준 (모든 자산이 동일하게 예측되지 않음을 표시) */
export type MonitorMode = 'fusion' | 'timeseries' | 'vision' | 'indirect' | 'assetOnly';
export const MONITOR_MODE: Record<MonitorMode, { label: string; tone: string }> = {
  fusion: { label: '퓨전 감시', tone: 'violet' },
  timeseries: { label: '시계열 AI', tone: 'blue' },
  vision: { label: 'Vision AI', tone: 'green' },
  indirect: { label: '계통 간접 감시', tone: 'neutral' },
  assetOnly: { label: '자산대장 관리', tone: 'neutral' },
};

/** 시계열·Vision 퓨전 상태 */
export type FusionState = 'match' | 'tsOnly' | 'visionOnly' | 'lowSingle' | 'noVision' | 'insufficient';
export const FUSION_STATE: Record<FusionState, { label: string; tone: string }> = {
  match: { label: '양 채널 일치', tone: 'red' },
  tsOnly: { label: '시계열 단독 고신뢰', tone: 'amber' },
  visionOnly: { label: 'Vision 단독 고신뢰', tone: 'amber' },
  lowSingle: { label: '단일 채널 저신뢰', tone: 'blue' },
  noVision: { label: 'Vision 미설치', tone: 'neutral' },
  insufficient: { label: '데이터 부족', tone: 'neutral' },
};

/** 퓨전 판정 결과 (적용 규칙 포함 — 단순 AND가 아님) */
export interface FusionVerdict {
  ts: Grade; // 시계열 AI 판정
  vision: Grade | 'none'; // Vision 판정 (none = 미설치)
  final: Grade;
  reason: string; // 판정 사유
  rule: string; // 적용된 퓨전 규칙
}

/* ── 정비/알람 처리 상태 ─────────────────────────────────────────────────── */

export type MaintStatus = 'immediate' | 'scheduled' | 'watch' | 'inProgress' | 'planned' | 'done';
export const MAINT_STATUS: Record<MaintStatus, { label: string; tone: string }> = {
  immediate: { label: '즉시 점검', tone: 'red' },
  scheduled: { label: '점검 예정', tone: 'amber' },
  watch: { label: '관찰', tone: 'blue' },
  inProgress: { label: '점검 중', tone: 'violet' },
  planned: { label: '정비 계획', tone: 'blue' },
  done: { label: '조치 완료', tone: 'green' },
};

/** 알람 처리 상태 */
export type AlarmStatus = 'new' | 'confirmed' | 'assigned' | 'checking' | 'planned' | 'working' | 'done' | 'falsePositive' | 'closed';
export const ALARM_STATUS: Record<AlarmStatus, { label: string; tone: string }> = {
  new: { label: '신규', tone: 'red' },
  confirmed: { label: '확인', tone: 'amber' },
  assigned: { label: '담당자 배정', tone: 'blue' },
  checking: { label: '현장 점검 중', tone: 'violet' },
  planned: { label: '정비 예정', tone: 'blue' },
  working: { label: '작업 중', tone: 'violet' },
  done: { label: '조치 완료', tone: 'green' },
  falsePositive: { label: '오탐', tone: 'neutral' },
  closed: { label: '종료', tone: 'neutral' },
};

/** 정비 일정 상태 */
export type SchedStatus = 'none' | 'registered' | 'waiting' | 'working' | 'done' | 'delayed';
export const SCHED_STATUS: Record<SchedStatus, { label: string; tone: string }> = {
  none: { label: '일정 미정', tone: 'neutral' },
  registered: { label: '일정 등록', tone: 'blue' },
  waiting: { label: '작업 대기', tone: 'amber' },
  working: { label: '작업 중', tone: 'violet' },
  done: { label: '완료', tone: 'green' },
  delayed: { label: '지연', tone: 'red' },
};

/* ── 데이터 품질 ─────────────────────────────────────────────────────────── */

/** TAG 상태 (품질 코드 포함) */
export const TAG_STATUS = {
  ok: { label: '정상', tone: 'green' },
  delay: { label: '지연', tone: 'amber' },
  stopped: { label: '수신 중단', tone: 'red' },
  fixed: { label: '값 고정', tone: 'amber' },
  outOfRange: { label: '범위 초과', tone: 'red' },
  interpolated: { label: '보간 중', tone: 'blue' },
  badQuality: { label: '품질 불량', tone: 'red' },
} as const;
export type TagState = keyof typeof TAG_STATUS;

/** 설비 데이터 품질 */
export type DataQuality = 'good' | 'delayed' | 'insufficient';
export const DATA_QUALITY: Record<DataQuality, { label: string; tone: string }> = {
  good: { label: '데이터 충분', tone: 'green' },
  delayed: { label: '수신 지연', tone: 'amber' },
  insufficient: { label: '데이터 부족', tone: 'red' },
};

/* ── Health / 이상 점수 / RUL ────────────────────────────────────────────── */

/** Health 구간 (낮을수록 위험) */
export function healthBand(h: number): { label: string; tone: string } {
  if (h >= 80) return { label: '정상', tone: 'green' };
  if (h >= 60) return { label: '관찰', tone: 'blue' };
  if (h >= 40) return { label: '주의', tone: 'amber' };
  return { label: '위험', tone: 'red' };
}

/** 이상 점수 구간 (높을수록 위험 — Health와 반대 방향) */
export function anomalyBand(a: number): { label: string; tone: string } {
  if (a <= 20) return { label: '정상', tone: 'green' };
  if (a <= 50) return { label: '관찰', tone: 'blue' };
  if (a <= 75) return { label: '주의', tone: 'amber' };
  return { label: '위험', tone: 'red' };
}

/** RUL 표시 유형 — 모든 설비에 숫자 RUL이 있는 것처럼 보이지 않게 한다 */
export type RulState = 'days' | 'band' | 'insufficient' | 'lowConfidence' | 'analyzing' | 'unavailable';
export type RulBandName = '7일 이내' | '7~30일' | '30~90일';
export interface Rul {
  state: RulState;
  days?: number; // state === 'days'
  band?: RulBandName; // state === 'band'
  /** 일 단위 RUL 상세 (예상값·구간·신뢰도·고장모드) */
  detail?: { low: number; high: number; confidence: number; computedAt: string; failureMode: string; sufficient: boolean };
}
export const RUL_STATE_LABEL: Record<Exclude<RulState, 'days' | 'band'>, string> = {
  insufficient: '데이터 부족',
  lowConfidence: '신뢰도 부족',
  analyzing: '분석 중',
  unavailable: 'RUL 산출 불가',
};
/** RUL 표시 문자열 — 위험 구간은 구간만 간결히 표시(위험도는 색으로 구분),
 *  산출 불가 사유는 텍스트로 명확히 표시 */
export function rulLabel(r: Rul): string {
  if (r.state === 'days' && r.days != null) return `예상 RUL ${r.days}일`;
  if (r.state === 'band' && r.band) return `${r.band} 예상`;
  return RUL_STATE_LABEL[r.state as Exclude<RulState, 'days' | 'band'>];
}
/** RUL 톤 (일 단위·구간 공통) */
export function rulTone(r: Rul): string {
  if (r.state === 'days' && r.days != null) return r.days <= 7 ? 'red' : r.days <= 30 ? 'amber' : r.days <= 90 ? 'blue' : 'green';
  if (r.state === 'band') return r.band === '7일 이내' ? 'red' : r.band === '7~30일' ? 'amber' : 'blue';
  return 'neutral';
}

/* ── Vision AI ──────────────────────────────────────────────────────────── */

/** Vision 감지 유형 */
export type VisionDetect = '액체 누출' | '미스트' | '스팀 리크' | '외관 부식' | '변색' | '크랙' | '연무' | '체결부 이완 의심';

/** AI 감지 박스 (% 단위) */
export interface DetBox { label: string; confidence: number; x: number; y: number; w: number; h: number }

export interface VisionInfo {
  camera: string;
  status: 'ok' | 'offline';
  lastFrame: string; // 마지막 프레임 시각
  watchPoint: string; // 감시 부위
  detectType?: VisionDetect; // 현재 감지 유형 (없으면 외관 이상 없음)
  verdict: Grade; // Vision 채널 판정
  confidence: number;
  detections: DetBox[];
}

/** Vision 실시간 영상 피드 (고위험 구역 카메라) */
export interface VisionFeed {
  id: string;
  camera: string; // CAM-U17
  location: string; // 감시 부위/구역
  assetId?: string; // 연결 설비 (상세 드로어로 이동)
  status: 'ok' | 'offline';
  verdict: Grade; // Vision 판정
  detectType?: VisionDetect;
  confidence: number;
  lastFrame: string;
  detections: DetBox[];
}

/* ── 설명 가능한 AI (XAI) ────────────────────────────────────────────────── */

export interface Xai {
  summary: string; // AI 판단 요약
  /** 주요 기여 TAG Top-5 (현재값·정상 범위·편차·변화율) */
  contribTags: { tag: string; current: string; normal: string; deviation: string; change: string }[];
  relations: string[]; // 주요 관계 변화 (정상 관계 대비)
  causes: string[]; // 원인 후보 순위 (확정 원인 아님)
  similar: string; // 과거 유사 사례
  checks: string[]; // 권장 점검 항목
  sufficient: boolean; // 데이터 충분 여부
}

/* ── 타입 ────────────────────────────────────────────────────────────────── */

export interface Asset {
  id: string;
  name: string;
  code: string;
  process: string;
  type: string;
  importance: 'A' | 'B' | 'C';
  monitorMode: MonitorMode;
  grade: Grade; // 최종 알람 등급
  health: number; // 0=위험 ~ 100=정상
  anomalyScore: number; // 0=정상 ~ 100=이상
  rul: Rul;
  precursor: string; // 주요 전조(이상 징후)
  fusionState: FusionState;
  fusion?: FusionVerdict; // WATCH 이상일 때 판정 상세
  aiConfidence: number;
  dataQuality: DataQuality;
  qualityWarning?: string; // 품질 경고 (예: TAG 지연으로 RUL 신뢰도 저하)
  lastAnalysis: string;
  maintStatus: MaintStatus;
  assignee?: string;
  elapsedMin: number;
  model: string;
  modelVersion: string;
  nextInspect: string;
  xai?: Xai; // WATCH·CRITICAL 필수
  vision?: VisionInfo; // 카메라 미설치 설비는 undefined
  onboarding?: '초기 학습 중' | '임계값 보정 중' | '검증 중'; // 정식 감시 전 단계
  /** 알람·정비 이력 (드로어 탭) */
  alarmHistory: { time: string; label: string; grade: Grade }[];
  maintHistory: { date: string; label: string; result: string }[];
}

/** 최근 예지 보전 알람 */
export interface Alarm {
  id: string;
  time: string;
  asset: string;
  failureMode: string; // 고장모드
  ts: Grade | 'none'; // 시계열 판정
  vision: Grade | 'none'; // Vision 판정 (none = 미설치/불가)
  final: Grade;
  aiConfidence: number;
  status: AlarmStatus;
  assignee?: string;
  elapsedMin: number;
}

/** 정비 우선순위 (RUL 단순 정렬이 아닌 종합 산정) */
export interface PriorityItem {
  rank: 'P1' | 'P2' | 'P3' | 'P4';
  asset: string;
  recommended: string; // 권장 점검일
  reason: string; // 정비 권고 사유
  impact: string; // 예상 영향
  parts: string; // 필요 부품
  assignee?: string;
  status: SchedStatus;
}
export const PRIORITY_RANK: Record<PriorityItem['rank'], { label: string; tone: string }> = {
  P1: { label: 'P1 즉시 점검', tone: 'red' },
  P2: { label: 'P2 24시간 이내', tone: 'amber' },
  P3: { label: 'P3 7일 이내', tone: 'blue' },
  P4: { label: 'P4 계획 정비', tone: 'neutral' },
};

export interface ScheduleItem {
  asset: string;
  recommended: string;
  confirmed: string;
  workType: string;
  estHours: string; // 예상 작업 시간
  stopRequired: boolean; // 설비 정지 필요
  assignee?: string;
  status: SchedStatus;
}

export interface TagStatus {
  tag: string;
  asset: string;
  dataType: string;
  value: string;
  unit: string;
  lastRecv: string;
  cycle: string;
  qualityCode: string; // OPC 품질 코드
  status: TagState;
}

export interface MaintenanceData {
  ok: boolean;
  errorKind?: 'apiOffline';
  freshness: {
    lastData: string; // 마지막 데이터 수신
    lastAi: string; // 마지막 AI 분석
    dcs: 'ok' | 'delay' | 'down';
    aiCore: 'ok' | 'delay' | 'down';
    visionAi: 'ok' | 'delay' | 'down';
    camOk: number;
    camTotal: number;
  };
  kpi: {
    criticalAlarms: { total: number; fusion: number; single: number };
    maint30: { total: number; d7: number; d30: number };
    rulManaged: { total: number; daily: number; banded: number };
    healthLow: { total: number; under40: number; band4059: number };
    visionDetect: { total: number; leak: number; corrosion: number };
    dataTags: { total: number; normal: number; delay: number; stopped: number; fixed: number; outOfRange: number; interpolated: number; badQuality: number };
  };
  /** 신뢰 구축 모드 (도입 초기 운영) */
  trust: { on: boolean; since: string; conservative: boolean; needConfirm: number; agreement: number; falseRate: number; missCount: number; lastThresholdChange: string };
  assets: Asset[];
  alarms: Alarm[];
  priorities: PriorityItem[];
  schedule: ScheduleItem[];
  topCauses: { type: string; count: number; ratio: number; delta: number }[];
  riskDist: { normal: number; info: number; watch: number; critical: number };
  tags: TagStatus[];
  sensorTrend: { t: string; health: number; anomaly: number; rul: number; vibration: number; temp: number; pressure: number }[];
  visionFeeds: VisionFeed[];
  aiCoreDown: boolean;
  visionAiDown: boolean;
  opcDown: boolean;
}

/* ── 기본 데이터 ─────────────────────────────────────────────────────────── */

const BASE_ASSETS: Asset[] = [
  {
    // 시계열 CRITICAL + Vision 정상 → 단독 고신뢰 승격 사례 (스펙 15 예시)
    id: 'AS-217', name: 'V-217 HCl Valve', code: 'VL-217', process: '유틸리티', type: '제어 밸브', importance: 'A',
    monitorMode: 'fusion', grade: 'critical', health: 31, anomalyScore: 88,
    rul: { state: 'days', days: 28, detail: { low: 21, high: 37, confidence: 82, computedAt: '09:40', failureMode: '밸브 스템 고착·내부 누설', sufficient: true } },
    precursor: '밸브 응답 지연', fusionState: 'tsOnly',
    fusion: {
      ts: 'critical', vision: 'normal', final: 'critical',
      reason: '밸브 응답 지연이 30분 이상 지속되고 관련 TAG 3개에서 중복 확인 · Vision 외관 이상 없음',
      rule: '시계열 단독 고신뢰 + 지속성 조건 충족 시 CRITICAL 승격',
    },
    aiConfidence: 94, dataQuality: 'good', lastAnalysis: '09:42:15', maintStatus: 'immediate',
    elapsedMin: 18, model: 'rul-valve', modelVersion: 'v05', nextInspect: '2026-07-13',
    xai: {
      summary: '개도율 지령 대비 실제 응답이 지속적으로 지연되고, 동일 개도율 대비 유량이 감소하는 패턴입니다.',
      contribTags: [
        { tag: 'ZT-217 개도율 추세', current: '+18%', normal: '±5%', deviation: '+13%p', change: '+3%/시간' },
        { tag: 'PDT-217 차압', current: '+12%', normal: '±6%', deviation: '+6%p', change: '+2%/시간' },
        { tag: 'FT-217 유량(동일 개도율)', current: '-9%', normal: '±4%', deviation: '-5%p', change: '-1.5%/시간' },
        { tag: 'ZC-217 지령-실측 편차', current: '0.8s', normal: '0.2s 이하', deviation: '+0.6s', change: '확대 중' },
        { tag: 'PM-101 펌프 전류', current: '정상', normal: '정상', deviation: '—', change: '—' },
      ],
      relations: ['개도율↔유량 정상 관계 이탈 (동일 개도율 대비 유량 -9%)', '지령값↔실제 개도율 편차 확대'],
      causes: ['하류 배관 또는 스트레이너 막힘 가능성', '밸브 스템 고착 가능성', '시트 침식 또는 내부 누설 가능성'],
      similar: '2025-11 V-108 스트레이너 막힘 사례와 패턴 유사 (일치도 78%)',
      checks: ['하류 스트레이너 차압 확인', '밸브 스템 수동 조작감 점검', '시트 누설음 청진'],
      sufficient: true,
    },
    vision: {
      camera: 'CAM-U17', status: 'ok', lastFrame: '2초 전', watchPoint: '밸브 씰 · 플랜지 접합부',
      verdict: 'normal', confidence: 91, detections: [],
    },
    alarmHistory: [
      { time: '09:12', label: '응답 지연 CRITICAL 승격 (지속 30분+)', grade: 'critical' },
      { time: '08:41', label: '응답 지연 WATCH 발생', grade: 'watch' },
      { time: '07:55', label: '차압 상승 INFO', grade: 'info' },
    ],
    maintHistory: [
      { date: '2026-05-14', label: '정기 점검', result: '이상 없음' },
      { date: '2026-02-03', label: '패킹 교체', result: '완료 · 누설 해소' },
    ],
  },
  {
    // Vision 미설치 + RUL 위험 구간만 제공 사례
    id: 'AS-204', name: 'RHK-2 Kiln Drive', code: 'KD-204', process: '소성', type: '구동 모터', importance: 'A',
    monitorMode: 'timeseries', grade: 'watch', health: 62, anomalyScore: 64,
    rul: { state: 'band', band: '7~30일' },
    precursor: '진동 8% 증가', fusionState: 'noVision',
    fusion: { ts: 'watch', vision: 'none', final: 'watch', reason: '진동 상승 추세 지속 · 단일 채널 판정', rule: 'Vision 미설치 구역 — 시계열 단독 판정 규칙 적용' },
    aiConfidence: 91, dataQuality: 'good', lastAnalysis: '09:42:17', maintStatus: 'scheduled',
    elapsedMin: 41, model: 'vibration-motor', modelVersion: 'v08', nextInspect: '2026-07-20',
    xai: {
      summary: '구동부 진동이 완만히 상승 중이며 전류 리플이 동반 증가하고 있습니다. 고장 이력 데이터가 적어 RUL은 위험 구간으로만 제공합니다.',
      contribTags: [
        { tag: 'VIB-204 진동', current: '4.1mm/s', normal: '3.6 이하', deviation: '+8%', change: '+0.5%/일' },
        { tag: 'CT-204 전류 리플', current: '+3%', normal: '±1.5%', deviation: '+1.5%p', change: '+0.3%/일' },
        { tag: 'TT-204 베어링 온도', current: '67℃', normal: '62±4℃', deviation: '+1℃', change: '유지' },
      ],
      relations: ['진동↔전류 리플 동반 상승 (베어링 열화 패턴)'],
      causes: ['구동부 베어링 마모 가능성', '축 정렬 불량 가능성', '커플링 체결부 이완 가능성'],
      similar: '2025-08 RHK-1 베어링 마모 사례와 유사 (일치도 64%)',
      checks: ['베어링 청진·온도 확인', '축 정렬 측정', '커플링 볼트 토크 확인'],
      sufficient: false,
    },
    alarmHistory: [
      { time: '09:33', label: '진동 증가 WATCH', grade: 'watch' },
      { time: '08:31', label: '온도 상승 INFO', grade: 'info' },
    ],
    maintHistory: [{ date: '2026-04-22', label: '윤활 주입', result: '완료' }],
  },
  {
    // 시계열+Vision 양 채널 일치 사례 (부식·변색)
    id: 'AS-DCA', name: 'Dust Collector A', code: 'DC-A01', process: '건조', type: '집진 설비', importance: 'B',
    monitorMode: 'fusion', grade: 'watch', health: 74, anomalyScore: 41,
    rul: { state: 'band', band: '30~90일' },
    precursor: '집진 차압 상승', fusionState: 'match',
    fusion: { ts: 'watch', vision: 'watch', final: 'watch', reason: '차압 상승 추세 + 덕트 외관 부식 동시 감지', rule: '양 채널 동일 고장모드 감지 — WATCH 유지 (급성 아님)' },
    aiConfidence: 88, dataQuality: 'good', lastAnalysis: '09:42:12', maintStatus: 'watch',
    assignee: '박보전', elapsedMin: 62, model: 'vision-process', modelVersion: 'v12', nextInspect: '2026-08-02',
    xai: {
      summary: '필터 차압이 완만히 상승 중이며 배출 덕트 외면에서 부식·변색이 함께 관찰됩니다.',
      contribTags: [
        { tag: 'DP-118 차압', current: '182mmAq', normal: '150±20', deviation: '+9%', change: '+1%/일' },
        { tag: 'FT-118 배기 유량', current: '-4%', normal: '±3%', deviation: '-1%p', change: '유지' },
      ],
      relations: ['차압↔유량 관계 완만한 이탈 (필터 막힘 초기 패턴)'],
      causes: ['필터 백 막힘 진행 가능성', '덕트 외면 부식 진행 가능성'],
      similar: '2025-12 Dust Collector B 필터 교체 사례와 유사',
      checks: ['필터 백 차압 추세 확인', '덕트 외면 부식 부위 두께 측정'],
      sufficient: true,
    },
    vision: {
      camera: 'CAM-D08', status: 'ok', lastFrame: '1초 전', watchPoint: '집진기 외부 · 배출 덕트',
      detectType: '외관 부식', verdict: 'watch', confidence: 84,
      detections: [{ label: '외관 부식', confidence: 84, x: 52, y: 30, w: 28, h: 32 }],
    },
    alarmHistory: [
      { time: '09:12', label: '차압 상승 + 외관 부식 퓨전 WATCH', grade: 'watch' },
    ],
    maintHistory: [{ date: '2026-03-18', label: '필터 백 교체', result: '완료' }],
  },
  {
    // Vision 단독 감시 + 정상 사례
    id: 'AS-CFB', name: 'Crusher Fan B', code: 'CF-B02', process: '분쇄', type: '송풍기', importance: 'B',
    monitorMode: 'fusion', grade: 'normal', health: 88, anomalyScore: 12,
    rul: { state: 'days', days: 141, detail: { low: 118, high: 170, confidence: 88, computedAt: '09:40', failureMode: '베어링 마모', sufficient: true } },
    precursor: '이상 징후 없음', fusionState: 'match',
    aiConfidence: 96, dataQuality: 'good', lastAnalysis: '09:42:10', maintStatus: 'watch',
    assignee: '박보전', elapsedMin: 0, model: 'vibration-motor', modelVersion: 'v08', nextInspect: '2026-09-10',
    vision: {
      camera: 'CAM-C02', status: 'ok', lastFrame: '2초 전', watchPoint: '벨트 · 커플링 외부',
      verdict: 'normal', confidence: 95, detections: [],
    },
    alarmHistory: [],
    maintHistory: [{ date: '2026-06-02', label: '벨트 장력 조정', result: '완료' }],
  },
  {
    // 계통 간접 감시 + 온보딩(검증 중) 사례
    id: 'AS-PR3', name: 'Packing Robot 3', code: 'PR-303', process: '포장', type: '로봇', importance: 'C',
    monitorMode: 'indirect', grade: 'normal', health: 93, anomalyScore: 6,
    rul: { state: 'unavailable' },
    precursor: '이상 징후 없음', fusionState: 'noVision',
    aiConfidence: 0, dataQuality: 'good', lastAnalysis: '09:42:08', maintStatus: 'watch',
    assignee: '이설비', elapsedMin: 0, model: '—', modelVersion: '—', nextInspect: '2026-10-01',
    onboarding: '검증 중',
    alarmHistory: [],
    maintHistory: [{ date: '2026-05-30', label: '그리퍼 교체', result: '완료' }],
  },
  {
    // 데이터 품질 저하 → RUL 데이터 부족 사례
    id: 'AS-CP1', name: 'Coolant Pump 1', code: 'CP-101', process: '유틸리티', type: '펌프', importance: 'B',
    monitorMode: 'fusion', grade: 'watch', health: 55, anomalyScore: 58,
    rul: { state: 'insufficient' },
    precursor: '유량 변동', fusionState: 'insufficient',
    fusion: { ts: 'watch', vision: 'info', final: 'watch', reason: '유량 변동 감지 · 데이터 지연으로 신뢰도 제한', rule: '데이터 부족 시 등급 상향 보류 — WATCH 유지' },
    aiConfidence: 72, dataQuality: 'delayed',
    qualityWarning: '주요 TAG 3개 수신 지연으로 RUL 신뢰도가 낮습니다. 이상 점수만 제공합니다.',
    lastAnalysis: '09:41:58', maintStatus: 'scheduled',
    elapsedMin: 33, model: 'rul-pump', modelVersion: 'v02', nextInspect: '2026-07-22',
    xai: {
      summary: '유량 변동 폭이 확대되는 추세이나, TAG 수신 지연으로 판단 신뢰도가 제한적입니다.',
      contribTags: [
        { tag: 'FT-101 유량', current: '-6%', normal: '±3%', deviation: '-3%p', change: '변동 확대' },
        { tag: 'PT-101 토출 압력', current: '지연 수신', normal: '—', deviation: '—', change: '—' },
      ],
      relations: ['유량 변동↔압력 관계 분석 불가 (압력 TAG 지연)'],
      causes: ['임펠러 초기 마모 가능성', '흡입측 공기 혼입 가능성'],
      similar: '유사 사례 검색 불가 (데이터 부족)',
      checks: ['씰 누수 육안 점검', '흡입 배관 기밀 확인'],
      sufficient: false,
    },
    vision: {
      camera: 'CAM-U01', status: 'ok', lastFrame: '3초 전', watchPoint: '펌프 씰 · 글랜드 패킹',
      detectType: undefined, verdict: 'info', confidence: 68,
      detections: [],
    },
    alarmHistory: [{ time: '08:52', label: '유량 변동 WATCH', grade: 'watch' }],
    maintHistory: [{ date: '2026-01-20', label: '메커니컬 씰 교체', result: '완료' }],
  },
];

const BASE_ALARMS: Alarm[] = [
  { id: 'AL-2231', time: '09:12', asset: 'V-217 HCl Valve', failureMode: '밸브 응답 지연·내부 누설', ts: 'critical', vision: 'normal', final: 'critical', aiConfidence: 94, status: 'new', elapsedMin: 30 },
  { id: 'AL-2229', time: '09:33', asset: 'RHK-2 Kiln Drive', failureMode: '베어링 마모(추정)', ts: 'watch', vision: 'none', final: 'watch', aiConfidence: 91, status: 'confirmed', assignee: '김정비', elapsedMin: 9 },
  { id: 'AL-2224', time: '09:12', asset: 'Dust Collector A', failureMode: '필터 막힘·외관 부식', ts: 'watch', vision: 'watch', final: 'watch', aiConfidence: 88, status: 'assigned', assignee: '박보전', elapsedMin: 30 },
  { id: 'AL-2218', time: '08:52', asset: 'Coolant Pump 1', failureMode: '유량 변동', ts: 'watch', vision: 'info', final: 'watch', aiConfidence: 72, status: 'new', elapsedMin: 50 },
  { id: 'AL-2210', time: '08:31', asset: 'RHK-2 Kiln Drive', failureMode: '온도 상승', ts: 'info', vision: 'none', final: 'info', aiConfidence: 80, status: 'checking', assignee: '김정비', elapsedMin: 0 },
  { id: 'AL-2201', time: '08:05', asset: 'V-217 HCl Valve', failureMode: '차압 상승', ts: 'info', vision: 'normal', final: 'info', aiConfidence: 85, status: 'done', assignee: '이설비', elapsedMin: 0 },
];

const BASE_PRIORITIES: PriorityItem[] = [
  { rank: 'P1', asset: 'V-217 HCl Valve', recommended: '2026-07-13', reason: 'CRITICAL 알람 · 중요도 A · 응답 지연 지속', impact: 'HCl 공급 라인 정지 위험', parts: '스템 씰 킷 · 스트레이너', assignee: '김정비', status: 'waiting' },
  { rank: 'P2', asset: 'Coolant Pump 1', recommended: '2026-07-14', reason: 'WATCH · 데이터 지연으로 조기 현장 확인 필요', impact: '냉각 계통 유량 저하', parts: '메커니컬 씰(예비)', assignee: '이설비', status: 'registered' },
  { rank: 'P3', asset: 'RHK-2 Kiln Drive', recommended: '2026-07-20', reason: 'WATCH · 위험 구간 7~30일 · 중요도 A', impact: '소성 라인 감속 운전', parts: '베어링 6320 · 그리스', assignee: '김정비', status: 'registered' },
  { rank: 'P4', asset: 'Dust Collector A', recommended: '2026-08-02', reason: 'WATCH · 점진적 진행 · 계획 정비 편입', impact: '집진 효율 저하', parts: '필터 백 24매', assignee: '박보전', status: 'none' },
];

const BASE_SCHEDULE: ScheduleItem[] = [
  { asset: 'V-217 HCl Valve', recommended: '2026-07-13', confirmed: '2026-07-13', workType: '밸브 점검', estHours: '4h', stopRequired: true, assignee: '김정비', status: 'waiting' },
  { asset: 'Coolant Pump 1', recommended: '2026-07-14', confirmed: '2026-07-14', workType: '현장 확인·씰 점검', estHours: '2h', stopRequired: false, assignee: '이설비', status: 'registered' },
  { asset: 'RHK-2 Kiln Drive', recommended: '2026-07-20', confirmed: '—', workType: '베어링 점검', estHours: '6h', stopRequired: true, assignee: '김정비', status: 'registered' },
  { asset: 'Dust Collector A', recommended: '2026-08-02', confirmed: '—', workType: '필터 교체', estHours: '3h', stopRequired: false, assignee: '박보전', status: 'none' },
  { asset: 'Crusher Fan B', recommended: '2026-09-10', confirmed: '—', workType: '정기 점검', estHours: '2h', stopRequired: false, assignee: '박보전', status: 'none' },
];

const BASE_TAGS: TagStatus[] = [
  { tag: 'ZT-217', asset: 'V-217 HCl Valve', dataType: '개도율', value: '62', unit: '%', lastRecv: '방금', cycle: '1s', qualityCode: 'GOOD', status: 'ok' },
  { tag: 'PDT-217', asset: 'V-217 HCl Valve', dataType: '차압', value: '1.28', unit: 'bar', lastRecv: '방금', cycle: '1s', qualityCode: 'GOOD', status: 'ok' },
  { tag: 'VIB-204', asset: 'RHK-2 Kiln Drive', dataType: '진동', value: '4.1', unit: 'mm/s', lastRecv: '방금', cycle: '1s', qualityCode: 'GOOD', status: 'ok' },
  { tag: 'DP-118', asset: 'Dust Collector A', dataType: '차압', value: '182', unit: 'mmAq', lastRecv: '2초 전', cycle: '5s', qualityCode: 'GOOD', status: 'ok' },
  { tag: 'FT-101', asset: 'Coolant Pump 1', dataType: '유량', value: '11.4', unit: 'm³/h', lastRecv: '18초 전', cycle: '5s', qualityCode: 'UNCERTAIN', status: 'delay' },
  { tag: 'PT-101', asset: 'Coolant Pump 1', dataType: '토출 압력', value: '—', unit: 'bar', lastRecv: '95초 전', cycle: '1s', qualityCode: 'BAD', status: 'stopped' },
  { tag: 'TT-118', asset: 'Dust Collector A', dataType: '온도', value: '48.0', unit: '℃', lastRecv: '방금', cycle: '5s', qualityCode: 'GOOD', status: 'fixed' },
  { tag: 'CT-204', asset: 'RHK-2 Kiln Drive', dataType: '전류', value: '212', unit: 'A', lastRecv: '방금', cycle: '1s', qualityCode: 'GOOD', status: 'interpolated' },
];

// 이상 원인 유형은 실제 알람 고장모드(BASE_ALARMS)와 접두 2글자가 매칭되도록 맞춘다.
// (AnalysisModal 드릴다운: failureMode.includes(type.slice(0,2)) → 관련 알람이 비지 않게)
// count/ratio는 최근 기간 누적 집계이며, ratio 합 = 100 · count 내림차순으로 정합을 맞춘다.
const BASE_TOP: MaintenanceData['topCauses'] = [
  { type: '밸브 응답 지연', count: 12, ratio: 32, delta: 3 }, // '밸브' → V-217 알람
  { type: '차압 상승', count: 9, ratio: 24, delta: 1 }, // '차압' → V-217 차압 알람
  { type: '온도 상승', count: 7, ratio: 18, delta: -1 }, // '온도' → RHK-2 온도 알람
  { type: '유량 변동', count: 6, ratio: 16, delta: 2 }, // '유량' → Coolant Pump 알람
  { type: '외관 부식', count: 4, ratio: 10, delta: 0 }, // '외관' → Dust Collector 알람
];

const BASE_SENSOR = Array.from({ length: 10 }, (_, i) => ({
  t: String(i).padStart(2, '0'),
  health: [72, 70, 68, 66, 64, 63, 62, 61, 62, 62][i],
  anomaly: [40, 45, 50, 55, 58, 60, 62, 64, 63, 64][i],
  rul: [58, 55, 52, 49, 47, 45, 44, 43, 43, 43][i],
  vibration: [3.6, 3.7, 3.8, 3.9, 4.0, 4.05, 4.1, 4.15, 4.1, 4.1][i],
  temp: [62, 63, 64, 65, 66, 66, 67, 67, 66, 67][i],
  pressure: [4.4, 4.5, 4.55, 4.6, 4.65, 4.7, 4.72, 4.75, 4.8, 4.82][i],
}));

/* ── Vision 실시간 영상 피드 ─────────────────────────────────────────────── */
// Vision AI는 고위험 구역(P1 12~16개소)에 우선 적용된다. 일부는 설비 상세로 연결.
const D = (label: string, confidence: number, x: number, y: number, w: number, h: number): DetBox => ({ label, confidence, x, y, w, h });
const BASE_FEEDS: VisionFeed[] = [
  { id: 'VF-01', camera: 'CAM-U17', location: 'V-217 밸브 씰·플랜지', assetId: 'AS-217', status: 'ok', verdict: 'normal', confidence: 91, lastFrame: '2초 전', detections: [] },
  { id: 'VF-02', camera: 'CAM-D08', location: 'Dust Collector A 배출 덕트', assetId: 'AS-DCA', status: 'ok', verdict: 'watch', detectType: '외관 부식', confidence: 84, lastFrame: '1초 전', detections: [D('외관 부식', 84, 52, 30, 28, 32)] },
  { id: 'VF-03', camera: 'CAM-C02', location: 'Crusher Fan B 벨트·커플링', assetId: 'AS-CFB', status: 'ok', verdict: 'normal', confidence: 95, lastFrame: '2초 전', detections: [] },
  { id: 'VF-04', camera: 'CAM-U01', location: 'Coolant Pump 1 씰·글랜드', assetId: 'AS-CP1', status: 'ok', verdict: 'info', confidence: 68, lastFrame: '3초 전', detections: [] },
  { id: 'VF-05', camera: 'CAM-RX-11', location: '반응기 R-101 상부 플랜지', status: 'ok', verdict: 'normal', confidence: 93, lastFrame: '1초 전', detections: [] },
  { id: 'VF-06', camera: 'CAM-HX-04', location: '열교환기 E-204 헤더', status: 'ok', verdict: 'watch', detectType: '스팀 리크', confidence: 79, lastFrame: '2초 전', detections: [D('스팀 리크', 79, 40, 26, 24, 26)] },
  { id: 'VF-07', camera: 'CAM-PP-22', location: '이송 배관 랙 3구간', status: 'ok', verdict: 'normal', confidence: 90, lastFrame: '1초 전', detections: [] },
  { id: 'VF-08', camera: 'CAM-TK-09', location: '저장 탱크 T-301 외벽', status: 'ok', verdict: 'info', detectType: '변색', confidence: 72, lastFrame: '4초 전', detections: [D('변색', 72, 46, 40, 22, 24)] },
  { id: 'VF-09', camera: 'CAM-CP-14', location: '압축기 K-102 씰', status: 'ok', verdict: 'normal', confidence: 94, lastFrame: '1초 전', detections: [] },
  { id: 'VF-10', camera: 'CAM-VL-07', location: '제어 밸브 V-118 스템', status: 'ok', verdict: 'normal', confidence: 92, lastFrame: '2초 전', detections: [] },
  { id: 'VF-11', camera: 'CAM-BR-03', location: '베어링 하우징 B-77', status: 'ok', verdict: 'watch', detectType: '체결부 이완 의심', confidence: 76, lastFrame: '2초 전', detections: [D('체결부 이완', 76, 44, 34, 26, 24)] },
  { id: 'VF-12', camera: 'CAM-FL-19', location: '플랜지 F-215 접합부', status: 'ok', verdict: 'normal', confidence: 89, lastFrame: '1초 전', detections: [] },
  { id: 'VF-13', camera: 'CAM-PM-06', location: '이송 펌프 P-208 커플링', status: 'ok', verdict: 'normal', confidence: 91, lastFrame: '3초 전', detections: [] },
  { id: 'VF-14', camera: 'CAM-DR-02', location: '건조기 D-110 배출부', status: 'ok', verdict: 'normal', confidence: 88, lastFrame: '2초 전', detections: [] },
  { id: 'VF-15', camera: 'CAM-CV-08', location: '컨베이어 CV-05 구동부', status: 'ok', verdict: 'normal', confidence: 90, lastFrame: '1초 전', detections: [] },
  { id: 'VF-16', camera: 'CAM-RX-05', location: '반응기 R-102 교반 씰', status: 'ok', verdict: 'info', confidence: 70, lastFrame: '5초 전', detections: [] },
  { id: 'VF-17', camera: 'CAM-HX-11', location: '열교환기 E-207 튜브시트', status: 'ok', verdict: 'normal', confidence: 92, lastFrame: '2초 전', detections: [] },
  { id: 'VF-18', camera: 'CAM-TK-15', location: '저장 탱크 T-305 배관부', status: 'ok', verdict: 'normal', confidence: 93, lastFrame: '1초 전', detections: [] },
];

/* ── 시나리오 ────────────────────────────────────────────────────────────── */

export type Scenario =
  | 'normal' | 'clear' | 'healthDrop' | 'anomalySurge' | 'rul7' | 'rulBandOnly' | 'rulInsufficient'
  | 'tsCritical' | 'visionCritical' | 'fusionMatch' | 'fusionConflict' | 'mistLeak' | 'corrosion'
  | 'cameraOffline' | 'opcPartial' | 'tagStuck' | 'aiFault' | 'visionFault' | 'dataDelay'
  | 'trustMode' | 'onboarding' | 'bulkAlarms' | 'empty' | 'apiOffline';
export const SCENARIOS: { id: Scenario; label: string }[] = [
  { id: 'normal', label: '정상 운영' },
  { id: 'rul7', label: 'RUL 7일 이내' },
  { id: 'rulBandOnly', label: 'RUL 위험 구간만' },
  { id: 'rulInsufficient', label: 'RUL 데이터 부족' },
  { id: 'healthDrop', label: 'Health 급락' },
  { id: 'anomalySurge', label: '이상 점수 급상승' },
  { id: 'tsCritical', label: '시계열 단독 CRITICAL' },
  { id: 'visionCritical', label: 'Vision 단독 CRITICAL' },
  { id: 'fusionMatch', label: '시계열+Vision 일치' },
  { id: 'fusionConflict', label: '시계열·Vision 불일치' },
  { id: 'mistLeak', label: '누출 미스트 감지' },
  { id: 'corrosion', label: '외관 부식 감지' },
  { id: 'cameraOffline', label: '카메라 오프라인' },
  { id: 'opcPartial', label: 'OPC 일부 끊김' },
  { id: 'tagStuck', label: 'TAG 값 고정' },
  { id: 'aiFault', label: 'AI Core 장애' },
  { id: 'visionFault', label: 'Vision AI 장애' },
  { id: 'dataDelay', label: '데이터 지연' },
  { id: 'trustMode', label: '신뢰 구축 모드' },
  { id: 'onboarding', label: '신규 설비 온보딩' },
  { id: 'bulkAlarms', label: '대량 알람' },
  { id: 'clear', label: '위험 설비 없음' },
  { id: 'empty', label: '빈 데이터' },
  { id: 'apiOffline', label: 'API 장애' },
];

function base(): MaintenanceData {
  return {
    ok: true,
    freshness: { lastData: '09:42:18', lastAi: '09:42:15', dcs: 'ok', aiCore: 'ok', visionAi: 'ok', camOk: 18, camTotal: 18 },
    // ⚠ 아래 KPI/riskDist/cam 값은 deriveConsistency(d)가 실제 배열에서 다시 파생한다.
    //    (여기 값은 초기 참조·apiOffline 표시용 — 파생 결과와 동일하게 유지)
    kpi: {
      criticalAlarms: { total: 1, fusion: 0, single: 1 },
      maint30: { total: 2, d7: 0, d30: 2 },
      rulManaged: { total: 4, daily: 2, banded: 2 },
      healthLow: { total: 2, under40: 1, band4059: 1 },
      visionDetect: { total: 4, leak: 1, corrosion: 3 },
      // 데이터 품질은 공장 전체 대표 집계(리스트와 1:1 매칭 대상 아님) — 합만 총계와 일치.
      dataTags: { total: 4120, normal: 4072, delay: 24, stopped: 12, fixed: 3, outOfRange: 1, interpolated: 6, badQuality: 2 },
    },
    trust: { on: false, since: '2026-05-01', conservative: true, needConfirm: 14, agreement: 87, falseRate: 6.2, missCount: 1, lastThresholdChange: '2026-07-02' },
    assets: BASE_ASSETS.map((a) => ({ ...a })),
    alarms: BASE_ALARMS.map((a) => ({ ...a })),
    priorities: BASE_PRIORITIES.map((p) => ({ ...p })),
    schedule: BASE_SCHEDULE.map((s) => ({ ...s })),
    topCauses: BASE_TOP.map((t) => ({ ...t })),
    riskDist: { normal: 2, info: 0, watch: 3, critical: 1 },
    tags: BASE_TAGS.map((t) => ({ ...t })),
    sensorTrend: BASE_SENSOR.map((s) => ({ ...s })),
    visionFeeds: BASE_FEEDS.map((f) => ({ ...f, detections: [...f.detections] })),
    aiCoreDown: false,
    visionAiDown: false,
    opcDown: false,
  };
}

export function apiOfflineData(): MaintenanceData {
  const d = base();
  d.ok = false;
  d.errorKind = 'apiOffline';
  return d;
}

/** 설비 패치 헬퍼 */
function patchAsset(d: MaintenanceData, id: string, patch: Partial<Asset>) {
  d.assets = d.assets.map((a) => (a.id === id ? { ...a, ...patch } : a));
}

/** 알람 패치 헬퍼 (id 기준) */
function patchAlarm(d: MaintenanceData, id: string, patch: Partial<Alarm>) {
  d.alarms = d.alarms.map((a) => (a.id === id ? { ...a, ...patch } : a));
}

/** 우선순위 패치 헬퍼 (설비명 기준) */
function patchPriority(d: MaintenanceData, asset: string, patch: Partial<PriorityItem>) {
  d.priorities = d.priorities.map((p) => (p.asset === asset ? { ...p, ...patch } : p));
}

/** Vision 영상 피드 패치 헬퍼 (id 기준) */
function patchFeed(d: MaintenanceData, id: string, patch: Partial<VisionFeed>) {
  d.visionFeeds = d.visionFeeds.map((f) => (f.id === id ? { ...f, ...patch } : f));
}

/* ── KPI ↔ 리스트 정합성 파생 ─────────────────────────────────────────────
 * 화면(KpiModal·AnalysisModal·VisionWall)의 필터 기준과 1:1로 KPI·riskDist·cam을
 * 실제 배열에서 다시 계산한다. 시나리오가 assets/alarms/feeds만 바꿔도 KPI가
 * 자동으로 따라오므로 "KPI만 바뀌고 리스트는 그대로"인 불일치가 원천 차단된다.
 * ※ dataTags(공장 전체 대표 집계)와 topCauses(기간 누적)는 파생 대상이 아니다.
 * ─────────────────────────────────────────────────────────────────────── */

/** RUL 일 수 (KpiModal.rulDays와 동일 기준: 없으면 null) */
function rulDaysOf(a: Asset): number | null {
  if (a.rul.state === 'days' && a.rul.days != null) return a.rul.days;
  if (a.rul.state === 'band') return a.rul.band === '7일 이내' ? 7 : a.rul.band === '7~30일' ? 30 : 90;
  return null;
}

/** 누출 계열 Vision 감지 유형 (KPI '누출·미스트' 보조 분류) */
const LEAK_DETECTS: VisionDetect[] = ['액체 누출', '미스트', '스팀 리크', '연무'];

/** 알람이 '퓨전'(양 채널 모두 이상 판정)인지 — 아니면 '단일 고신뢰' */
function isFusionAlarm(a: Alarm): boolean {
  const active = (g: Grade | 'none') => g === 'critical' || g === 'watch';
  return active(a.ts) && active(a.vision);
}

/** 화면 필터 기준으로 KPI·riskDist·cam을 배열에서 파생 (정합 보장) */
function deriveConsistency(d: MaintenanceData): MaintenanceData {
  const A = d.assets;

  // 긴급 알람 = 최종 CRITICAL 알람 (KpiModal 'critical' 필터)
  const crit = d.alarms.filter((a) => a.final === 'critical');
  const critFusion = crit.filter(isFusionAlarm).length;
  d.kpi.criticalAlarms = { total: crit.length, fusion: critFusion, single: crit.length - critFusion };

  // 30일 이내 정비 대상 = RUL 30일 이내 또는 즉시 점검 (KpiModal 'maint30' 필터)
  const maint30 = A.filter((a) => { const r = rulDaysOf(a); return (r != null && r <= 30) || a.maintStatus === 'immediate'; });
  const d7 = maint30.filter((a) => { const r = rulDaysOf(a); return r != null && r <= 7; }).length;
  d.kpi.maint30 = { total: maint30.length, d7, d30: maint30.length - d7 };

  // RUL 관리 설비 = 일 단위/위험 구간 산출 설비 (KpiModal 'rulManaged' 필터)
  const rulManaged = A.filter((a) => a.rul.state === 'days' || a.rul.state === 'band');
  const daily = rulManaged.filter((a) => a.rul.state === 'days').length;
  d.kpi.rulManaged = { total: rulManaged.length, daily, banded: rulManaged.length - daily };

  // Health 저하 설비 = Health 60 미만 (KpiModal 'healthLow' 필터)
  const healthLow = A.filter((a) => a.health < 60);
  const under40 = healthLow.filter((a) => a.health < 40).length;
  d.kpi.healthLow = { total: healthLow.length, under40, band4059: healthLow.length - under40 };

  // Vision 이상 감지 = 감지 유형이 있고 정상이 아닌 실시간 피드 (VisionWall/KpiModal 기준)
  const det = d.visionAiDown ? [] : d.visionFeeds.filter((f) => f.status === 'ok' && !!f.detectType && f.verdict !== 'normal');
  const leak = det.filter((f) => f.detectType != null && LEAK_DETECTS.includes(f.detectType)).length;
  d.kpi.visionDetect = { total: det.length, leak, corrosion: det.length - leak };

  // 설비 위험 분포 = 등급별 실제 설비 수 (AnalysisModal riskFilter 드릴다운)
  d.riskDist = {
    normal: A.filter((a) => a.grade === 'normal').length,
    info: A.filter((a) => a.grade === 'info').length,
    watch: A.filter((a) => a.grade === 'watch').length,
    critical: A.filter((a) => a.grade === 'critical').length,
  };

  // 카메라 가동 현황 = 피드 상태에서 파생 (FreshnessBadge)
  d.freshness = { ...d.freshness, camTotal: d.visionFeeds.length, camOk: d.visionFeeds.filter((f) => f.status === 'ok').length };

  return d;
}

export function buildMaintenanceData(scenario: Scenario): MaintenanceData {
  if (scenario === 'apiOffline') return apiOfflineData();
  const d = base();
  switch (scenario) {
    case 'clear':
      // 위험 설비 없음: 등급·Health·이상 점수뿐 아니라 RUL 긴급도까지 완화해
      //   "30일 이내 정비 대상"·"RUL 관리" 등 파생 KPI도 위험 신호가 남지 않게 한다.
      d.assets = d.assets.map((a) => {
        const rul: Rul =
          a.rul.state === 'days'
            ? { state: 'days', days: Math.max(a.rul.days ?? 150, 150), detail: a.rul.detail ? { ...a.rul.detail, low: 130, high: 190, failureMode: a.rul.detail.failureMode, sufficient: true, confidence: a.rul.detail.confidence, computedAt: a.rul.detail.computedAt } : undefined }
            : a.rul.state === 'band'
            ? { state: 'band', band: '30~90일' }
            : a.rul;
        return { ...a, grade: 'normal', maintStatus: 'watch', health: Math.max(a.health, 82), anomalyScore: Math.min(a.anomalyScore, 15), fusion: undefined, rul };
      });
      d.alarms = [];
      d.topCauses = [];
      d.priorities = [];
      d.visionFeeds = d.visionFeeds.map((f) => ({ ...f, verdict: 'normal', detectType: undefined, detections: [] }));
      break;
    case 'empty':
      d.assets = []; d.alarms = []; d.priorities = []; d.schedule = []; d.tags = []; d.sensorTrend = []; d.topCauses = []; d.visionFeeds = [];
      // dataTags는 공장 전체 대표 집계라 배열 파생 대상이 아니므로 여기서 0 처리한다.
      d.kpi.dataTags = { total: 0, normal: 0, delay: 0, stopped: 0, fixed: 0, outOfRange: 0, interpolated: 0, badQuality: 0 };
      d.freshness = { lastData: '—', lastAi: '—', dcs: 'down', aiCore: 'down', visionAi: 'down', camOk: 0, camTotal: 0 };
      break;
    case 'rul7':
      // RUL 7일 이내: RHK-2를 CRITICAL로 승격하되 알람·우선순위도 함께 승격해 정합을 맞춘다.
      patchAsset(d, 'AS-204', { rul: { state: 'days', days: 6, detail: { low: 4, high: 9, confidence: 79, computedAt: '09:40', failureMode: '베어링 마모', sufficient: true } }, grade: 'critical', maintStatus: 'immediate', precursor: '진동 급증' });
      patchAlarm(d, 'AL-2229', { ts: 'critical', final: 'critical', status: 'new', assignee: undefined });
      patchPriority(d, 'RHK-2 Kiln Drive', { rank: 'P1', recommended: '2026-07-13', reason: 'RUL 6일 · CRITICAL 승격 · 중요도 A', status: 'waiting' });
      break;
    case 'rulBandOnly':
      // RUL 위험 구간만: 모든 관리 설비를 일 단위 → 구간 표기로 전환 (daily 0, banded 전량)
      patchAsset(d, 'AS-217', { rul: { state: 'band', band: '7일 이내' } });
      patchAsset(d, 'AS-CFB', { rul: { state: 'band', band: '30~90일' } });
      break;
    case 'rulInsufficient':
      // RUL 데이터 부족: 일 단위/구간이 모두 사라져 RUL 관리 설비 수가 급감한다.
      patchAsset(d, 'AS-217', { rul: { state: 'insufficient' }, qualityWarning: '최근 72시간 데이터가 부족해 이상 점수만 제공합니다.', dataQuality: 'insufficient' });
      patchAsset(d, 'AS-204', { rul: { state: 'analyzing' } });
      patchAsset(d, 'AS-CFB', { rul: { state: 'lowConfidence' } });
      break;
    case 'healthDrop':
      // Health 급락: DCA를 CRITICAL로 — 알람(퓨전)·우선순위도 승격.
      patchAsset(d, 'AS-DCA', { health: 34, grade: 'critical', maintStatus: 'immediate', anomalyScore: 62 });
      patchAlarm(d, 'AL-2224', { ts: 'critical', vision: 'critical', final: 'critical', status: 'new' });
      patchPriority(d, 'Dust Collector A', { rank: 'P1', recommended: '2026-07-13', reason: 'Health 34 급락 · CRITICAL · 즉시 점검', status: 'waiting' });
      break;
    case 'anomalySurge':
      // 이상 점수 급상승: RHK-2 CRITICAL — 알람(시계열 단독)·우선순위 동반 승격.
      patchAsset(d, 'AS-204', { anomalyScore: 86, grade: 'critical', maintStatus: 'immediate', precursor: '진동 급증' });
      patchAlarm(d, 'AL-2229', { ts: 'critical', final: 'critical', status: 'new', assignee: undefined });
      patchPriority(d, 'RHK-2 Kiln Drive', { rank: 'P1', recommended: '2026-07-13', reason: '이상 점수 86 급상승 · CRITICAL', status: 'waiting' });
      break;
    case 'tsCritical':
      // 시계열 단독 CRITICAL: 기본 V-217이 이미 시계열 단독 고신뢰 CRITICAL 사례 — 그대로 유지.
      break;
    case 'visionCritical':
      // Vision 단독 CRITICAL: 씰 누출 미스트를 Vision이 단독 감지 → 알람·피드·우선순위 동반.
      patchAsset(d, 'AS-CP1', {
        grade: 'critical', maintStatus: 'immediate', fusionState: 'visionOnly', anomalyScore: 66,
        fusion: { ts: 'info', vision: 'critical', final: 'critical', reason: '씰 부위 누출 미스트 고신뢰 감지 (급성 안전 패턴)', rule: '급성 안전 패턴(누출·미스트)은 Vision 단독으로 CRITICAL 승격' },
        vision: { camera: 'CAM-U01', status: 'ok', lastFrame: '1초 전', watchPoint: '펌프 씰 · 글랜드 패킹', detectType: '미스트', verdict: 'critical', confidence: 93, detections: [{ label: '누출 미스트', confidence: 93, x: 38, y: 42, w: 26, h: 24 }] },
      });
      patchFeed(d, 'VF-04', { verdict: 'critical', detectType: '미스트', confidence: 93, detections: [D('누출 미스트', 93, 38, 42, 26, 24)] });
      patchPriority(d, 'Coolant Pump 1', { rank: 'P1', recommended: '2026-07-13', reason: '씰 누출(미스트) Vision 단독 CRITICAL', status: 'waiting' });
      d.alarms = [{ id: 'AL-2240', time: '09:40', asset: 'Coolant Pump 1', failureMode: '씰 누출(미스트)', ts: 'info', vision: 'critical', final: 'critical', aiConfidence: 93, status: 'new', elapsedMin: 2 }, ...d.alarms];
      break;
    case 'fusionMatch':
      // 시계열+Vision 일치: DCA 차압 급상승 + 덕트 크랙 동시 감지 → 퓨전 CRITICAL.
      patchAsset(d, 'AS-DCA', {
        grade: 'critical', maintStatus: 'immediate', fusionState: 'match', anomalyScore: 79,
        fusion: { ts: 'critical', vision: 'critical', final: 'critical', reason: '차압 급상승 + 덕트 부식부 크랙 동시 감지 (동일 고장모드)', rule: '양 채널 동일 고장모드 동시 감지 — CRITICAL 승격' },
        vision: { camera: 'CAM-D08', status: 'ok', lastFrame: '1초 전', watchPoint: '집진기 외부 · 배출 덕트', detectType: '크랙', verdict: 'critical', confidence: 88, detections: [{ label: '크랙', confidence: 88, x: 52, y: 30, w: 28, h: 32 }] },
      });
      patchFeed(d, 'VF-02', { verdict: 'critical', detectType: '크랙', confidence: 88, detections: [D('크랙', 88, 52, 30, 28, 32)] });
      patchAlarm(d, 'AL-2224', { ts: 'critical', vision: 'critical', final: 'critical', status: 'new', failureMode: '필터 막힘·덕트 크랙' });
      patchPriority(d, 'Dust Collector A', { rank: 'P1', recommended: '2026-07-13', reason: '차압 급상승 + 덕트 크랙 퓨전 CRITICAL', status: 'waiting' });
      break;
    case 'fusionConflict':
      // 시계열·Vision 불일치: 시계열은 차압 상승, Vision은 이상 없음 → WATCH 유지·Vision 감지 해제.
      patchAsset(d, 'AS-DCA', {
        fusionState: 'lowSingle',
        fusion: { ts: 'watch', vision: 'normal', final: 'watch', reason: '차압 상승 감지 · Vision 외관 이상 없음 (판정 불일치)', rule: '채널 불일치 + 저신뢰 — WATCH 유지, 현장 확인 권고' },
        vision: { camera: 'CAM-D08', status: 'ok', lastFrame: '1초 전', watchPoint: '집진기 외부 · 배출 덕트', verdict: 'normal', confidence: 86, detections: [] },
      });
      patchFeed(d, 'VF-02', { verdict: 'normal', detectType: undefined, confidence: 86, detections: [] });
      patchAlarm(d, 'AL-2224', { vision: 'normal', failureMode: '차압 상승 (Vision 이상 없음)' });
      break;
    case 'mistLeak':
      // 누출 미스트: V-217 응답 지연 + 플랜지 누출 미스트 동시 → 퓨전 CRITICAL.
      patchAsset(d, 'AS-217', {
        fusionState: 'match',
        fusion: { ts: 'critical', vision: 'critical', final: 'critical', reason: '응답 지연 + 플랜지부 누출 미스트 동시 감지', rule: '급성 안전 패턴 + 양 채널 일치 — CRITICAL' },
        vision: { camera: 'CAM-U17', status: 'ok', lastFrame: '1초 전', watchPoint: '밸브 씰 · 플랜지 접합부', detectType: '미스트', verdict: 'critical', confidence: 92, detections: [{ label: '누출 미스트', confidence: 92, x: 30, y: 36, w: 30, h: 28 }] },
      });
      patchFeed(d, 'VF-01', { verdict: 'critical', detectType: '미스트', confidence: 92, detections: [D('누출 미스트', 92, 30, 36, 30, 28)] });
      patchAlarm(d, 'AL-2231', { vision: 'critical', failureMode: '밸브 응답 지연 + 플랜지 누출' });
      break;
    case 'corrosion':
      // 외관 부식: Crusher Fan B 커플링 변색을 Vision이 INFO로 감지 → INFO 알람 등록.
      patchAsset(d, 'AS-CFB', {
        grade: 'info', fusionState: 'visionOnly',
        fusion: { ts: 'normal', vision: 'info', final: 'info', reason: '커플링 주변 변색 감지 (점진적 진행)', rule: '점진적 부식·변색 — INFO 등록 후 추세 관찰' },
        vision: { camera: 'CAM-C02', status: 'ok', lastFrame: '2초 전', watchPoint: '벨트 · 커플링 외부', detectType: '변색', verdict: 'info', confidence: 81, detections: [{ label: '변색', confidence: 81, x: 44, y: 40, w: 20, h: 22 }] },
      });
      patchFeed(d, 'VF-03', { verdict: 'info', detectType: '변색', confidence: 81, detections: [D('변색', 81, 44, 40, 20, 22)] });
      d.alarms = [{ id: 'AL-2235', time: '09:20', asset: 'Crusher Fan B', failureMode: '외관 변색', ts: 'normal', vision: 'info', final: 'info', aiConfidence: 81, status: 'new', elapsedMin: 12 }, ...d.alarms];
      break;
    case 'cameraOffline':
      // 카메라 오프라인: 2개소 오프라인 (camOk는 파생) · 퓨전 판정 불가.
      patchAsset(d, 'AS-217', {
        fusionState: 'noVision',
        qualityWarning: '카메라 오프라인으로 퓨전 판정을 사용할 수 없습니다. 시계열 감시는 계속 진행 중입니다.',
        vision: { ...BASE_ASSETS[0].vision!, status: 'offline', lastFrame: '4분 전', verdict: 'normal', detections: [] },
      });
      d.visionFeeds = d.visionFeeds.map((f) => (f.id === 'VF-01' || f.id === 'VF-07' ? { ...f, status: 'offline', lastFrame: '4분 전', detections: [] } : f));
      break;
    case 'opcPartial':
      // OPC 일부 끊김: 합(정상+지연+중단...) = 총계 4120 유지.
      d.freshness = { ...d.freshness, dcs: 'delay' };
      d.tags = d.tags.map((t) => (t.asset === 'Coolant Pump 1' ? { ...t, status: 'stopped', lastRecv: '95초 전', qualityCode: 'BAD' } : t));
      d.kpi.dataTags = { total: 4120, normal: 4048, delay: 18, stopped: 42, fixed: 3, outOfRange: 1, interpolated: 6, badQuality: 2 };
      break;
    case 'tagStuck':
      d.tags = d.tags.map((t) => (t.tag === 'DP-118' || t.tag === 'TT-118' ? { ...t, status: 'fixed', qualityCode: 'UNCERTAIN' } : t));
      d.kpi.dataTags = { total: 4120, normal: 4063, delay: 24, stopped: 12, fixed: 12, outOfRange: 1, interpolated: 6, badQuality: 2 };
      patchAsset(d, 'AS-DCA', { qualityWarning: '차압 TAG 값 고정 감지 — Health·이상 점수 신뢰도가 낮습니다.', dataQuality: 'delayed' });
      break;
    case 'aiFault':
      d.aiCoreDown = true;
      d.freshness = { ...d.freshness, aiCore: 'down', lastAi: '09:12:04' };
      d.assets = d.assets.map((a) => ({ ...a, aiConfidence: 0 }));
      break;
    case 'visionFault':
      // Vision AI 장애: 퓨전 → 시계열 단독 전환 · Vision 이상 감지 KPI/뱃지 0으로 파생.
      d.visionAiDown = true;
      d.freshness = { ...d.freshness, visionAi: 'down' };
      d.assets = d.assets.map((a) => (a.vision ? { ...a, fusionState: 'noVision' as const, qualityWarning: 'Vision AI 장애 — 시계열 단독 판정으로 전환되었습니다.' } : a));
      break;
    case 'dataDelay':
      d.freshness = { ...d.freshness, dcs: 'delay', lastData: '09:40:02' };
      d.assets = d.assets.map((a) => ({ ...a, dataQuality: a.dataQuality === 'good' ? ('delayed' as const) : a.dataQuality }));
      break;
    case 'trustMode':
      d.trust = { ...d.trust, on: true };
      break;
    case 'onboarding':
      patchAsset(d, 'AS-CFB', { onboarding: '초기 학습 중', grade: 'normal', aiConfidence: 0 });
      patchAsset(d, 'AS-PR3', { onboarding: '임계값 보정 중' });
      break;
    case 'bulkAlarms': {
      // 대량 알람: 비-CRITICAL 알람만 대량 복제 → 긴급 알람 KPI(=1)와 리스트 정합 유지.
      const nonCritical = d.alarms.filter((a) => a.final !== 'critical');
      const bulk = Array.from({ length: 6 }, (_, k) => nonCritical.map((a, i) => ({ ...a, id: `${a.id}-B${k}${i}` }))).flat();
      d.alarms = [...d.alarms, ...bulk];
      break;
    }
    case 'normal':
    default:
      break;
  }
  // 모든 시나리오는 화면 필터 기준으로 KPI·riskDist·cam을 배열에서 재파생 → KPI↔리스트 정합 보장.
  return deriveConsistency(d);
}
