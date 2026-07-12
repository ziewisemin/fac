/**
 * ============================================================================
 * 파일: src/modules/quality/mock.ts
 * 목적: 품질 검사 페이지 Mock 데이터 + 타입 + 시나리오 빌더
 * 설명:
 *   - 정상/경고/장애/빈 상태를 전환할 수 있는 시나리오 기반 Mock을 제공한다.
 *   - 실제 API 응답과 동일한 형태(QualityData)를 유지해, 추후 백엔드·Vision AI
 *     연결 시 화면 구조를 바꾸지 않아도 되도록 한다.
 * 주요 export: QualityData, Defect, Station, SCENARIOS, buildQualityData, reconcile, 라벨 맵
 * ============================================================================
 */

/* ── 라벨/톤 맵 ──────────────────────────────────────────────────────────── */

/** 위험도 (영문 High/Medium/Low 미사용) */
export type Severity = 'urgent' | 'warn' | 'watch' | 'info';
export const SEVERITY: Record<Severity, { label: string; tone: string }> = {
  urgent: { label: '긴급', tone: 'red' },
  warn: { label: '주의', tone: 'amber' },
  watch: { label: '관찰', tone: 'blue' },
  info: { label: '정보', tone: 'neutral' },
};

/** 불량 처리 상태 */
export type DefectStatus =
  | 'judgePending' | 'confirmed' | 'normalRejudged' | 'recheckPending' | 'rechecking'
  | 'isolatePending' | 'isolated' | 'shipHold' | 'falsePositive' | 'done';
export const DEFECT_STATUS: Record<DefectStatus, { label: string; tone: string }> = {
  judgePending: { label: '판정 대기', tone: 'amber' },
  confirmed: { label: '불량 확정', tone: 'red' },
  normalRejudged: { label: '정상 재판정', tone: 'green' },
  recheckPending: { label: '재검 대기', tone: 'amber' },
  rechecking: { label: '재검 중', tone: 'blue' },
  isolatePending: { label: '격리 대기', tone: 'amber' },
  isolated: { label: '격리 완료', tone: 'violet' },
  shipHold: { label: '출하 보류', tone: 'red' },
  falsePositive: { label: '오탐 처리', tone: 'neutral' },
  done: { label: '조치 완료', tone: 'green' },
};

/** 스테이션 운영 상태 */
export type OpStatus =
  | 'normal' | 'check' | 'delay' | 'cameraUnstable' | 'aiDegraded' | 'defectSurge' | 'paused' | 'disconnected';
export const OP_STATUS: Record<OpStatus, { label: string; tone: string }> = {
  normal: { label: '정상 가동', tone: 'green' },
  check: { label: '확인 필요', tone: 'amber' },
  delay: { label: '검사 지연', tone: 'amber' },
  cameraUnstable: { label: '카메라 연결 불안정', tone: 'amber' },
  aiDegraded: { label: 'AI 신뢰도 저하', tone: 'amber' },
  defectSurge: { label: '불량 급증', tone: 'red' },
  paused: { label: '일시 중단', tone: 'red' },
  disconnected: { label: '연결 끊김', tone: 'neutral' },
};

export const CAMERA_STATUS = {
  normal: { label: '정상', tone: 'green' },
  delay: { label: '연결 지연', tone: 'amber' },
  offline: { label: '오프라인', tone: 'red' },
} as const;
export const AI_STATUS = {
  analyzing: { label: '분석 중', tone: 'green' },
  degraded: { label: '신뢰도 저하', tone: 'amber' },
  stopped: { label: '중단', tone: 'red' },
} as const;

/* ── 타입 ────────────────────────────────────────────────────────────────── */

export interface Defect {
  id: string;
  time: string; // 감지 시각
  serverTime: string; // 서버 수신 시각
  product: string;
  productCode: string;
  lot: string;
  station: string;
  type: string; // 불량 유형
  severity: Severity;
  aiConfidence: number; // AI 신뢰도(%)
  aiResult: string; // AI 판정
  status: DefectStatus;
  assignee?: string;
  elapsedMin: number; // 발생 후 경과(분)
  model: string;
  modelVersion: string;
  defectSize?: string;
  defectPos?: string;
}

