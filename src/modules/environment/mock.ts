/**
 * ============================================================================
 * 파일: src/modules/environment/mock.ts
 * 목적: 환경 관리 페이지 Mock 데이터 + 타입 + 시나리오 빌더
 * 설명:
 *   - 대기배출·집진기·배출구·환경설비 실시간 감시: 배출 농도(분진·SOx·NOx·HCl·
 *     VOC)·집진 차압을 실시간 측정하고, 기준 근접·초과를 사전 관리한다.
 *   - 프론트는 백엔드 통합 API로만 데이터를 받는다(직접 센서/CEMS/TMS/Vision 연결
 *     안 함). Mock 단계: 방송·연락·내보내기는 상태 표시/토스트만 한다.
 *   - 정합성 원칙: 측정값(measurements)·환경 이벤트(events)·방지시설(facilities)·
 *     센서(sensors) 배열을 단일 진실원본으로 두고, KPI·보조 숫자·집계를 파생 함수
 *     (deriveKpi/finalize)로 계산한다. base()와 모든 시나리오 끝에서 호출해
 *     KPI 카드 숫자 = KpiModal 목록 개수가 항상 일치하도록 한다.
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
  | 'new' | 'confirmed' | 'assigned' | 'fieldCheck' | 'acting'
  | 'normalized' | 'resolved' | 'closed' | 'falsePositive';
export const EVENT_STATUS: Record<EventStatus, { label: string; tone: string }> = {
  new: { label: '신규', tone: 'red' },
  confirmed: { label: '확인', tone: 'amber' },
  assigned: { label: '담당자 배정', tone: 'blue' },
  fieldCheck: { label: '현장 확인 중', tone: 'violet' },
  acting: { label: '조치 중', tone: 'violet' },
  normalized: { label: '정상화 확인', tone: 'green' },
  resolved: { label: '조치 완료', tone: 'green' },
  closed: { label: '종료', tone: 'neutral' },
  falsePositive: { label: '오탐', tone: 'neutral' },
};

/** 미처리로 집계되는 상태 (진행 중) */
export const OPEN_STATUS: EventStatus[] = ['new', 'confirmed', 'assigned', 'fieldCheck', 'acting'];

/** 측정 항목 (분진·SOx·NOx·HCl·VOC·집진 차압) */
export type MetricKey = 'dust' | 'sox' | 'nox' | 'hcl' | 'voc' | 'dp';
export const METRIC: Record<MetricKey, { label: string; short: string; unit: string; icon: string; tone: string; hint: string }> = {
  dust: { label: '분진(TSP)', short: '분진', unit: 'mg/m³', icon: 'wind', tone: 'amber', hint: 'TSP: 총먼지(Total Suspended Particles)' },
  sox: { label: 'SOx', short: 'SOx', unit: 'ppm', icon: 'flame', tone: 'red', hint: 'SOx: 황산화물' },
  nox: { label: 'NOx', short: 'NOx', unit: 'ppm', icon: 'flame', tone: 'amber', hint: 'NOx: 질소산화물' },
  hcl: { label: 'HCl', short: 'HCl', unit: 'ppm', icon: 'droplet', tone: 'violet', hint: 'HCl: 염화수소' },
  voc: { label: 'VOC', short: 'VOC', unit: 'ppm', icon: 'droplet', tone: 'blue', hint: 'VOC: 휘발성유기화합물' },
  dp: { label: '집진 차압', short: '차압', unit: 'mmAq', icon: 'gauge', tone: 'blue', hint: '집진 차압: 집진기 전후 압력차(mmAq). 필터 막힘 시 상승' },
};

/** 측정값 기준 대비 밴드 (정상<70% / 근접70~90% / 주의90~100% / 초과≥100%) */
export type Band = 'normal' | 'near' | 'caution' | 'exceed';
export const BAND: Record<Band, { label: string; tone: string }> = {
  normal: { label: '정상', tone: 'green' },
  near: { label: '근접', tone: 'amber' },
  caution: { label: '주의', tone: 'amber' },
  exceed: { label: '초과', tone: 'red' },
};

/** 센서·데이터 품질 상태 */
export type SensorState = 'ok' | 'delay' | 'down' | 'frozen' | 'outOfRange' | 'contaminated' | 'calExpired' | 'calibrating';
export const SENSOR_STATUS: Record<SensorState, { label: string; tone: string }> = {
  ok: { label: '정상', tone: 'green' },
  delay: { label: '수신 지연', tone: 'amber' },
  down: { label: '수신 중단', tone: 'red' },
  frozen: { label: '값 고정', tone: 'amber' },
  outOfRange: { label: '범위 초과', tone: 'red' },
  contaminated: { label: '센서 오염 의심', tone: 'amber' },
  calExpired: { label: '교정 만료', tone: 'amber' },
  calibrating: { label: '보정 중', tone: 'neutral' },
};

/** 데이터 수집 품질 3분류 (KPI 보조 정상/지연/이상) */
export function sensorQuality(s: SensorState): 'ok' | 'delay' | 'bad' {
  if (s === 'ok') return 'ok';
  if (s === 'delay') return 'delay';
  return 'bad';
}

/** 방지시설 종류 */
export type FacilityKind = 'dustCollector' | 'scrubber' | 'desulfur' | 'denox' | 'activatedCarbon' | 'bagFilter' | 'fan';
export const FACILITY_KIND: Record<FacilityKind, { label: string; icon: string }> = {
  dustCollector: { label: '집진기', icon: 'wind' },
  scrubber: { label: '스크러버', icon: 'droplet' },
  desulfur: { label: '탈황설비', icon: 'flame' },
  denox: { label: '탈질설비', icon: 'flame' },
  activatedCarbon: { label: '활성탄 흡착', icon: 'boxes' },
  bagFilter: { label: '백필터', icon: 'filter' },
  fan: { label: '배기팬', icon: 'fan' },
};

/** 방지시설 상태 */
export type FacilityState = 'ok' | 'dpHigh' | 'flowLow' | 'filterChange' | 'fanFault' | 'sensorFault' | 'inspecting' | 'stopped';
export const FACILITY_STATUS: Record<FacilityState, { label: string; tone: string }> = {
  ok: { label: '정상', tone: 'green' },
  dpHigh: { label: '차압 상승', tone: 'amber' },
  flowLow: { label: '유량 저하', tone: 'amber' },
  filterChange: { label: '필터 교체 권고', tone: 'amber' },
  fanFault: { label: '팬 이상', tone: 'red' },
  sensorFault: { label: '센서 이상', tone: 'amber' },
  inspecting: { label: '점검 중', tone: 'blue' },
  stopped: { label: '정지', tone: 'red' },
};

/** Vision 감지 유형 */
export type VisionKind = 'plume' | 'blackSmoke' | 'whiteHaze' | 'dustScatter' | 'mistLeak' | 'pipeLeak';
export const VISION_KIND: Record<VisionKind, { label: string; tone: string }> = {
  plume: { label: '굴뚝 plume 감지', tone: 'amber' },
  blackSmoke: { label: '검은 연기 감지', tone: 'red' },
  whiteHaze: { label: '흰 연무 감지', tone: 'blue' },
  dustScatter: { label: '분진 비산 감지', tone: 'amber' },
  mistLeak: { label: '미스트 누출 감지', tone: 'violet' },
  pipeLeak: { label: '배관 누출 감지', tone: 'red' },
};