export interface Station {
  id: string;
  name: string;
  product: string;
  volume: number;
  yieldRate: number;
  defects: number;
  tact: string;
  aiConfidence: number;
  lastInspect: string;
  cameraStatus: keyof typeof CAMERA_STATUS;
  aiStatus: keyof typeof AI_STATUS;
  opStatus: OpStatus;
}

export interface QualityData {
  ok: boolean; // 페이지 레벨 정상 여부 (false = 백엔드 장애)
  errorKind?: 'apiOffline' | 'apiDelay';
  freshness: { lastUpdate: string; state: 'live' | 'delay' | 'stopped' };
  kpi: {
    todayCount: number;
    todayDeltaPct: number;
    yieldRate: number;
    yieldTarget: number;
    pending: { total: number; judge: number; recheck: number; isolate: number };
    urgent: number;
    stations: { total: number; normal: number; check: number; stopped: number };
  };
  stations: Station[];
  defects: Defect[]; // 전체(최근) 불량 — urgent는 여기서 severity로 파생
  trend: { hour: string; yield: number; target: number; volume: number }[];
  topDefects: { type: string; count: number; ratio: number; delta: number }[];
  cameraOffline: boolean;
  visionFault: boolean;
}

/* ── 시나리오 목록 ───────────────────────────────────────────────────────── */
export type Scenario =
  | 'normal' | 'clear' | 'manyPending' | 'urgent' | 'ocrSpike'
  | 'cameraOffline' | 'aiFault' | 'apiDelay' | 'apiOffline' | 'empty' | 'bulk';
export const SCENARIOS: { id: Scenario; label: string }[] = [
  { id: 'normal', label: '정상 운영' },
  { id: 'urgent', label: '긴급 이벤트' },
  { id: 'manyPending', label: '미처리 다수' },
  { id: 'ocrSpike', label: 'OCR 오류 급증' },
  { id: 'cameraOffline', label: '카메라 장애' },
  { id: 'aiFault', label: 'Vision AI 장애' },
  { id: 'apiDelay', label: 'API 지연' },
  { id: 'apiOffline', label: 'API 장애' },
  { id: 'bulk', label: '대량 데이터' },
  { id: 'clear', label: '불량 없음' },
  { id: 'empty', label: '빈 데이터' },
];

/* ── 기본 데이터 ─────────────────────────────────────────────────────────── */

/**
 * 기본 최근 불량 12건.
 * - 이 배열이 KPI(긴급/미처리)·주요 불량 유형·최근 불량 목록의 단일 출처(single source)다.
 *   숫자는 reconcile()에서 이 배열로부터 파생하므로, 여기만 바꾸면 화면 전체가 맞춰진다.
 * - 구성: 긴급 3건, 미처리(판정/재검/격리 대기+재검 중) 7건, 유형 분포
 *   라벨 인식 오류4·사각 제품 크랙3·분체 이물 검출2·인쇄 번짐2·형상 불량1.
 */