/* ── 타입 ────────────────────────────────────────────────────────────────── */

/** 처리 이력 한 단계 */
export interface HistoryStep { time: string; label: string; by?: string }

/** 원인 후보 (순위·관련 센서·정상 대비 편차·Vision 증거) */
export interface CauseCandidate { rank: number; label: string; sensor: string; deviation: string; evidence?: string }

/** 실시간 배출 현황 측정값 (단일 진실원본: KPI 초과/근접 파생) */
export interface Measurement {
  id: string;
  point: string;        // 배출구 (예: 소성로 스택)
  process: string;      // 공정 (예: 소성)
  item: MetricKey;      // 측정 항목
  value: number;        // 현재값
  legalLimit: number;   // 법적 기준
  inhouseLimit: number; // 사내 기준 (법적보다 엄격)
  trend: number[];      // 최근 추세 스파크라인
  lastRecv: string;     // 마지막 수신
  sensorState: SensorState; // 센서 상태
  frozenValue?: boolean; // TMS/센서 중단 시 마지막 정상값 표시
}

/** AI 감지 박스 (% 단위) */
export interface DetBox { label: string; kind: VisionKind | 'area'; x: number; y: number; w: number; h: number }
export interface Roi { label: string; x: number; y: number; w: number; h: number }

/** 실시간 Vision AI 환경 감시 피드 */
export interface VisionFeed {
  id: string;
  camera: string;
  place: string;        // 설비·배출구 위치
  status: 'ok' | 'offline';
  lastFrame: string;
  eventId?: string;     // 연결된 진행 이벤트
  severity?: Severity;
  kind?: VisionKind;    // 감지 유형
  detail?: string;
  confidence?: number;
  boxes: DetBox[];
  roi?: Roi;
}

/** 즉시 확인 필요 환경 이벤트 */
export interface EnvEvent {
  id: string;
  time: string;
  point: string;        // 배출구·설비
  process: string;
  item: MetricKey;
  value: number;
  legalLimit: number;
  inhouseLimit: number;
  ratio: number;        // 기준(사내) 대비 %
  trendDir: 'up' | 'flat' | 'down';
  severity: Severity;
  dataQuality: 'good' | 'suspect' | 'bad'; // 데이터 신뢰도
  status: EventStatus;
  assignee?: string;
  elapsedMin: number;   // 미처리 경과(분)
  trend: number[];      // 상세 드로어 추세
  facilityId?: string;  // 관련 방지시설
  visionId?: string;    // 관련 Vision 피드
  sensorId?: string;    // 관련 센서
  causes: CauseCandidate[];
  recommend: string;    // 권장 조치
  lastRecv: string;
  clip: boolean;
  history: HistoryStep[];
}

/** 대기오염 방지시설 상태 */
export interface Facility {
  id: string;
  name: string;
  kind: FacilityKind;
  process: string;      // 연결 공정
  status: FacilityState;
  dp: number;           // 차압 mmAq
  flow: number;         // 유량 (m³/min)
  fanCurrent: number;   // 팬 전류 (A)
  filterHours: number;  // 필터 사용 시간 (h)
  filterLimit: number;  // 필터 권장 교체 시간 (h)
  nextInspect: string;  // 예상 점검일
  relatedPoint: string; // 관련 배출구
  alarm?: string;
}

/** 센서·데이터 품질 상태 */
export interface Sensor {
  id: string;
  name: string;
  item: MetricKey;
  value: number;
  lastRecv: string;
  interval: string;     // 수신 주기
  qualityCode: string;  // 품질 코드
  calValid: string;     // 교정 유효기간
  status: SensorState;
  note?: string;        // 데이터 품질 경고 문구
}

/** 배출 추세 (항목별 시계열 + 기준선) */
export interface MetricTrend {
  item: MetricKey;
  series: { t: string; value: number }[];
  legal: number;
  inhouse: number;
  warn: number;         // 경고선 (사내 기준의 90%)
  unit: string;
}

/** 반복 주의 배출구 */
export interface RepeatPoint {
  point: string;
  process: string;
  item: MetricKey;
  count30d: number;     // 최근 30일 근접·초과 건수
  maxValue: number;     // 최근 최고값
  maxRatio: number;     // 기준 대비 최고 %
  open: number;         // 미처리
  lastTime: string;
}

/** 주요 이상 원인 순위 */
export interface CauseRank { label: string; count: number }

/** KPI (measurements/facilities/sensors 배열에서 파생) */
export interface EnvKpi {
  exceed: { total: number; legal: number; inhouse: number };
  near: { total: number; sox: number; dp: number; etc: number };
  dust: { value: number; ratio: number; point: string; unit: string };
  sox: { value: number; ratio: number; point: string; unit: string };
  facility: { total: number; ok: number; warn: number };
  sensor: { total: number; ok: number; delay: number; bad: number };
}

export interface EnvData {
  ok: boolean;
  errorKind?: 'apiOffline';
  freshness: {
    lastRecv: string;
    sensor: 'ok' | 'delay' | 'down';
    tms: 'ok' | 'down';
    visionAi: 'ok' | 'delay' | 'down';
    camOk: number;
    camTotal: number;
  };
  kpi: EnvKpi;
  measurements: Measurement[];
  events: EnvEvent[];
  facilities: Facility[];
  sensors: Sensor[];
  visionFeeds: VisionFeed[];
  trends: MetricTrend[];
  repeatPoints: RepeatPoint[];
  byCause: CauseRank[];
  /** 환경 보고 요약 (일일/주간/월간) */
  report: { dailyEmission: string; weekExceed: number; weekNear: number; monthTrend: string; exceedHistory: number };
  visionDown: boolean;
  tmsDown: boolean;
}

/* ── 파생 헬퍼 ───────────────────────────────────────────────────────────── */

/** 적용 기준(엄격한 사내 기준) 대비 비율(%) */
export function ratioOf(m: { value: number; inhouseLimit: number }): number {
  return m.inhouseLimit > 0 ? Math.round((m.value / m.inhouseLimit) * 100) : 0;
}
/** 밴드 분류 (정상/근접/주의/초과) */
export function bandOf(m: Measurement): Band {
  const r = ratioOf(m);
  if (r >= 100) return 'exceed';
  if (r >= 90) return 'caution';
  if (r >= 70) return 'near';
  return 'normal';
}

/* ── 기본 데이터 ─────────────────────────────────────────────────────────── */

const H = (steps: [string, string, string?][]): HistoryStep[] =>
  steps.map(([time, label, by]) => ({ time, label, by }));

// 최근 추세 스파크라인용 시리즈 생성 (완만한 변동)
const sp = (base: number, arr: number[]): number[] => arr.map((d) => Math.max(0, Math.round((base + d) * 10) / 10));

/**
 * 실시간 배출 현황 측정값 — 단일 진실원본.
 * 정상 시나리오: 초과 0건, 근접(70~100%) 3건(SOx 1·차압 1·기타 1)으로 구성.
 */