const BASE_DEFECTS: Defect[] = [
  { id: 'DF-0912', time: '09:44', serverTime: '09:44:03', product: '제품 PK-550', productCode: 'PK-550', lot: 'LNF-0912', station: '포장·라벨 OCR', type: '라벨 인식 오류', severity: 'urgent', aiConfidence: 96, aiResult: '불량', status: 'judgePending', elapsedMin: 6, model: 'ocr-label', modelVersion: 'v5', defectSize: '12×4mm', defectPos: '전면 라벨 우측' },
  { id: 'DF-0911', time: '09:41', serverTime: '09:41:11', product: '사각 제품 SQ-220', productCode: 'SQ-220', lot: 'SGA-0911', station: '사각 제품 5면 검사', type: '사각 제품 크랙', severity: 'urgent', aiConfidence: 94, aiResult: '불량', status: 'isolatePending', assignee: '이보전', elapsedMin: 9, model: 'vision-crack', modelVersion: 'v12', defectSize: '8mm', defectPos: '상부 모서리' },
  { id: 'DF-0910', time: '09:38', serverTime: '09:38:22', product: '분체 PW-103', productCode: 'PW-103', lot: 'PWD-0910', station: '분체 외관·이물 검사', type: '분체 이물 검출', severity: 'urgent', aiConfidence: 92, aiResult: '불량', status: 'recheckPending', assignee: '최품질', elapsedMin: 12, model: 'vision-process', modelVersion: 'v12', defectSize: '3mm', defectPos: '컨베이어 중앙' },
  { id: 'DF-0909', time: '09:34', serverTime: '09:34:40', product: '제품 PK-550', productCode: 'PK-550', lot: 'LNF-0909', station: '포장·라벨 OCR', type: '라벨 인식 오류', severity: 'warn', aiConfidence: 89, aiResult: '불량', status: 'judgePending', elapsedMin: 17, model: 'ocr-label', modelVersion: 'v5', defectSize: '9×3mm', defectPos: '측면 라벨' },
  { id: 'DF-0908', time: '09:29', serverTime: '09:29:05', product: '제품 PK-550', productCode: 'PK-550', lot: 'LNF-0908', station: '포장·라벨 OCR', type: '인쇄 번짐', severity: 'watch', aiConfidence: 76, aiResult: '판정 보류', status: 'judgePending', elapsedMin: 22, model: 'ocr-label', modelVersion: 'v5', defectSize: '-', defectPos: '측면 인쇄' },
  { id: 'DF-0907', time: '09:24', serverTime: '09:24:33', product: '사각 제품 SQ-220', productCode: 'SQ-220', lot: 'SGA-0907', station: '사각 제품 5면 검사', type: '사각 제품 크랙', severity: 'warn', aiConfidence: 90, aiResult: '불량', status: 'rechecking', assignee: '이보전', elapsedMin: 27, model: 'vision-crack', modelVersion: 'v12', defectSize: '6mm', defectPos: '하부 모서리' },
  { id: 'DF-0906', time: '09:19', serverTime: '09:19:18', product: '로봇 선별 RB-310', productCode: 'RB-310', lot: 'RB-0906', station: '로봇 선별 검사', type: '형상 불량', severity: 'warn', aiConfidence: 91, aiResult: '불량', status: 'isolatePending', assignee: '최품질', elapsedMin: 33, model: 'vision-sort', modelVersion: 'v3', defectSize: '5mm', defectPos: '하단' },
  { id: 'DF-0905', time: '09:11', serverTime: '09:11:47', product: '제품 PK-550', productCode: 'PK-550', lot: 'LNF-0905', station: '포장·라벨 OCR', type: '라벨 인식 오류', severity: 'info', aiConfidence: 93, aiResult: '불량', status: 'confirmed', assignee: '최품질', elapsedMin: 41, model: 'ocr-label', modelVersion: 'v5', defectSize: '10×3mm', defectPos: '전면 라벨' },
  { id: 'DF-0904', time: '08:58', serverTime: '08:58:33', product: '사각 제품 SQ-220', productCode: 'SQ-220', lot: 'SGA-0904', station: '사각 제품 5면 검사', type: '사각 제품 크랙', severity: 'info', aiConfidence: 82, aiResult: '불량', status: 'isolated', assignee: '이보전', elapsedMin: 54, model: 'vision-crack', modelVersion: 'v12', defectSize: '3mm', defectPos: '측면' },
  { id: 'DF-0903', time: '08:44', serverTime: '08:44:18', product: '분체 PW-103', productCode: 'PW-103', lot: 'PWD-0903', station: '분체 외관·이물 검사', type: '분체 이물 검출', severity: 'info', aiConfidence: 79, aiResult: '판정 보류', status: 'falsePositive', assignee: '최품질', elapsedMin: 68, model: 'vision-process', modelVersion: 'v12', defectSize: '1mm', defectPos: '가장자리' },
  { id: 'DF-0902', time: '08:30', serverTime: '08:30:09', product: '제품 PK-550', productCode: 'PK-550', lot: 'LNF-0902', station: '포장·라벨 OCR', type: '인쇄 번짐', severity: 'info', aiConfidence: 85, aiResult: '불량', status: 'done', assignee: '최품질', elapsedMin: 82, model: 'ocr-label', modelVersion: 'v5', defectSize: '-', defectPos: '측면 인쇄' },
  { id: 'DF-0901', time: '08:18', serverTime: '08:18:47', product: '제품 PK-550', productCode: 'PK-550', lot: 'LNF-0901', station: '포장·라벨 OCR', type: '라벨 인식 오류', severity: 'info', aiConfidence: 88, aiResult: '불량', status: 'normalRejudged', assignee: '최품질', elapsedMin: 94, model: 'ocr-label', modelVersion: 'v5', defectSize: '8×3mm', defectPos: '전면 라벨' },
];