const BASE_MEASUREMENTS: Measurement[] = [
  { id: 'M-01', point: '소성로 스택', process: '소성', item: 'sox', value: 38, legalLimit: 50, inhouseLimit: 45, trend: sp(36, [-2, 0, 1, -1, 2, 1, 0, 2]), lastRecv: '방금', sensorState: 'ok' },       // 84% 근접(SOx)
  { id: 'M-02', point: '소성로 스택', process: '소성', item: 'nox', value: 55, legalLimit: 80, inhouseLimit: 72, trend: sp(53, [-1, 0, 1, 2, 0, 1, 0, 1]), lastRecv: '방금', sensorState: 'ok' },        // 76% 근접→ 기타 아님(NOx)…
  { id: 'M-03', point: '소성로 스택', process: '소성', item: 'dust', value: 15.2, legalLimit: 30, inhouseLimit: 24, trend: sp(14, [0, 1, -1, 1, 0, 1, 0, 1]), lastRecv: '방금', sensorState: 'ok' },      // 63% 정상
  { id: 'M-04', point: '소성로 스택', process: '소성', item: 'hcl', value: 8.5, legalLimit: 20, inhouseLimit: 18, trend: sp(8, [0, 0, 1, -1, 0, 1, 0, 0]), lastRecv: '방금', sensorState: 'ok' },         // 47% 정상
  { id: 'M-05', point: '건조기 배출부', process: '건조', item: 'dust', value: 12.4, legalLimit: 30, inhouseLimit: 24, trend: sp(12, [0, 1, 0, -1, 1, 0, 1, 0]), lastRecv: '방금', sensorState: 'ok' },    // 52% 정상
  { id: 'M-06', point: '분쇄 집진 배출구', process: '분쇄', item: 'dust', value: 20.1, legalLimit: 30, inhouseLimit: 24, trend: sp(19, [0, 1, 1, 0, 1, -1, 1, 1]), lastRecv: '방금', sensorState: 'ok' }, // 84% 근접(기타=분진)
  { id: 'M-07', point: '집진기 A', process: '집진', item: 'dp', value: 168, legalLimit: 250, inhouseLimit: 200, trend: sp(160, [-4, 0, 4, 2, 0, 4, 2, 4]), lastRecv: '방금', sensorState: 'ok' },         // 84% 근접(차압)
  { id: 'M-08', point: '집진기 B', process: '집진', item: 'dp', value: 121, legalLimit: 250, inhouseLimit: 200, trend: sp(118, [-2, 0, 2, 1, 0, 2, 1, 2]), lastRecv: '방금', sensorState: 'ok' },         // 60% 정상
  { id: 'M-09', point: '보일러 스택', process: '유틸리티', item: 'sox', value: 24, legalLimit: 50, inhouseLimit: 45, trend: sp(23, [-1, 0, 1, 0, 1, 0, 1, 0]), lastRecv: '방금', sensorState: 'ok' },     // 53% 정상
  { id: 'M-10', point: '보일러 스택', process: '유틸리티', item: 'nox', value: 44, legalLimit: 80, inhouseLimit: 72, trend: sp(43, [-1, 0, 1, 1, 0, 1, 0, 1]), lastRecv: '방금', sensorState: 'ok' },     // 61% 정상
  { id: 'M-11', point: '스크러버 배출구', process: '탈황', item: 'sox', value: 21, legalLimit: 45, inhouseLimit: 40, trend: sp(20, [0, 1, 0, 1, 0, 1, 0, 0]), lastRecv: '방금', sensorState: 'ok' },      // 53% 정상
  { id: 'M-12', point: 'RTO 배출구', process: '소각', item: 'voc', value: 9.5, legalLimit: 25, inhouseLimit: 20, trend: sp(9, [0, 1, 0, -1, 1, 0, 1, 0]), lastRecv: '방금', sensorState: 'ok' },          // 48% 정상
];

/** 방지시설 — 정상 시나리오: 정상 6대 + 점검 권고 2대 */
const BASE_FACILITIES: Facility[] = [
  { id: 'F-DC-A', name: '집진기 A (백필터)', kind: 'dustCollector', process: '분쇄·소성', status: 'dpHigh', dp: 168, flow: 1180, fanCurrent: 42, filterHours: 6200, filterLimit: 8000, nextInspect: '2026-07-18', relatedPoint: '분쇄 집진 배출구', alarm: '차압 상승 추세 — 필터 상태 점검 권고' },
  { id: 'F-DC-B', name: '집진기 B (백필터)', kind: 'dustCollector', process: '건조', status: 'ok', dp: 121, flow: 1240, fanCurrent: 38, filterHours: 3100, filterLimit: 8000, nextInspect: '2026-08-05', relatedPoint: '건조기 배출부' },
  { id: 'F-SC-1', name: '스크러버 1호', kind: 'scrubber', process: '탈황', status: 'ok', dp: 96, flow: 940, fanCurrent: 33, filterHours: 0, filterLimit: 0, nextInspect: '2026-08-12', relatedPoint: '스크러버 배출구' },
  { id: 'F-DS-1', name: '탈황설비 (습식)', kind: 'desulfur', process: '소성', status: 'filterChange', dp: 110, flow: 1020, fanCurrent: 40, filterHours: 7600, filterLimit: 8000, nextInspect: '2026-07-15', relatedPoint: '소성로 스택', alarm: '흡수액 노후 — 약품 교체 권고' },
  { id: 'F-DN-1', name: '탈질설비 (SCR)', kind: 'denox', process: '소성', status: 'ok', dp: 88, flow: 1010, fanCurrent: 36, filterHours: 0, filterLimit: 0, nextInspect: '2026-08-20', relatedPoint: '소성로 스택' },
  { id: 'F-AC-1', name: '활성탄 흡착탑', kind: 'activatedCarbon', process: '소각', status: 'ok', dp: 74, flow: 720, fanCurrent: 28, filterHours: 4200, filterLimit: 9000, nextInspect: '2026-09-01', relatedPoint: 'RTO 배출구' },
  { id: 'F-BF-1', name: '백필터 (건조 라인)', kind: 'bagFilter', process: '건조', status: 'ok', dp: 102, flow: 880, fanCurrent: 31, filterHours: 5100, filterLimit: 8000, nextInspect: '2026-08-08', relatedPoint: '건조기 배출부' },
  { id: 'F-FN-1', name: '배기팬 (소성 라인)', kind: 'fan', process: '소성', status: 'ok', dp: 0, flow: 1320, fanCurrent: 44, filterHours: 0, filterLimit: 0, nextInspect: '2026-08-25', relatedPoint: '소성로 스택' },
];

/** 센서·데이터 품질 — 정상 시나리오: 정상 다수 + 지연 1 */
const BASE_SENSORS: Sensor[] = [
  { id: 'S-01', name: '소성로 SOx 분석기', item: 'sox', value: 38, lastRecv: '2초 전', interval: '5초', qualityCode: 'Q-OK', calValid: '2026-11-30', status: 'ok' },
  { id: 'S-02', name: '소성로 NOx 분석기', item: 'nox', value: 55, lastRecv: '2초 전', interval: '5초', qualityCode: 'Q-OK', calValid: '2026-11-30', status: 'ok' },
  { id: 'S-03', name: '소성로 분진계(TSP)', item: 'dust', value: 15.2, lastRecv: '2초 전', interval: '5초', qualityCode: 'Q-OK', calValid: '2026-10-15', status: 'ok' },
  { id: 'S-04', name: '소성로 HCl 분석기', item: 'hcl', value: 8.5, lastRecv: '3초 전', interval: '10초', qualityCode: 'Q-OK', calValid: '2026-12-20', status: 'ok' },
  { id: 'S-05', name: '건조기 분진계(TSP)', item: 'dust', value: 12.4, lastRecv: '2초 전', interval: '5초', qualityCode: 'Q-OK', calValid: '2026-10-15', status: 'ok' },
  { id: 'S-06', name: '분쇄 집진 분진계', item: 'dust', value: 20.1, lastRecv: '2초 전', interval: '5초', qualityCode: 'Q-OK', calValid: '2026-09-30', status: 'ok' },
  { id: 'S-07', name: '집진기 A 차압계', item: 'dp', value: 168, lastRecv: '2초 전', interval: '2초', qualityCode: 'Q-OK', calValid: '2027-01-10', status: 'ok' },
  { id: 'S-08', name: '집진기 B 차압계', item: 'dp', value: 121, lastRecv: '2초 전', interval: '2초', qualityCode: 'Q-OK', calValid: '2027-01-10', status: 'ok' },
  { id: 'S-09', name: '보일러 SOx 분석기', item: 'sox', value: 24, lastRecv: '2초 전', interval: '5초', qualityCode: 'Q-OK', calValid: '2026-11-05', status: 'ok' },
  { id: 'S-10', name: '보일러 NOx 분석기', item: 'nox', value: 44, lastRecv: '2초 전', interval: '5초', qualityCode: 'Q-OK', calValid: '2026-11-05', status: 'ok' },
  { id: 'S-11', name: '스크러버 SOx 분석기', item: 'sox', value: 21, lastRecv: '2초 전', interval: '5초', qualityCode: 'Q-OK', calValid: '2026-10-28', status: 'ok' },
  { id: 'S-12', name: 'RTO VOC 분석기', item: 'voc', value: 9.5, lastRecv: '14초 전', interval: '10초', qualityCode: 'Q-DLY', calValid: '2026-12-01', status: 'delay', note: 'VOC 센서 수신 지연 — 최근 14초간 갱신 없음' },
];

/** Vision AI 환경 감시 피드 — 배출구·설비 카메라 */
const BASE_FEEDS: VisionFeed[] = [
  { id: 'V-01', camera: 'CAM-STK-01', place: '소성로 스택 상부', status: 'ok', lastFrame: '1초 전', boxes: [] },
  { id: 'V-02', camera: 'CAM-STK-02', place: '보일러 스택 상부', status: 'ok', lastFrame: '1초 전', boxes: [] },
  { id: 'V-03', camera: 'CAM-DC-A', place: '집진기 A 배출구', status: 'ok', lastFrame: '2초 전', boxes: [] },
  { id: 'V-04', camera: 'CAM-GR-01', place: '분쇄 집진 배출구', status: 'ok', lastFrame: '2초 전', boxes: [] },
  { id: 'V-05', camera: 'CAM-SC-01', place: '스크러버 배출구', status: 'ok', lastFrame: '1초 전', boxes: [] },
  { id: 'V-06', camera: 'CAM-DR-01', place: '건조기 배출부', status: 'ok', lastFrame: '2초 전', boxes: [] },
  { id: 'V-07', camera: 'CAM-RTO-01', place: 'RTO 배출구', status: 'ok', lastFrame: '1초 전', boxes: [] },
  { id: 'V-08', camera: 'CAM-PIPE-1', place: '탈황 배관 라인', status: 'ok', lastFrame: '3초 전', boxes: [] },
  { id: 'V-09', camera: 'CAM-YARD-1', place: '원료 야적장', status: 'ok', lastFrame: '2초 전', boxes: [] },
  { id: 'V-10', camera: 'CAM-STK-03', place: '소성로 스택 하부', status: 'ok', lastFrame: '1초 전', boxes: [] },
  { id: 'V-11', camera: 'CAM-DC-B', place: '집진기 B 배출구', status: 'ok', lastFrame: '2초 전', boxes: [] },
  { id: 'V-12', camera: 'CAM-DUCT-1', place: '탈질 덕트 라인', status: 'offline', lastFrame: '5분 전', boxes: [] },
];

/** 반복 주의 배출구 (최근 30일) */
const BASE_REPEAT: RepeatPoint[] = [
  { point: '소성로 스택', process: '소성', item: 'sox', count30d: 14, maxValue: 47, maxRatio: 104, open: 0, lastTime: '09:20' },
  { point: '분쇄 집진 배출구', process: '분쇄', item: 'dust', count30d: 9, maxValue: 23.5, maxRatio: 98, open: 0, lastTime: '08:50' },
  { point: '집진기 A', process: '집진', item: 'dp', count30d: 7, maxValue: 192, maxRatio: 96, open: 0, lastTime: '09:05' },
  { point: '보일러 스택', process: '유틸리티', item: 'nox', count30d: 4, maxValue: 63, maxRatio: 88, open: 0, lastTime: '07:40' },
];

/** 배출 추세 (항목별 시계열 + 기준선) */
function trendSeries(base: number, amp: number, spike?: number): { t: string; value: number }[] {
  const hrs = ['03시', '04시', '05시', '06시', '07시', '08시', '09시', '현재'];
  return hrs.map((t, i) => {
    let v = base + Math.sin(i * 0.9) * amp;
    if (spike != null && i >= 6) v = base + spike * (i - 5);
    return { t, value: Math.round(v * 10) / 10 };
  });
}
function baseTrends(): MetricTrend[] {
  return [
    { item: 'dust', unit: 'mg/m³', legal: 30, inhouse: 24, warn: 21.6, series: trendSeries(16, 2) },
    { item: 'sox', unit: 'ppm', legal: 50, inhouse: 45, warn: 40.5, series: trendSeries(36, 3) },
    { item: 'nox', unit: 'ppm', legal: 80, inhouse: 72, warn: 64.8, series: trendSeries(52, 4) },
    { item: 'hcl', unit: 'ppm', legal: 20, inhouse: 18, warn: 16.2, series: trendSeries(8, 1.5) },
    { item: 'voc', unit: 'ppm', legal: 25, inhouse: 20, warn: 18, series: trendSeries(9, 1.5) },
    { item: 'dp', unit: 'mmAq', legal: 250, inhouse: 200, warn: 180, series: trendSeries(160, 6) },
  ];
}

/* ── 이벤트 생성기 ───────────────────────────────────────────────────────── */