const BASE_STATIONS: Station[] = [
  { id: 'ST-5F', name: '사각 제품 5면 검사', product: 'SQ-220', volume: 42120, yieldRate: 98.7, defects: 14, tact: '1.0초', aiConfidence: 96.2, lastInspect: '09:42:17', cameraStatus: 'normal', aiStatus: 'analyzing', opStatus: 'normal' },
  { id: 'ST-PW', name: '분체 외관·이물 검사', product: 'PW-103', volume: 37800, yieldRate: 99.1, defects: 8, tact: '0.42초', aiConfidence: 97.4, lastInspect: '09:42:16', cameraStatus: 'normal', aiStatus: 'analyzing', opStatus: 'normal' },
  { id: 'ST-OCR', name: '포장·라벨 OCR', product: 'PK-550', volume: 58100, yieldRate: 97.9, defects: 23, tact: '0.36초', aiConfidence: 91.8, lastInspect: '09:42:14', cameraStatus: 'normal', aiStatus: 'degraded', opStatus: 'aiDegraded' },
  { id: 'ST-RB', name: '로봇 선별 검사', product: 'RB-310', volume: 46200, yieldRate: 96.4, defects: 31, tact: '0.78초', aiConfidence: 94.7, lastInspect: '09:42:11', cameraStatus: 'delay', aiStatus: 'analyzing', opStatus: 'check' },
];

const BASE_TREND = Array.from({ length: 10 }, (_, i) => ({
  hour: String(i).padStart(2, '0'),
  yield: [98.9, 99.3, 98.8, 99.4, 98.4, 99.2, 99.1, 98.6, 99.3, 98.9][i],
  target: 99.2,
  volume: [8200, 6100, 5400, 9000, 12400, 15800, 18200, 19100, 21000, 19800][i],
}));

/** 유형별 전일 대비 증감(대표값). 파생 topDefects의 delta 표시에만 사용. */
const DEFECT_DELTA: Record<string, number> = {
  '라벨 인식 오류': 12,
  '사각 제품 크랙': -3,
  '분체 이물 검출': 2,
  '인쇄 번짐': 1,
  '형상 불량': 0,
};

/** 운영 상태 → KPI 설비 상태 버킷(정상/확인 필요/중단) 매핑 */
const STATION_BUCKET: Record<OpStatus, 'normal' | 'check' | 'stopped'> = {
  normal: 'normal',
  check: 'check',
  delay: 'check',
  cameraUnstable: 'check',
  aiDegraded: 'check',
  defectSurge: 'check', // 불량 급증: 가동 중이나 확인 필요
  paused: 'stopped',
  disconnected: 'stopped',
};

/** 미처리(대기) 상태 집합 — KpiModal의 필터 기준과 반드시 동일해야 한다. */
const PENDING_STATUS: DefectStatus[] = ['judgePending', 'recheckPending', 'isolatePending', 'rechecking'];

/** 불량 배열을 유형별로 집계해 '주요 불량 유형'을 파생한다(건수 내림차순). */
function deriveTop(defects: Defect[]): QualityData['topDefects'] {
  const total = defects.length;
  if (total === 0) return [];
  const count = new Map<string, number>();
  for (const d of defects) count.set(d.type, (count.get(d.type) ?? 0) + 1);
  return [...count.entries()]
    .map(([type, c]) => ({ type, count: c, ratio: Math.round((c / total) * 100), delta: DEFECT_DELTA[type] ?? 0 }))
    .sort((a, b) => b.count - a.count);
}

/**
 * 배열(불량·스테이션·추세)에서 KPI/주요 불량 유형을 파생해 정합을 맞춘다.
 * - 긴급/미처리/설비 상태/주요 불량 유형은 클릭 시 목록과 1:1 일치한다.
 * - 검사 실적=스테이션 검사량 합, 양품률=추세 최신값(집계 대표값, 목록과 무관).
 * export: 스토어에서 액션(판정·재검 등)으로 불량이 바뀐 뒤에도 재파생해 정합 유지.
 */
export function reconcile(d: QualityData): QualityData {
  const defects = d.defects;
  const judge = defects.filter((x) => x.status === 'judgePending').length;
  // 재검 버킷 = 재검 대기 + 재검 중 (KpiModal이 두 상태를 함께 '미처리'로 집계하므로 합산)
  const recheck = defects.filter((x) => x.status === 'recheckPending' || x.status === 'rechecking').length;
  const isolate = defects.filter((x) => x.status === 'isolatePending').length;
  const urgent = defects.filter((x) => x.severity === 'urgent').length;

  const total = d.stations.length;
  const normal = d.stations.filter((s) => STATION_BUCKET[s.opStatus] === 'normal').length;
  const stopped = d.stations.filter((s) => STATION_BUCKET[s.opStatus] === 'stopped').length;
  const check = total - normal - stopped;

  d.kpi = {
    ...d.kpi,
    todayCount: d.stations.reduce((sum, s) => sum + s.volume, 0),
    yieldRate: d.trend.length ? d.trend[d.trend.length - 1].yield : 0,
    pending: { total: judge + recheck + isolate, judge, recheck, isolate },
    urgent,
    stations: { total, normal, check, stopped },
  };
  d.topDefects = deriveTop(defects);
  return d;
}

/** 기본(정상) 데이터 스냅샷 생성. KPI 목록연동/집계 값은 reconcile()이 채운다. */
function base(): QualityData {
  return {
    ok: true,
    freshness: { lastUpdate: '09:42:18', state: 'live' },
    kpi: {
      todayCount: 0, // reconcile 파생(스테이션 검사량 합)
      todayDeltaPct: 3.2,
      yieldRate: 0, // reconcile 파생(추세 최신값)
      yieldTarget: 99.2,
      pending: { total: 0, judge: 0, recheck: 0, isolate: 0 }, // 파생
      urgent: 0, // 파생
      stations: { total: 0, normal: 0, check: 0, stopped: 0 }, // 파생
    },
    stations: BASE_STATIONS.map((s) => ({ ...s })),
    defects: BASE_DEFECTS.map((d) => ({ ...d })),
    trend: BASE_TREND.map((t) => ({ ...t })),
    topDefects: [],
    cameraOffline: false,
    visionFault: false,
  };
}

/** 기본 불량을 times배 복제하며 고유 id를 부여한다(시나리오 스케일링용). */
function clone(list: Defect[], times: number, tag: string): Defect[] {
  return Array.from({ length: times }, () => list)
    .flat()
    .map((x, i) => ({ ...x, id: `${x.id}-${tag}${i}` }));
}