interface EvSeed {
  id: string; time: string; point: string; process: string; item: MetricKey;
  value: number; legal: number; inhouse: number; severity: Severity; status: EventStatus;
  assignee?: string; elapsedMin?: number; trendDir?: 'up' | 'flat' | 'down';
  dataQuality?: 'good' | 'suspect' | 'bad'; facilityId?: string; visionId?: string; sensorId?: string;
  causes?: CauseCandidate[]; recommend?: string;
}

const CAUSE_POOL: Record<MetricKey, CauseCandidate[]> = {
  sox: [
    { rank: 1, label: '원료 황분 상승', sensor: 'S-01 소성로 SOx', deviation: '정상 대비 +34%', evidence: 'Vision plume 색상 변화' },
    { rank: 2, label: '탈황 효율 저하', sensor: 'F-DS-1 탈황설비', deviation: '흡수액 pH 하락' },
    { rank: 3, label: '연소 조건 변화', sensor: 'S-02 소성로 NOx', deviation: '연소 온도 +2%' },
  ],
  dust: [
    { rank: 1, label: '집진 필터 노후', sensor: 'S-07 집진기 A 차압', deviation: '차압 정상 대비 +18%', evidence: 'Vision 분진 비산' },
    { rank: 2, label: '탈진 주기 지연', sensor: 'F-DC-A 집진기', deviation: '탈진 간격 초과' },
    { rank: 3, label: '원료 수분 저하', sensor: 'S-06 분진계', deviation: '분진 +22%' },
  ],
  dp: [
    { rank: 1, label: '필터 막힘(차압 상승)', sensor: 'S-07 집진기 A 차압', deviation: '정상 대비 +20%' },
    { rank: 2, label: '탈진 밸브 이상', sensor: 'F-DC-A 집진기', deviation: '탈진 압력 저하' },
    { rank: 3, label: '유량 저하', sensor: 'F-FN-1 배기팬', deviation: '팬 전류 -6%' },
  ],
  nox: [
    { rank: 1, label: '연소 온도 상승', sensor: 'S-02 소성로 NOx', deviation: '정상 대비 +19%' },
    { rank: 2, label: '탈질 촉매 저하', sensor: 'F-DN-1 탈질설비', deviation: '암모니아 주입 편차' },
    { rank: 3, label: '공기비 변화', sensor: 'S-10 보일러 NOx', deviation: '산소 농도 변동' },
  ],
  hcl: [
    { rank: 1, label: '원료 염소 함량 상승', sensor: 'S-04 소성로 HCl', deviation: '정상 대비 +28%' },
    { rank: 2, label: '흡수 효율 저하', sensor: 'F-SC-1 스크러버', deviation: '약품 주입 부족' },
  ],
  voc: [
    { rank: 1, label: '활성탄 흡착 포화', sensor: 'S-12 RTO VOC', deviation: '정상 대비 +31%' },
    { rank: 2, label: '연소 효율 저하', sensor: 'F-AC-1 활성탄', deviation: 'RTO 온도 하락' },
  ],
};

const RECOMMEND: Record<MetricKey, string> = {
  sox: '탈황설비 흡수액 상태·원료 황분 확인 후 소성 조건 조정 검토',
  dust: '집진기 차압·탈진 상태 점검, 필요 시 백필터 교체 검토',
  dp: '집진기 탈진 주기 점검 및 필터 상태 확인',
  nox: '탈질설비 촉매·암모니아 주입량 점검, 연소 온도 확인',
  hcl: '스크러버 약품 주입량 점검 및 원료 염소 함량 확인',
  voc: '활성탄 흡착탑 포화 여부 점검 및 RTO 연소 온도 확인',
};

function mkEvent(s: EvSeed): EnvEvent {
  const ratio = Math.round((s.value / s.inhouse) * 100);
  const open = OPEN_STATUS.includes(s.status);
  const last = s.status === 'falsePositive' ? '오탐 등록'
    : s.status === 'closed' ? '종료'
    : s.status === 'normalized' ? '정상화 확인' : '조치 완료';
  const history = open
    ? H([[s.time, '최초 감지 (기준 대비 ' + ratio + '%)'], [s.time, '관제 확인', '환경관제']])
    : H([[s.time, '최초 감지 (기준 대비 ' + ratio + '%)'], [s.time, '관제 확인', '환경관제'], [s.time, last, s.assignee ?? '환경관제']]);
  return {
    id: s.id, time: s.time, point: s.point, process: s.process, item: s.item,
    value: s.value, legalLimit: s.legal, inhouseLimit: s.inhouse, ratio,
    trendDir: s.trendDir ?? (ratio >= 90 ? 'up' : 'flat'),
    severity: s.severity, dataQuality: s.dataQuality ?? 'good', status: s.status,
    assignee: s.assignee, elapsedMin: open ? (s.elapsedMin ?? 6) : 0,
    trend: sp(s.value - 4, [-3, -1, 0, 1, 2, 3, 3, 4]),
    facilityId: s.facilityId, visionId: s.visionId, sensorId: s.sensorId,
    causes: s.causes ?? CAUSE_POOL[s.item].map((c) => ({ ...c })),
    recommend: s.recommend ?? RECOMMEND[s.item],
    lastRecv: '방금', clip: true, history,
  };
}

/** 정상 시나리오 기본 환경 이벤트 (미처리 3 + 처리 완료 5) */
function baseEvents(): EnvEvent[] {
  return [
    // 미처리 (진행 중)
    mkEvent({ id: 'EV-4101', time: '09:20', point: '소성로 스택', process: '소성', item: 'sox', value: 38, legal: 50, inhouse: 45, severity: 'warn', status: 'confirmed', assignee: '이환경', elapsedMin: 12, trendDir: 'up', facilityId: 'F-DS-1', sensorId: 'S-01' }),
    mkEvent({ id: 'EV-4102', time: '09:05', point: '집진기 A', process: '집진', item: 'dp', value: 168, legal: 250, inhouse: 200, severity: 'watch', status: 'new', elapsedMin: 6, trendDir: 'up', facilityId: 'F-DC-A', sensorId: 'S-07' }),
    mkEvent({ id: 'EV-4103', time: '08:50', point: '분쇄 집진 배출구', process: '분쇄', item: 'dust', value: 20.1, legal: 30, inhouse: 24, severity: 'watch', status: 'assigned', assignee: '박설비', elapsedMin: 18, trendDir: 'flat', facilityId: 'F-DC-A', sensorId: 'S-06' }),
    // 처리 완료
    mkEvent({ id: 'EV-4095', time: '07:40', point: '보일러 스택', process: '유틸리티', item: 'nox', value: 63, legal: 80, inhouse: 72, severity: 'watch', status: 'resolved', assignee: '이환경' }),
    mkEvent({ id: 'EV-4088', time: '06:55', point: '소성로 스택', process: '소성', item: 'sox', value: 44, legal: 50, inhouse: 45, severity: 'warn', status: 'normalized', assignee: '이환경' }),
    mkEvent({ id: 'EV-4081', time: '06:10', point: '집진기 A', process: '집진', item: 'dp', value: 185, legal: 250, inhouse: 200, severity: 'watch', status: 'resolved', assignee: '박설비' }),
    mkEvent({ id: 'EV-4074', time: '05:30', point: '분쇄 집진 배출구', process: '분쇄', item: 'dust', value: 22.4, legal: 30, inhouse: 24, severity: 'watch', status: 'closed', assignee: '박설비' }),
    mkEvent({ id: 'EV-4066', time: '04:45', point: 'RTO 배출구', process: '소각', item: 'voc', value: 12, legal: 25, inhouse: 20, severity: 'info', status: 'falsePositive' }),
  ];
}