/* ── 시나리오 빌더 ───────────────────────────────────────────────────────── */
export function buildQualityData(scenario: Scenario): QualityData {
  const d = base();
  switch (scenario) {
    case 'clear':
      // 불량 0건, 생산은 정상 가동. 추세를 목표 위로 올려 양품률↑·전 시간대 달성.
      d.defects = [];
      d.trend = d.trend.map((t) => ({ ...t, yield: Math.min(99.9, +(t.yield + 0.7).toFixed(1)) }));
      break;

    case 'empty':
      // 빈 데이터: 모든 배열 비움 → 파생값 전부 0, 신선도 중단.
      d.defects = [];
      d.stations = [];
      d.trend = [];
      d.freshness = { lastUpdate: '—', state: 'stopped' };
      break;

    case 'manyPending': {
      // 미처리 다수: 기본 12건을 3배(36건)로 늘리고 전부 대기 상태로 순환 배정.
      const cycle: DefectStatus[] = ['judgePending', 'recheckPending', 'isolatePending', 'rechecking'];
      d.defects = clone(BASE_DEFECTS, 3, 'M').map((x, i) => ({ ...x, status: cycle[i % cycle.length] }));
      break;
    }

    case 'urgent': {
      // 긴급 이벤트: 앞쪽 6건을 긴급으로 격상(미해결 상태로) → 긴급 목록/모달이 6건.
      d.defects = d.defects.map((x, i) =>
        i < 6
          ? { ...x, severity: 'urgent' as Severity, status: PENDING_STATUS.includes(x.status) ? x.status : ('judgePending' as DefectStatus) }
          : x,
      );
      break;
    }

    case 'ocrSpike': {
      // OCR 오류 급증: 라벨 인식 오류를 대량 추가 → 주요 불량 유형 1위 급증, OCR 설비 불량 급증.
      const tpl = BASE_DEFECTS.find((x) => x.type === '라벨 인식 오류')!;
      const spike: Defect[] = Array.from({ length: 26 }, (_, i) => ({
        ...tpl,
        id: `OCR-S${i}`,
        lot: `LNF-9${String(i).padStart(3, '0')}`,
        time: '09:4' + (i % 10),
        severity: (i < 4 ? 'urgent' : i < 12 ? 'warn' : 'watch') as Severity,
        status: (i < 6 ? 'judgePending' : i < 12 ? 'recheckPending' : i < 17 ? 'confirmed' : 'isolatePending') as DefectStatus,
        assignee: i % 3 === 0 ? undefined : '최품질',
      }));
      d.defects = [...BASE_DEFECTS.map((x) => ({ ...x })), ...spike];
      d.stations = d.stations.map((s) =>
        s.id === 'ST-OCR' ? { ...s, defects: 61, yieldRate: 94.2, aiStatus: 'degraded', opStatus: 'defectSurge' } : s,
      );
      break;
    }

    case 'cameraOffline':
      // 카메라 장애: OCR 설비 오프라인 → 설비 상태 '중단' 1대, 실시간 화면 경고.
      d.cameraOffline = true;
      d.stations = d.stations.map((s) =>
        s.id === 'ST-OCR' ? { ...s, cameraStatus: 'offline', aiStatus: 'stopped', opStatus: 'disconnected', lastInspect: '09:41:12' } : s,
      );
      d.freshness = { lastUpdate: '09:42:18', state: 'delay' };
      break;

    case 'aiFault':
      // Vision AI 장애: 전 설비 AI 중단·신뢰도 0 → 설비 상태 전부 '확인 필요', 상단 배너.
      d.visionFault = true;
      d.stations = d.stations.map((s) => ({ ...s, aiStatus: 'stopped', opStatus: 'aiDegraded', aiConfidence: 0 }));
      break;

    case 'apiDelay':
      // API 지연: 데이터는 정상이나 신선도가 지연 상태.
      d.freshness = { lastUpdate: '09:41:02', state: 'delay' };
      break;

    case 'bulk':
      // 대량 데이터: 불량 12건을 6배(72건), 스테이션 검사량 3배 → 검사 실적/미처리/긴급 급증.
      d.defects = clone(BASE_DEFECTS, 6, 'B');
      d.stations = d.stations.map((s) => ({ ...s, volume: s.volume * 3, defects: s.defects * 3 }));
      break;

    case 'apiOffline':
    case 'normal':
    default:
      break;
  }

  reconcile(d);
  if (scenario === 'apiOffline') {
    d.ok = false;
    d.errorKind = 'apiOffline';
  }
  return d;
}

/** 백엔드 전체 장애(API 오프라인) 데이터 */
export function apiOfflineData(): QualityData {
  return buildQualityData('apiOffline');
}