/* ── 시나리오 ────────────────────────────────────────────────────────────── */

export type Scenario =
  | 'normal' | 'clear' | 'soxNear' | 'soxExceed' | 'dustSurge' | 'noxUp'
  | 'dpHigh' | 'filterChange' | 'sensorDelay' | 'sensorFrozen' | 'calExpired'
  | 'visionDust' | 'visionSmoke' | 'visionMist' | 'cameraOffline' | 'visionFault'
  | 'tmsDown' | 'dataDelay' | 'bulk' | 'empty' | 'apiOffline';

export const SCENARIOS: { id: Scenario; label: string }[] = [
  { id: 'normal', label: '정상 운영' },
  { id: 'clear', label: '기준 초과 없음' },
  { id: 'soxNear', label: 'SOx 기준 근접' },
  { id: 'soxExceed', label: 'SOx 기준 초과' },
  { id: 'dustSurge', label: '분진 급상승' },
  { id: 'noxUp', label: 'NOx 상승' },
  { id: 'dpHigh', label: '집진기 차압 상승' },
  { id: 'filterChange', label: '필터 교체 필요' },
  { id: 'sensorDelay', label: '센서 수신 지연' },
  { id: 'sensorFrozen', label: '센서 값 고정' },
  { id: 'calExpired', label: '센서 교정 만료' },
  { id: 'visionDust', label: 'Vision 분진 비산' },
  { id: 'visionSmoke', label: 'Vision 검은 연기' },
  { id: 'visionMist', label: 'Vision 미스트 누출' },
  { id: 'cameraOffline', label: '카메라 오프라인' },
  { id: 'visionFault', label: 'Vision AI 장애' },
  { id: 'tmsDown', label: 'TMS 연결 끊김' },
  { id: 'dataDelay', label: '데이터 지연' },
  { id: 'bulk', label: '대량 환경 이벤트' },
  { id: 'empty', label: '빈 데이터' },
  { id: 'apiOffline', label: 'API 장애' },
];

/* ── 파생 지표 (KPI·집계) ────────────────────────────────────────────────────
 * measurements/facilities/sensors 배열을 단일 진실원본으로 삼아 KPI를 파생한다.
 * KpiModal의 각 카드 필터 술어와 아래 파생 술어를 1:1 동일하게 맞춘다.
 *   · 기준 초과 = measurements: ratio>=100 (value>=inhouse)   보조: 법적/사내 초과 = 총계
 *   · 기준 근접 = measurements: 70<=ratio<100                 보조: SOx/차압/기타 = 총계
 *   · 방지시설  = facilities                                   보조: 정상/점검권고 = 총계
 *   · 데이터수집 = sensors                                     보조: 정상/지연/이상 = 총계
 *   · 분진/SOx  = 대표 측정값(최고 비율) — 리스트 1:1 매칭 제외(추세/현황으로 연결) */
function deriveKpi(d: EnvData): EnvKpi {
  const ms = d.measurements;
  const exceed = ms.filter((m) => bandOf(m) === 'exceed');
  const legal = exceed.filter((m) => m.value >= m.legalLimit).length;
  const near = ms.filter((m) => { const b = bandOf(m); return b === 'near' || b === 'caution'; });
  const nearSox = near.filter((m) => m.item === 'sox').length;
  const nearDp = near.filter((m) => m.item === 'dp').length;

  // 대표 분진/SOx = 해당 항목 중 기준 대비 비율이 가장 높은 측정값
  const rep = (item: MetricKey) => {
    const list = ms.filter((m) => m.item === item);
    if (list.length === 0) return { value: 0, ratio: 0, point: '—', unit: METRIC[item].unit };
    const top = list.reduce((a, b) => (ratioOf(b) > ratioOf(a) ? b : a));
    return { value: top.value, ratio: ratioOf(top), point: top.point, unit: METRIC[item].unit };
  };

  const fOk = d.facilities.filter((f) => f.status === 'ok').length;
  const sOk = d.sensors.filter((s) => sensorQuality(s.status) === 'ok').length;
  const sDelay = d.sensors.filter((s) => sensorQuality(s.status) === 'delay').length;

  return {
    exceed: { total: exceed.length, legal, inhouse: exceed.length - legal },
    near: { total: near.length, sox: nearSox, dp: nearDp, etc: near.length - nearSox - nearDp },
    dust: rep('dust'),
    sox: rep('sox'),
    facility: { total: d.facilities.length, ok: fOk, warn: d.facilities.length - fOk },
    sensor: { total: d.sensors.length, ok: sOk, delay: sDelay, bad: d.sensors.length - sOk - sDelay },
  };
}

/** 파생 지표를 일괄 재계산한다. base()와 각 시나리오 변경 끝에서 호출한다. */
function finalize(d: EnvData): EnvData {
  d.kpi = deriveKpi(d);
  // 반복 주의 배출구 미처리 수 = 해당 배출구+항목의 미처리 이벤트 수
  d.repeatPoints = d.repeatPoints.map((r) => ({
    ...r,
    open: d.events.filter((e) => e.point === r.point && e.item === r.item && OPEN_STATUS.includes(e.status)).length,
  }));
  // 주요 이상 원인 순위 = 미처리 이벤트의 1순위 원인 라벨 빈도
  const cc = new Map<string, number>();
  d.events.filter((e) => OPEN_STATUS.includes(e.status)).forEach((e) => {
    const label = e.causes[0]?.label ?? '기타';
    cc.set(label, (cc.get(label) ?? 0) + 1);
  });
  d.byCause = [...cc.entries()].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count);
  return d;
}

function base(): EnvData {
  const d: EnvData = {
    ok: true,
    freshness: { lastRecv: '09:42:18', sensor: 'ok', tms: 'ok', visionAi: 'ok', camOk: 11, camTotal: 12 },
    kpi: {
      exceed: { total: 0, legal: 0, inhouse: 0 },
      near: { total: 0, sox: 0, dp: 0, etc: 0 },
      dust: { value: 0, ratio: 0, point: '—', unit: 'mg/m³' },
      sox: { value: 0, ratio: 0, point: '—', unit: 'ppm' },
      facility: { total: 0, ok: 0, warn: 0 },
      sensor: { total: 0, ok: 0, delay: 0, bad: 0 },
    },
    measurements: BASE_MEASUREMENTS.map((m) => ({ ...m, trend: [...m.trend] })),
    events: baseEvents(),
    facilities: BASE_FACILITIES.map((f) => ({ ...f })),
    sensors: BASE_SENSORS.map((s) => ({ ...s })),
    visionFeeds: BASE_FEEDS.map((f) => ({ ...f, boxes: [...f.boxes] })),
    trends: baseTrends(),
    repeatPoints: BASE_REPEAT.map((r) => ({ ...r })),
    byCause: [],
    report: { dailyEmission: 'SOx 0.42t · 분진 0.11t · NOx 0.55t', weekExceed: 1, weekNear: 12, monthTrend: '전월 대비 -6%', exceedHistory: 3 },
    visionDown: false,
    tmsDown: false,
  };
  return finalize(d);
}

export function apiOfflineData(): EnvData {
  const d = base();
  d.ok = false;
  d.errorKind = 'apiOffline';
  return d;
}

/** 측정값을 항목·배출구로 찾아 값·센서 상태를 바꾼다 (시나리오용) */
function patchMeasure(d: EnvData, id: string, patch: Partial<Measurement>): void {
  d.measurements = d.measurements.map((m) => (m.id === id ? { ...m, ...patch } : m));
}

export function buildEnvData(scenario: Scenario): EnvData {
  if (scenario === 'apiOffline') return apiOfflineData();
  const d = base();

  switch (scenario) {
    case 'clear':
      // 근접·초과 측정값을 모두 정상 범위로 낮추고, 미처리 이벤트 제거
      d.measurements = d.measurements.map((m) => (ratioOf(m) >= 70 ? { ...m, value: Math.round(m.inhouseLimit * 0.55 * 10) / 10 } : m));
      d.events = d.events.filter((e) => !OPEN_STATUS.includes(e.status));
      d.facilities = d.facilities.map((f) => (f.status === 'ok' ? f : { ...f, status: 'ok', alarm: undefined }));
      break;

    case 'soxNear':
      // 소성로 SOx를 사내 기준 근접(약 96%)으로 상승 → 근접 KPI·이벤트 강조
      patchMeasure(d, 'M-01', { value: 43, trend: sp(38, [0, 1, 2, 2, 3, 4, 4, 5]) });
      d.events = [
        mkEvent({ id: 'EV-4210', time: '09:38', point: '소성로 스택', process: '소성', item: 'sox', value: 43, legal: 50, inhouse: 45, severity: 'warn', status: 'new', elapsedMin: 3, trendDir: 'up', facilityId: 'F-DS-1', sensorId: 'S-01', visionId: 'V-01' }),
        ...d.events,
      ];
      d.repeatPoints = d.repeatPoints.map((r) => (r.point === '소성로 스택' && r.item === 'sox' ? { ...r, lastTime: '09:38', maxValue: 47, maxRatio: 96 } : r));
      break;

    case 'soxExceed': {
      // 소성로 SOx 사내·법적 기준 초과 (54ppm) → 긴급 배너·초과 KPI
      patchMeasure(d, 'M-01', { value: 54, trend: sp(40, [0, 2, 3, 5, 7, 9, 11, 14]) });
      const ev = mkEvent({ id: 'EV-4220', time: '09:40', point: '소성로 스택', process: '소성', item: 'sox', value: 54, legal: 50, inhouse: 45, severity: 'urgent', status: 'new', elapsedMin: 2, trendDir: 'up', facilityId: 'F-DS-1', sensorId: 'S-01', visionId: 'V-01' });
      d.events = [ev, ...d.events];
      d.facilities = d.facilities.map((f) => (f.id === 'F-DS-1' ? { ...f, status: 'filterChange', alarm: '탈황 효율 저하 의심 — SOx 초과, 흡수액 점검 필요' } : f));
      d.visionFeeds = d.visionFeeds.map((f) => (f.id === 'V-01' ? { ...f, eventId: 'EV-4220', severity: 'urgent', kind: 'plume', detail: '굴뚝 plume 색상 변화', confidence: 88, boxes: [{ label: '배출 plume', kind: 'plume', x: 40, y: 12, w: 26, h: 40 }], roi: { label: '소성로 스택 배출구', x: 34, y: 8, w: 38, h: 54 } } : f));
      break;
    }

    case 'dustSurge': {
      // 분쇄 집진 분진 급상승 (초과) + 집진기 차압 상승
      patchMeasure(d, 'M-06', { value: 27.5, trend: sp(19, [0, 1, 3, 5, 7, 9, 10, 12]) });
      patchMeasure(d, 'M-07', { value: 196, trend: sp(165, [-2, 2, 6, 10, 14, 18, 22, 26]) });
      const ev = mkEvent({ id: 'EV-4230', time: '09:39', point: '분쇄 집진 배출구', process: '분쇄', item: 'dust', value: 27.5, legal: 30, inhouse: 24, severity: 'urgent', status: 'new', elapsedMin: 2, trendDir: 'up', facilityId: 'F-DC-A', sensorId: 'S-06', visionId: 'V-04' });
      d.events = [ev, ...d.events];
      d.facilities = d.facilities.map((f) => (f.id === 'F-DC-A' ? { ...f, status: 'filterChange', dp: 196, alarm: '차압 급상승 · 분진 상승 — 백필터 교체 검토' } : f));
      d.visionFeeds = d.visionFeeds.map((f) => (f.id === 'V-04' ? { ...f, eventId: 'EV-4230', severity: 'urgent', kind: 'dustScatter', detail: '분진 비산 감지', confidence: 90, boxes: [{ label: '분진 비산', kind: 'dustScatter', x: 30, y: 30, w: 44, h: 40 }] } : f));
      break;
    }

    case 'noxUp':
      // 소성로 NOx 근접 상승
      patchMeasure(d, 'M-02', { value: 68, trend: sp(54, [0, 2, 3, 5, 7, 9, 11, 13]) });
      d.events = [
        mkEvent({ id: 'EV-4240', time: '09:36', point: '소성로 스택', process: '소성', item: 'nox', value: 68, legal: 80, inhouse: 72, severity: 'warn', status: 'new', elapsedMin: 4, trendDir: 'up', facilityId: 'F-DN-1', sensorId: 'S-02' }),
        ...d.events,
      ];
      break;

    case 'dpHigh':
      // 집진기 A 차압 상승 (근접) — 설비 상태 이상
      patchMeasure(d, 'M-07', { value: 192, trend: sp(165, [-2, 2, 5, 8, 12, 16, 20, 24]) });
      d.facilities = d.facilities.map((f) => (f.id === 'F-DC-A' ? { ...f, status: 'dpHigh', dp: 192, alarm: '차압 상승 지속 — 탈진 상태·필터 점검 권고' } : f));
      d.events = [
        mkEvent({ id: 'EV-4250', time: '09:34', point: '집진기 A', process: '집진', item: 'dp', value: 192, legal: 250, inhouse: 200, severity: 'warn', status: 'new', elapsedMin: 5, trendDir: 'up', facilityId: 'F-DC-A', sensorId: 'S-07' }),
        ...d.events,
      ];
      break;

    case 'filterChange':
      // 백필터 사용 시간 초과 → 교체 권고 설비 다수
      d.facilities = d.facilities.map((f) =>
        f.id === 'F-DC-A' ? { ...f, status: 'filterChange', filterHours: 7980, alarm: '필터 사용 시간 임계 도달(7,980/8,000h) — 교체 필요' }
        : f.id === 'F-BF-1' ? { ...f, status: 'filterChange', filterHours: 7850, alarm: '필터 사용 시간 임계 근접 — 교체 계획 수립' }
        : f,
      );
      break;

    case 'sensorDelay':
      // 다수 센서 수신 지연 + 관련 측정값 지연 표시
      d.freshness = { ...d.freshness, sensor: 'delay' };
      d.sensors = d.sensors.map((s) => (['S-01', 'S-03', 'S-07'].includes(s.id) ? { ...s, status: 'delay', lastRecv: '22초 전', qualityCode: 'Q-DLY', note: `${s.name} 수신 지연 — 22초간 갱신 없음` } : s));
      d.measurements = d.measurements.map((m) => (['M-01', 'M-03', 'M-07'].includes(m.id) ? { ...m, sensorState: 'delay', lastRecv: '22초 전' } : m));
      break;

    case 'sensorFrozen':
      // SOx 센서 값 고정 (동일값 유지) — 데이터 품질 경고
      d.sensors = d.sensors.map((s) => (s.id === 'S-01' ? { ...s, status: 'frozen', qualityCode: 'Q-FRZ', note: 'SOx 센서 8분간 동일값(38) 유지 — 값 고정 의심' } : s));
      d.measurements = d.measurements.map((m) => (m.id === 'M-01' ? { ...m, sensorState: 'frozen' } : m));
      d.events = [
        mkEvent({ id: 'EV-4260', time: '09:30', point: '소성로 스택', process: '소성', item: 'sox', value: 38, legal: 50, inhouse: 45, severity: 'watch', status: 'new', elapsedMin: 8, dataQuality: 'suspect', sensorId: 'S-01', recommend: 'SOx 센서 값 고정 여부 현장 확인 — 측정값 신뢰도 낮음' }),
        ...d.events,
      ];
      break;

    case 'calExpired':
      // 센서 교정 만료
      d.sensors = d.sensors.map((s) => (['S-03', 'S-06'].includes(s.id) ? { ...s, status: 'calExpired', calValid: '2026-06-30', qualityCode: 'Q-CAL', note: `${s.name} 교정 유효기간 만료(2026-06-30) — 재교정 필요` } : s));
      break;

    case 'visionDust':
      d.visionFeeds = d.visionFeeds.map((f) => (f.id === 'V-04' ? { ...f, severity: 'warn', kind: 'dustScatter', detail: '분진 비산 감지', confidence: 86, boxes: [{ label: '분진 비산', kind: 'dustScatter', x: 28, y: 34, w: 46, h: 38 }] } : f));
      break;

    case 'visionSmoke':
      d.visionFeeds = d.visionFeeds.map((f) => (f.id === 'V-01' ? { ...f, severity: 'urgent', kind: 'blackSmoke', detail: '검은 연기 감지', confidence: 92, boxes: [{ label: '검은 연기', kind: 'blackSmoke', x: 38, y: 8, w: 30, h: 46 }], roi: { label: '소성로 스택 배출구', x: 34, y: 6, w: 38, h: 56 } } : f));
      break;

    case 'visionMist':
      d.visionFeeds = d.visionFeeds.map((f) => (f.id === 'V-08' ? { ...f, severity: 'warn', kind: 'mistLeak', detail: '미스트 누출 감지', confidence: 84, boxes: [{ label: '미스트 누출', kind: 'mistLeak', x: 24, y: 40, w: 40, h: 34 }] } : f));
      break;

    case 'cameraOffline':
      // 일부 카메라 오프라인 (부분 장애: 해당 위치만 감시 제한)
      d.freshness = { ...d.freshness, camOk: 9, camTotal: 12 };
      d.visionFeeds = d.visionFeeds.map((f) => (['V-03', 'V-06'].includes(f.id) ? { ...f, status: 'offline', lastFrame: '4분 전', boxes: [], severity: undefined, kind: undefined, detail: undefined } : f));
      break;

    case 'visionFault':
      // Vision AI 장애: 센서 수치는 정상, 영상 분석(박스·ROI)만 비활성
      d.visionDown = true;
      d.freshness = { ...d.freshness, visionAi: 'down' };
      break;

    case 'tmsDown':
      // TMS 연결 끊김: 굴뚝 자동측정 항목이 마지막 정상값 + 수신 중단으로 표시
      d.tmsDown = true;
      d.freshness = { ...d.freshness, tms: 'down' };
      d.measurements = d.measurements.map((m) => (['M-01', 'M-02', 'M-03', 'M-04'].includes(m.id) ? { ...m, sensorState: 'down', lastRecv: '6분 전', frozenValue: true } : m));
      d.sensors = d.sensors.map((s) => (['S-01', 'S-02', 'S-03', 'S-04'].includes(s.id) ? { ...s, status: 'down', lastRecv: '6분 전', qualityCode: 'Q-NDA', note: `${s.name} TMS 수신 중단 — 마지막 정상값 표시` } : s));
      break;

    case 'dataDelay':
      // 전체 데이터 지연 (수신 지연)
      d.freshness = { ...d.freshness, sensor: 'delay', lastRecv: '09:41:02 (지연)' };
      d.measurements = d.measurements.map((m) => ({ ...m, sensorState: m.sensorState === 'ok' ? 'delay' : m.sensorState, lastRecv: '18초 전' }));
      d.sensors = d.sensors.map((s) => ({ ...s, status: s.status === 'ok' ? 'delay' : s.status, lastRecv: '18초 전' }));
      break;

    case 'bulk': {
      // 대량 환경 이벤트 (여러 배출구 동시 근접·초과)
      patchMeasure(d, 'M-01', { value: 46 });
      patchMeasure(d, 'M-06', { value: 25 });
      patchMeasure(d, 'M-07', { value: 205 });
      patchMeasure(d, 'M-02', { value: 70 });
      const extra: EnvEvent[] = Array.from({ length: 10 }, (_, i) => {
        const items: MetricKey[] = ['sox', 'dust', 'dp', 'nox', 'hcl', 'voc'];
        const item = items[i % items.length];
        const pts = ['소성로 스택', '분쇄 집진 배출구', '집진기 A', '보일러 스택', '스크러버 배출구', 'RTO 배출구'];
        return mkEvent({
          id: `EV-45${String(10 + i).padStart(2, '0')}`, time: `09:${String(10 + i).padStart(2, '0')}`,
          point: pts[i % pts.length], process: '공정', item,
          value: 88 + (i % 5), legal: 100, inhouse: 90,
          severity: i % 4 === 0 ? 'urgent' : i % 2 === 0 ? 'warn' : 'watch',
          status: (['new', 'confirmed', 'assigned', 'fieldCheck', 'acting'] as EventStatus[])[i % 5],
          elapsedMin: 2 + i,
        });
      });
      d.events = [...extra, ...d.events];
      break;
    }

    case 'empty':
      d.measurements = []; d.events = []; d.facilities = []; d.sensors = []; d.visionFeeds = [];
      d.trends = []; d.repeatPoints = []; d.byCause = [];
      d.freshness = { lastRecv: '—', sensor: 'down', tms: 'down', visionAi: 'down', camOk: 0, camTotal: 0 };
      break;

    case 'normal':
    default:
      break;
  }
  return finalize(d);
}
