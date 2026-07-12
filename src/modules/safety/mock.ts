/**
 * ============================================================================
 * 파일: src/modules/safety/mock.ts
 * 목적: 안전 관리 페이지 Mock 데이터 + 타입 + 시나리오 빌더
 * 설명:
 *   - AI Vision 기반 실시간 안전 관제: PPE 위반·위험구역 무단 진입·화재/열원·
 *     쓰러짐·지게차 근접 등 안전 이벤트를 감지→확인→배정→대응→완료로 처리한다.
 *   - 위험도(긴급/주의/관찰/정보)와 처리 상태(신규~종료)는 별도 축으로 관리한다.
 *   - 정상/위반 다수/화재/쓰러짐/장애/빈 상태를 시나리오로 전환할 수 있다.
 *   - 실제 API·Vision AI·방송 시스템 연결 시 화면 구조를 바꾸지 않도록
 *     데이터 형태를 고정한다. (Mock 단계: 방송·알림은 상태 표시만)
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

/** 처리 상태 */
export type EventStatus =
  | 'new' | 'confirmed' | 'assigned' | 'fieldCheck' | 'acting'
  | 'resolved' | 'closed' | 'falsePositive' | 'duplicate' | 'escalated';
export const EVENT_STATUS: Record<EventStatus, { label: string; tone: string }> = {
  new: { label: '신규', tone: 'red' },
  confirmed: { label: '확인', tone: 'amber' },
  assigned: { label: '담당자 배정', tone: 'blue' },
  fieldCheck: { label: '현장 확인 중', tone: 'violet' },
  acting: { label: '조치 중', tone: 'violet' },
  resolved: { label: '해결', tone: 'green' },
  closed: { label: '종료', tone: 'neutral' },
  falsePositive: { label: '오탐', tone: 'neutral' },
  duplicate: { label: '중복', tone: 'neutral' },
  escalated: { label: '에스컬레이션', tone: 'red' },
};

/** 미처리로 집계되는 상태 */
export const OPEN_STATUS: EventStatus[] = ['new', 'confirmed', 'assigned', 'fieldCheck', 'acting', 'escalated'];

/** 안전 이벤트 유형 */
export type EventType = 'ppe' | 'intrusion' | 'fire' | 'fall' | 'forklift' | 'door' | 'stay';
export const EVENT_TYPE: Record<EventType, { label: string; icon: string; tone: string }> = {
  ppe: { label: 'PPE 위반', icon: 'hard-hat', tone: 'amber' },
  intrusion: { label: '위험구역 무단 진입', icon: 'shield-alert', tone: 'red' },
  fire: { label: '화재·열원 감지', icon: 'flame', tone: 'red' },
  fall: { label: '쓰러짐 감지', icon: 'person-standing', tone: 'red' },
  forklift: { label: '지게차·작업자 근접', icon: 'truck', tone: 'amber' },
  door: { label: '출입문 개방', icon: 'info', tone: 'blue' },
  stay: { label: '작업자 장기 체류', icon: 'clock', tone: 'blue' },
};

/** 카메라 상태 */
export type CamStatus = 'ok' | 'delay' | 'unstable' | 'offline' | 'aiStopped' | 'dirty' | 'blocked';
export const CAM_STATUS: Record<CamStatus, { label: string; tone: string }> = {
  ok: { label: '정상', tone: 'green' },
  delay: { label: '지연', tone: 'amber' },
  unstable: { label: '연결 불안정', tone: 'amber' },
  offline: { label: '오프라인', tone: 'red' },
  aiStopped: { label: 'AI 분석 중단', tone: 'neutral' },
  dirty: { label: '렌즈 오염', tone: 'amber' },
  blocked: { label: '화면 가림', tone: 'amber' },
};

/** 사고·Near Miss 기록 유형 */
export const INCIDENT_TYPE = {
  nearMiss: { label: 'Near Miss', tone: 'amber' },
  minor: { label: '경미 사고', tone: 'red' },
  major: { label: '중대 사고', tone: 'red' },
  falsePositive: { label: '오탐', tone: 'neutral' },
} as const;
export type IncidentKind = keyof typeof INCIDENT_TYPE;

/* ── 타입 ────────────────────────────────────────────────────────────────── */

/** AI 감지 박스 (% 단위) — kind: person(작업자)/hazard(위험 대상: 화염·차량 등) */
export interface DetBox { label: string; kind: 'person' | 'hazard'; x: number; y: number; w: number; h: number }
/** 위험구역 ROI (% 단위) */
export interface Roi { label: string; x: number; y: number; w: number; h: number }

/** 처리 이력 한 단계 */
export interface HistoryStep { time: string; label: string; by?: string }

export interface SafetyEvent {
  id: string;
  time: string;
  type: EventType;
  detail: string; // 세부 (예: 안전모 미착용)
  zone: string;
  camera: string;
  severity: Severity;
  aiConfidence: number;
  status: EventStatus;
  assignee?: string;
  elapsedMin: number; // 미처리 경과(분)
  /** 유형별 AI 감지 상세 (체류 시간·거리·지속 시간 등) */
  aiFacts: { label: string; value: string }[];
  boxes: DetBox[];
  roi?: Roi;
  trackId?: string; // 작업자 추적 ID
  clip: boolean; // 이벤트 클립 존재 여부
  history: HistoryStep[];
}

export interface Zone {
  id: string;
  name: string;
  events: number; // 현재(오늘) 이벤트 수
  urgent: number;
  ppe: number;
  intrusion: number;
  camOk: number;
  camTotal: number;
  lastEvent: string; // 마지막 이벤트 시각 (— 가능)
  manager: string; // 담당 안전관리자
}

export interface CameraInfo {
  id: string;
  zone: string;
  status: CamStatus;
  ai: 'ok' | 'stopped';
  lastFrame: string; // 마지막 프레임 (예: 2초 전)
  fps: number;
  delaySec: number;
  events24h: number;
}

/** 실시간 위험 영상 피드 (카메라별 라이브 + 이상 감지 오버레이) */
export interface VisionFeed {
  id: string;
  camera: string;
  zone: string;
  status: 'ok' | 'offline';
  lastFrame: string;
  eventId?: string; // 연결된 진행 이벤트 (상세 드로어)
  severity?: Severity; // 이상 감지 시 위험도
  detail?: string; // 감지 내용 (안전모 미착용·화재·열원 감지 등)
  confidence?: number;
  boxes: DetBox[]; // 감지 박스 (person=작업자, hazard=위험 대상)
  roi?: Roi;
}

export interface Incident {
  id: string;
  date: string;
  kind: IncidentKind;
  zone: string;
  summary: string;
  action: string; // 즉시 조치
}

export interface RepeatRisk {
  zone: string;
  type: EventType;
  count: number;
  delta: number; // 전주 대비
  open: number; // 미처리
  lastTime: string;
}

export interface SafetyData {
  ok: boolean;
  errorKind?: 'apiOffline';
  freshness: {
    lastEvent: string; // 마지막 이벤트 수신
    visionAi: 'ok' | 'delay' | 'down';
    camOk: number;
    camTotal: number;
    broadcast: 'ok' | 'down'; // 방송 시스템
  };
  kpi: {
    urgent: { total: number; fire: number; intrusion: number };
    ppe: { total: number; helmet: number; vest: number; etc: number };
    intrusion: { total: number; unconfirmed: number; acting: number; done: number };
    open: { total: number; urgent: number; warn: number; watch: number };
    accidentFree: { days: number; best: number; goal: number; lastAccident: string; lastNearMiss: string };
  };
  events: SafetyEvent[];
  zones: Zone[];
  cameras: CameraInfo[];
  visionFeeds: VisionFeed[];
  incidents: Incident[];
  repeatRisks: RepeatRisk[];
  /** 시간대별 이벤트 발생 건수 (오늘) */
  hourly: { t: string; count: number; urgent: number }[];
  /** 일별 이벤트 발생 건수 (최근 7일) */
  daily: { d: string; count: number; urgent: number }[];
  /** 유형별 이벤트 건수 (오늘) */
  byType: { type: EventType; count: number }[];
  /** 구역별 이벤트 건수 (오늘) */
  byZone: { zone: string; count: number }[];
  /** 교대조별 이벤트 건수 (오늘) */
  byShift: { shift: string; count: number }[];
  visionDown: boolean;
  broadcastDown: boolean;
}

/* ── 기본 데이터 ─────────────────────────────────────────────────────────── */

const H = (steps: [string, string, string?][]): HistoryStep[] =>
  steps.map(([time, label, by]) => ({ time, label, by }));

const BASE_EVENTS: SafetyEvent[] = [
  {
    id: 'SE-3101', time: '08:02', type: 'intrusion', detail: '위험구역 무단 진입', zone: '반응조 상부', camera: 'CAM-RX-204',
    severity: 'urgent', aiConfidence: 94, status: 'acting', assignee: '김안전', elapsedMin: 16,
    aiFacts: [
      { label: '체류 시간', value: '2분 40초' }, { label: '진입 방향', value: '남측 계단' },
      { label: '승인 작업 여부', value: '미승인' }, { label: '작업자 추적 ID', value: 'W-0417' },
    ],
    boxes: [{ label: '작업자 W-0417', kind: 'person', x: 40, y: 34, w: 14, h: 38 }],
    roi: { label: '위험구역 · 반응조 상부', x: 30, y: 24, w: 44, h: 56 },
    trackId: 'W-0417', clip: true,
    history: H([['08:02', '최초 감지'], ['08:03', '관제 확인', '박관제'], ['08:05', '담당자 배정', '김안전'], ['08:07', '현장 방송 실행'], ['08:10', '조치 중', '김안전']]),
  },
  {
    id: 'SE-3099', time: '07:47', type: 'fire', detail: '화재·열원 감지 (열점)', zone: '건조기 배출부', camera: 'CAM-DR-118',
    severity: 'urgent', aiConfidence: 92, status: 'fieldCheck', assignee: '박관제', elapsedMin: 31,
    aiFacts: [
      { label: '감지 영역', value: '열원 의심 (배출 덕트)' }, { label: '감지 지속 시간', value: '3분 12초' },
      { label: '확대 추세', value: '유지 (확대 없음)' },
    ],
    boxes: [{ label: '열원 의심', kind: 'hazard', x: 56, y: 40, w: 20, h: 24 }],
    clip: true,
    history: H([['07:47', '최초 감지'], ['07:48', '관제 확인', '박관제'], ['07:50', '현장 확인 요청', '박관제'], ['07:55', '현장 확인 중', '이현장']]),
  },
  {
    id: 'SE-3103', time: '08:14', type: 'ppe', detail: '안전모 미착용', zone: '분쇄 설비 접근로', camera: 'CAM-SF-012',
    severity: 'warn', aiConfidence: 96, status: 'new', elapsedMin: 4,
    aiFacts: [
      { label: '미착용 장비', value: '안전모' }, { label: '감지 지속 시간', value: '8초' },
      { label: '작업자 추적 ID', value: 'W-0521' },
    ],
    boxes: [{ label: '안전모 미착용 W-0521', kind: 'person', x: 46, y: 30, w: 15, h: 44 }],
    trackId: 'W-0521', clip: true,
    history: H([['08:14', '최초 감지']]),
  },
  {
    id: 'SE-3096', time: '07:20', type: 'forklift', detail: '지게차·작업자 근접', zone: '출하 야드', camera: 'CAM-YD-031',
    severity: 'warn', aiConfidence: 89, status: 'resolved', assignee: '이현장', elapsedMin: 0,
    aiFacts: [
      { label: '예상 거리', value: '1.6m' }, { label: '접근 방향', value: '후방 좌측' },
      { label: '차량', value: 'FL-07 (출하)' },
    ],
    boxes: [
      { label: '지게차 FL-07', kind: 'hazard', x: 18, y: 38, w: 26, h: 34 },
      { label: '작업자 W-0333', kind: 'person', x: 52, y: 36, w: 13, h: 40 },
    ],
    trackId: 'W-0333', clip: true,
    history: H([['07:20', '최초 감지'], ['07:21', '관제 확인', '박관제'], ['07:22', '현장 방송 실행'], ['07:26', '조치 완료', '이현장']]),
  },
  {
    id: 'SE-3092', time: '07:05', type: 'ppe', detail: '안전조끼 미착용', zone: '포장 구역', camera: 'CAM-PK-044',
    severity: 'watch', aiConfidence: 91, status: 'confirmed', elapsedMin: 61,
    aiFacts: [{ label: '미착용 장비', value: '안전조끼' }, { label: '감지 지속 시간', value: '14초' }],
    boxes: [{ label: '안전조끼 미착용', kind: 'person', x: 60, y: 32, w: 14, h: 42 }],
    clip: false,
    history: H([['07:05', '최초 감지'], ['07:09', '관제 확인', '박관제']]),
  },
  {
    id: 'SE-3088', time: '06:48', type: 'stay', detail: '작업자 장기 체류', zone: '탱크 구역', camera: 'CAM-TK-052',
    severity: 'watch', aiConfidence: 85, status: 'closed', assignee: '김안전', elapsedMin: 0,
    aiFacts: [{ label: '체류 시간', value: '25분' }, { label: '승인 작업 여부', value: '승인 (탱크 점검)' }],
    boxes: [{ label: '작업자 W-0102', kind: 'person', x: 44, y: 40, w: 13, h: 38 }],
    trackId: 'W-0102', clip: true,
    history: H([['06:48', '최초 감지'], ['06:52', '관제 확인', '박관제'], ['06:55', '승인 작업 확인 · 종료', '김안전']]),
  },
  {
    id: 'SE-3085', time: '06:30', type: 'door', detail: '출입문 개방 지속', zone: '원료 창고', camera: 'CAM-WH-021',
    severity: 'info', aiConfidence: 97, status: 'falsePositive', elapsedMin: 0,
    aiFacts: [{ label: '개방 지속', value: '6분' }, { label: '사유', value: '입고 작업 (정상)' }],
    boxes: [],
    clip: false,
    history: H([['06:30', '최초 감지'], ['06:33', '관제 확인', '박관제'], ['06:35', '오탐 등록 (입고 작업)', '박관제']]),
  },
];

/* ── 이벤트 생성기 ───────────────────────────────────────────────────────────
 * KPI(두 자리 수)와 목록 개수를 맞추려면 events 배열에 충분한 볼륨이 필요하다.
 * 필수 필드를 모두 채운 SafetyEvent를 유형별 기본 감지 상세·박스로 생성한다.
 * (base()가 이 이벤트들을 단일 진실원본으로 삼아 KPI·분포를 파생한다.) */
function mk(o: {
  id: string; time: string; type: EventType; detail: string; zone: string; camera: string;
  severity: Severity; status: EventStatus; ai: number; assignee?: string; elapsedMin?: number;
}): SafetyEvent {
  const open = OPEN_STATUS.includes(o.status);
  const boxes: DetBox[] =
    o.type === 'forklift'
      ? [{ label: '지게차', kind: 'hazard', x: 20, y: 38, w: 24, h: 32 }, { label: '작업자', kind: 'person', x: 52, y: 36, w: 13, h: 40 }]
      : o.type === 'fire'
        ? [{ label: '열원 의심', kind: 'hazard', x: 54, y: 40, w: 20, h: 24 }]
        : o.type === 'door'
          ? []
          : [{ label: o.detail, kind: 'person', x: 44, y: 32, w: 14, h: 42 }];
  const aiFacts =
    o.type === 'ppe' ? [{ label: '미착용 장비', value: o.detail.replace(' 미착용', '') }, { label: '감지 지속 시간', value: '11초' }]
      : o.type === 'intrusion' ? [{ label: '체류 시간', value: '1분 20초' }, { label: '승인 작업 여부', value: '미승인' }]
        : o.type === 'forklift' ? [{ label: '예상 거리', value: '1.8m' }, { label: '접근 방향', value: '후방' }]
          : o.type === 'fire' ? [{ label: '감지 영역', value: '열원 의심' }, { label: '감지 지속 시간', value: '2분' }]
            : o.type === 'stay' ? [{ label: '체류 시간', value: '18분' }, { label: '승인 작업 여부', value: '승인 (점검)' }]
              : [{ label: '개방 지속', value: '4분' }, { label: '사유', value: '입고 작업' }];
  const last = o.status === 'falsePositive' ? '오탐 등록' : o.status === 'closed' ? '종료' : '조치 완료';
  const history = open
    ? H([[o.time, '최초 감지'], [o.time, '관제 확인', '박관제']])
    : H([[o.time, '최초 감지'], [o.time, '관제 확인', '박관제'], [o.time, last, o.assignee ?? '박관제']]);
  return {
    id: o.id, time: o.time, type: o.type, detail: o.detail, zone: o.zone, camera: o.camera,
    severity: o.severity, aiConfidence: o.ai, status: o.status,
    assignee: o.assignee, elapsedMin: open ? (o.elapsedMin ?? 6) : 0,
    aiFacts, boxes, clip: o.type !== 'door', history,
  };
}

// 추가 미처리 이벤트 (BASE_EVENTS의 미처리 4건과 합쳐 미처리 총 11건 구성)
const GEN_OPEN: SafetyEvent[] = [
  mk({ id: 'SE-3081', time: '08:22', type: 'intrusion', detail: '위험구역 무단 진입', zone: '반응조 상부', camera: 'CAM-RX-204', severity: 'warn', status: 'confirmed', ai: 90, elapsedMin: 9 }),
  mk({ id: 'SE-3079', time: '08:05', type: 'intrusion', detail: '위험구역 무단 진입', zone: '분쇄 설비 접근로', camera: 'CAM-SF-012', severity: 'warn', status: 'new', ai: 88, elapsedMin: 6 }),
  mk({ id: 'SE-3077', time: '07:58', type: 'intrusion', detail: '위험구역 무단 진입', zone: '건조기 배출부', camera: 'CAM-DR-118', severity: 'warn', status: 'assigned', assignee: '박관제', ai: 91, elapsedMin: 12 }),
  mk({ id: 'SE-3075', time: '07:40', type: 'intrusion', detail: '위험구역 무단 진입', zone: '출하 야드', camera: 'CAM-YD-031', severity: 'watch', status: 'fieldCheck', assignee: '이현장', ai: 86, elapsedMin: 20 }),
  mk({ id: 'SE-3073', time: '08:18', type: 'ppe', detail: '안전조끼 미착용', zone: '포장 구역', camera: 'CAM-PK-044', severity: 'warn', status: 'new', ai: 93, elapsedMin: 5 }),
  mk({ id: 'SE-3071', time: '07:52', type: 'forklift', detail: '지게차·작업자 근접', zone: '출하 야드', camera: 'CAM-YD-031', severity: 'warn', status: 'confirmed', ai: 87, elapsedMin: 8 }),
  mk({ id: 'SE-3069', time: '07:33', type: 'stay', detail: '작업자 장기 체류', zone: '탱크 구역', camera: 'CAM-TK-052', severity: 'watch', status: 'confirmed', ai: 84, elapsedMin: 15 }),
];

// 처리 완료 이벤트 — KPI/유형 분포의 분모(오늘 총 41건)를 채운다
const GEN_DONE: SafetyEvent[] = [
  // 위험구역 진입 완료 (3)
  mk({ id: 'SE-3060', time: '06:40', type: 'intrusion', detail: '위험구역 무단 진입', zone: '반응조 상부', camera: 'CAM-RX-204', severity: 'warn', status: 'resolved', assignee: '김안전', ai: 90 }),
  mk({ id: 'SE-3058', time: '06:12', type: 'intrusion', detail: '위험구역 무단 진입', zone: '분쇄 설비 접근로', camera: 'CAM-SF-012', severity: 'watch', status: 'closed', assignee: '이현장', ai: 88 }),
  mk({ id: 'SE-3055', time: '05:48', type: 'intrusion', detail: '위험구역 무단 진입', zone: '반응조 상부', camera: 'CAM-RX-204', severity: 'warn', status: 'resolved', assignee: '김안전', ai: 89 }),
  // 화재·열원 완료 (1)
  mk({ id: 'SE-3052', time: '05:20', type: 'fire', detail: '화재·열원 감지 (열점)', zone: '건조기 배출부', camera: 'CAM-DR-118', severity: 'warn', status: 'resolved', assignee: '박관제', ai: 90 }),
  // 지게차 근접 완료 (5)
  mk({ id: 'SE-3050', time: '06:05', type: 'forklift', detail: '지게차·작업자 근접', zone: '출하 야드', camera: 'CAM-YD-031', severity: 'watch', status: 'resolved', assignee: '이현장', ai: 86 }),
  mk({ id: 'SE-3048', time: '05:35', type: 'forklift', detail: '지게차·작업자 근접', zone: '출하 야드', camera: 'CAM-YD-031', severity: 'watch', status: 'resolved', assignee: '이현장', ai: 85 }),
  mk({ id: 'SE-3046', time: '05:10', type: 'forklift', detail: '지게차·작업자 근접', zone: '출하 야드', camera: 'CAM-YD-031', severity: 'watch', status: 'closed', assignee: '이현장', ai: 84 }),
  mk({ id: 'SE-3044', time: '04:45', type: 'forklift', detail: '지게차·작업자 근접', zone: '출하 야드', camera: 'CAM-YD-031', severity: 'watch', status: 'resolved', assignee: '이현장', ai: 87 }),
  mk({ id: 'SE-3042', time: '04:20', type: 'forklift', detail: '지게차·작업자 근접', zone: '출하 야드', camera: 'CAM-YD-031', severity: 'watch', status: 'resolved', assignee: '이현장', ai: 86 }),
  // 장기 체류 완료 (1)
  mk({ id: 'SE-3040', time: '05:02', type: 'stay', detail: '작업자 장기 체류', zone: '탱크 구역', camera: 'CAM-TK-052', severity: 'watch', status: 'closed', assignee: '김안전', ai: 83 }),
  // 출입문 개방 완료 (1)
  mk({ id: 'SE-3038', time: '05:40', type: 'door', detail: '출입문 개방 지속', zone: '원료 창고', camera: 'CAM-WH-021', severity: 'info', status: 'falsePositive', ai: 96 }),
  // PPE 위반 완료 (16: 안전모 11 · 안전조끼 3 · 기타 2)
  mk({ id: 'SE-3036', time: '06:50', type: 'ppe', detail: '안전모 미착용', zone: '분쇄 설비 접근로', camera: 'CAM-SF-012', severity: 'warn', status: 'resolved', assignee: '이현장', ai: 95 }),
  mk({ id: 'SE-3034', time: '06:35', type: 'ppe', detail: '안전모 미착용', zone: '분쇄 설비 접근로', camera: 'CAM-SF-012', severity: 'watch', status: 'closed', assignee: '이현장', ai: 94 }),
  mk({ id: 'SE-3032', time: '06:20', type: 'ppe', detail: '안전모 미착용', zone: '분쇄 설비 접근로', camera: 'CAM-SF-012', severity: 'watch', status: 'resolved', assignee: '이현장', ai: 93 }),
  mk({ id: 'SE-3030', time: '06:08', type: 'ppe', detail: '안전모 미착용', zone: '반응조 상부', camera: 'CAM-RX-204', severity: 'warn', status: 'resolved', assignee: '김안전', ai: 92 }),
  mk({ id: 'SE-3028', time: '05:52', type: 'ppe', detail: '안전모 미착용', zone: '반응조 상부', camera: 'CAM-RX-204', severity: 'watch', status: 'closed', assignee: '김안전', ai: 91 }),
  mk({ id: 'SE-3026', time: '05:30', type: 'ppe', detail: '안전모 미착용', zone: '건조기 배출부', camera: 'CAM-DR-118', severity: 'watch', status: 'resolved', assignee: '박관제', ai: 90 }),
  mk({ id: 'SE-3024', time: '05:15', type: 'ppe', detail: '안전모 미착용', zone: '출하 야드', camera: 'CAM-YD-031', severity: 'warn', status: 'resolved', assignee: '이현장', ai: 92 }),
  mk({ id: 'SE-3022', time: '04:58', type: 'ppe', detail: '안전모 미착용', zone: '출하 야드', camera: 'CAM-YD-031', severity: 'watch', status: 'closed', assignee: '이현장', ai: 89 }),
  mk({ id: 'SE-3020', time: '04:40', type: 'ppe', detail: '안전모 미착용', zone: '포장 구역', camera: 'CAM-PK-044', severity: 'watch', status: 'resolved', assignee: '이현장', ai: 91 }),
  mk({ id: 'SE-3018', time: '04:22', type: 'ppe', detail: '안전모 미착용', zone: '원료 창고', camera: 'CAM-WH-021', severity: 'watch', status: 'resolved', assignee: '김안전', ai: 90 }),
  mk({ id: 'SE-3016', time: '04:05', type: 'ppe', detail: '안전모 미착용', zone: '탱크 구역', camera: 'CAM-TK-052', severity: 'watch', status: 'closed', assignee: '김안전', ai: 88 }),
  mk({ id: 'SE-3014', time: '06:28', type: 'ppe', detail: '안전조끼 미착용', zone: '포장 구역', camera: 'CAM-PK-044', severity: 'warn', status: 'resolved', assignee: '이현장', ai: 90 }),
  mk({ id: 'SE-3012', time: '05:44', type: 'ppe', detail: '안전조끼 미착용', zone: '포장 구역', camera: 'CAM-PK-044', severity: 'watch', status: 'closed', assignee: '이현장', ai: 89 }),
  mk({ id: 'SE-3010', time: '05:06', type: 'ppe', detail: '안전조끼 미착용', zone: '포장 구역', camera: 'CAM-PK-044', severity: 'watch', status: 'resolved', assignee: '이현장', ai: 88 }),
  mk({ id: 'SE-3008', time: '06:15', type: 'ppe', detail: '보안경 미착용', zone: '분쇄 설비 접근로', camera: 'CAM-SF-012', severity: 'watch', status: 'resolved', assignee: '이현장', ai: 87 }),
  mk({ id: 'SE-3006', time: '05:25', type: 'ppe', detail: '안전화 미착용', zone: '출하 야드', camera: 'CAM-YD-031', severity: 'watch', status: 'closed', assignee: '이현장', ai: 86 }),
];

const BASE_ZONES: Zone[] = [
  { id: 'Z-RX', name: '반응조 상부', events: 3, urgent: 1, ppe: 0, intrusion: 2, camOk: 4, camTotal: 4, lastEvent: '08:02', manager: '김안전' },
  { id: 'Z-SF', name: '분쇄 설비 접근로', events: 4, urgent: 0, ppe: 3, intrusion: 1, camOk: 5, camTotal: 5, lastEvent: '08:14', manager: '이현장' },
  { id: 'Z-DR', name: '건조기 배출부', events: 2, urgent: 1, ppe: 0, intrusion: 0, camOk: 3, camTotal: 3, lastEvent: '07:47', manager: '박관제' },
  { id: 'Z-YD', name: '출하 야드', events: 3, urgent: 0, ppe: 1, intrusion: 0, camOk: 6, camTotal: 6, lastEvent: '07:20', manager: '이현장' },
  { id: 'Z-WH', name: '원료 창고', events: 1, urgent: 0, ppe: 0, intrusion: 0, camOk: 4, camTotal: 4, lastEvent: '06:30', manager: '김안전' },
  { id: 'Z-UT', name: '유틸리티실', events: 0, urgent: 0, ppe: 0, intrusion: 0, camOk: 3, camTotal: 3, lastEvent: '—', manager: '박관제' },
  { id: 'Z-TK', name: '탱크 구역', events: 1, urgent: 0, ppe: 0, intrusion: 0, camOk: 4, camTotal: 4, lastEvent: '06:48', manager: '김안전' },
  { id: 'Z-PK', name: '포장 구역', events: 2, urgent: 0, ppe: 2, intrusion: 0, camOk: 5, camTotal: 5, lastEvent: '07:05', manager: '이현장' },
];

// 감시 장치 목록은 실시간 영상 피드와 동일한 카메라로 구성한다(클릭 시 영상 연결).
const BASE_CAMERAS: CameraInfo[] = [
  { id: 'CAM-RX-204', zone: '반응조 상부', status: 'ok', ai: 'ok', lastFrame: '1초 전', fps: 15, delaySec: 1, events24h: 3 },
  { id: 'CAM-SF-012', zone: '분쇄 설비 접근로', status: 'ok', ai: 'ok', lastFrame: '2초 전', fps: 15, delaySec: 1, events24h: 4 },
  { id: 'CAM-DR-118', zone: '건조기 배출부', status: 'ok', ai: 'ok', lastFrame: '1초 전', fps: 12, delaySec: 2, events24h: 2 },
  { id: 'CAM-YD-031', zone: '출하 야드', status: 'ok', ai: 'ok', lastFrame: '2초 전', fps: 15, delaySec: 1, events24h: 3 },
  { id: 'CAM-PK-044', zone: '포장 구역', status: 'dirty', ai: 'ok', lastFrame: '2초 전', fps: 15, delaySec: 1, events24h: 2 },
  { id: 'CAM-TK-052', zone: '탱크 구역', status: 'ok', ai: 'ok', lastFrame: '1초 전', fps: 15, delaySec: 1, events24h: 1 },
  { id: 'CAM-WH-021', zone: '원료 창고', status: 'delay', ai: 'ok', lastFrame: '15초 전', fps: 8, delaySec: 15, events24h: 1 },
  { id: 'CAM-RX-205', zone: '반응조 하부', status: 'ok', ai: 'ok', lastFrame: '1초 전', fps: 15, delaySec: 1, events24h: 0 },
  { id: 'CAM-SF-013', zone: '분쇄 설비 출구', status: 'ok', ai: 'ok', lastFrame: '2초 전', fps: 15, delaySec: 1, events24h: 1 },
  { id: 'CAM-YD-032', zone: '출하 야드 진입로', status: 'ok', ai: 'ok', lastFrame: '1초 전', fps: 15, delaySec: 1, events24h: 2 },
  { id: 'CAM-DR-119', zone: '건조기 투입부', status: 'ok', ai: 'ok', lastFrame: '2초 전', fps: 12, delaySec: 2, events24h: 0 },
  { id: 'CAM-PK-045', zone: '포장 출하구', status: 'ok', ai: 'ok', lastFrame: '1초 전', fps: 15, delaySec: 1, events24h: 1 },
  { id: 'CAM-WH-022', zone: '원료 창고 통로', status: 'ok', ai: 'ok', lastFrame: '2초 전', fps: 15, delaySec: 1, events24h: 0 },
  { id: 'CAM-TK-053', zone: '탱크 계단', status: 'ok', ai: 'ok', lastFrame: '1초 전', fps: 15, delaySec: 1, events24h: 0 },
  { id: 'CAM-UT-010', zone: '유틸리티 배관실', status: 'ok', ai: 'ok', lastFrame: '3초 전', fps: 12, delaySec: 3, events24h: 0 },
  { id: 'CAM-UT-009', zone: '유틸리티실', status: 'offline', ai: 'stopped', lastFrame: '4분 전', fps: 0, delaySec: 0, events24h: 0 },
];

// 실시간 위험 영상 피드 — 이상 감지 카메라를 앞쪽에, 나머지는 정상 라이브로 구성
const BASE_FEEDS: VisionFeed[] = [
  { id: 'SF-01', camera: 'CAM-RX-204', zone: '반응조 상부', status: 'ok', lastFrame: '1초 전', eventId: 'SE-3101', severity: 'urgent', detail: '위험구역 무단 진입', confidence: 94, boxes: [{ label: '작업자 W-0417', kind: 'person', x: 40, y: 34, w: 14, h: 38 }], roi: { label: '위험구역 · 반응조 상부', x: 30, y: 24, w: 44, h: 56 } },
  { id: 'SF-02', camera: 'CAM-DR-118', zone: '건조기 배출부', status: 'ok', lastFrame: '1초 전', eventId: 'SE-3099', severity: 'urgent', detail: '화재·열원 감지', confidence: 92, boxes: [{ label: '열원 의심', kind: 'hazard', x: 56, y: 40, w: 20, h: 24 }] },
  { id: 'SF-03', camera: 'CAM-SF-012', zone: '분쇄 설비 접근로', status: 'ok', lastFrame: '2초 전', eventId: 'SE-3103', severity: 'warn', detail: '안전모 미착용', confidence: 96, boxes: [{ label: '안전모 미착용 W-0521', kind: 'person', x: 46, y: 30, w: 15, h: 44 }] },
  { id: 'SF-04', camera: 'CAM-PK-044', zone: '포장 구역', status: 'ok', lastFrame: '2초 전', eventId: 'SE-3092', severity: 'watch', detail: '안전조끼 미착용', confidence: 91, boxes: [{ label: '안전조끼 미착용', kind: 'person', x: 60, y: 32, w: 14, h: 42 }] },
  { id: 'SF-05', camera: 'CAM-YD-031', zone: '출하 야드', status: 'ok', lastFrame: '2초 전', boxes: [] },
  { id: 'SF-06', camera: 'CAM-TK-052', zone: '탱크 구역', status: 'ok', lastFrame: '1초 전', boxes: [] },
  { id: 'SF-07', camera: 'CAM-WH-021', zone: '원료 창고', status: 'ok', lastFrame: '3초 전', boxes: [] },
  { id: 'SF-08', camera: 'CAM-RX-205', zone: '반응조 하부', status: 'ok', lastFrame: '1초 전', boxes: [] },
  { id: 'SF-09', camera: 'CAM-SF-013', zone: '분쇄 설비 출구', status: 'ok', lastFrame: '2초 전', boxes: [] },
  { id: 'SF-10', camera: 'CAM-YD-032', zone: '출하 야드 진입로', status: 'ok', lastFrame: '1초 전', boxes: [] },
  { id: 'SF-11', camera: 'CAM-DR-119', zone: '건조기 투입부', status: 'ok', lastFrame: '2초 전', boxes: [] },
  { id: 'SF-12', camera: 'CAM-PK-045', zone: '포장 출하구', status: 'ok', lastFrame: '1초 전', boxes: [] },
  { id: 'SF-13', camera: 'CAM-WH-022', zone: '원료 창고 통로', status: 'ok', lastFrame: '2초 전', boxes: [] },
  { id: 'SF-14', camera: 'CAM-TK-053', zone: '탱크 계단', status: 'ok', lastFrame: '1초 전', boxes: [] },
  { id: 'SF-15', camera: 'CAM-UT-010', zone: '유틸리티 배관실', status: 'ok', lastFrame: '3초 전', boxes: [] },
  { id: 'SF-16', camera: 'CAM-UT-009', zone: '유틸리티실', status: 'offline', lastFrame: '4분 전', boxes: [] },
];

const BASE_INCIDENTS: Incident[] = [
  { id: 'IC-052', date: '2026-07-08', kind: 'nearMiss', zone: '출하 야드', summary: '지게차·작업자 1.2m 근접 (급정지)', action: '동선 분리 라인 보강' },
  { id: 'IC-051', date: '2026-06-24', kind: 'nearMiss', zone: '반응조 상부', summary: '미승인 접근 (5초 내 이탈)', action: '출입 표지 보완·교육' },
  { id: 'IC-049', date: '2026-01-06', kind: 'minor', zone: '분쇄 설비 접근로', summary: '경미한 찰과상 (보호구 미착용)', action: 'PPE 교육 · 접근로 정비' },
];

const BASE_REPEAT: RepeatRisk[] = [
  { zone: '반응조 상부', type: 'intrusion', count: 12, delta: 3, open: 2, lastTime: '08:02' },
  { zone: '분쇄 설비 접근로', type: 'ppe', count: 9, delta: -2, open: 1, lastTime: '08:14' },
  { zone: '출하 야드', type: 'forklift', count: 7, delta: 1, open: 0, lastTime: '07:20' },
  { zone: '건조기 배출부', type: 'fire', count: 3, delta: 2, open: 1, lastTime: '07:47' },
];

// 시간대별 합계 41건 = 오늘 총 이벤트 수(events.length)와 일치시킨다
const BASE_HOURLY = [
  { t: '00', count: 1, urgent: 0 }, { t: '01', count: 0, urgent: 0 }, { t: '02', count: 1, urgent: 0 },
  { t: '03', count: 1, urgent: 0 }, { t: '04', count: 2, urgent: 0 }, { t: '05', count: 3, urgent: 0 },
  { t: '06', count: 5, urgent: 0 }, { t: '07', count: 8, urgent: 1 }, { t: '08', count: 10, urgent: 1 },
  { t: '09', count: 10, urgent: 0 },
];

// 최근 7일 — 오늘(07-12) 41건 = events 총계
const BASE_DAILY = [
  { d: '07-06', count: 28, urgent: 2 }, { d: '07-07', count: 31, urgent: 1 }, { d: '07-08', count: 24, urgent: 3 },
  { d: '07-09', count: 35, urgent: 2 }, { d: '07-10', count: 29, urgent: 1 }, { d: '07-11', count: 33, urgent: 2 },
  { d: '07-12', count: 41, urgent: 2 },
];

// 교대조별 합계 41건
const BASE_BY_SHIFT: SafetyData['byShift'] = [
  { shift: '주간조 A', count: 24 }, { shift: '야간조 B', count: 14 }, { shift: '정비조', count: 3 },
];

// byType 표시 순서 (finalize에서 events 배열로부터 파생)
const TYPE_ORDER: EventType[] = ['ppe', 'intrusion', 'forklift', 'fire', 'stay', 'door', 'fall'];

/* ── 시나리오 ────────────────────────────────────────────────────────────── */

export type Scenario =
  | 'normal' | 'clear' | 'ppeSurge' | 'intrusion' | 'fire' | 'fall' | 'forklift'
  | 'cameraFault' | 'aiFault' | 'videoDelay' | 'noResponse' | 'escalation' | 'bulk' | 'empty' | 'apiOffline';
export const SCENARIOS: { id: Scenario; label: string }[] = [
  { id: 'normal', label: '정상 운영' },
  { id: 'ppeSurge', label: 'PPE 위반 다수' },
  { id: 'intrusion', label: '위험구역 진입' },
  { id: 'fire', label: '화재 전조' },
  { id: 'fall', label: '쓰러짐 감지' },
  { id: 'forklift', label: '지게차 근접' },
  { id: 'cameraFault', label: '카메라 장애' },
  { id: 'aiFault', label: 'Vision AI 장애' },
  { id: 'videoDelay', label: '영상 지연' },
  { id: 'noResponse', label: '담당자 미응답' },
  { id: 'escalation', label: '에스컬레이션' },
  { id: 'bulk', label: '대량 이벤트' },
  { id: 'clear', label: '이벤트 없음' },
  { id: 'empty', label: '빈 데이터' },
  { id: 'apiOffline', label: 'API 장애' },
];

/* ── 파생 지표 ───────────────────────────────────────────────────────────────
 * events 배열을 단일 진실원본으로 삼아 KPI를 파생한다. 이렇게 하면 KpiCards의
 * 숫자와 KpiModal이 그리는 목록(동일 필터)의 개수가 항상 일치한다.
 *   · 긴급   = severity==='urgent' && 미처리         (보조: 화재/진입 유형별)
 *   · PPE    = type==='ppe'                          (보조: 안전모/안전조끼/기타)
 *   · 위험구역 = type==='intrusion'                   (보조: 미확인/조치중/완료 = 총계)
 *   · 미처리  = OPEN_STATUS                           (보조: 긴급/주의/관찰 = 총계) */
function deriveKpi(events: SafetyEvent[], accidentFree: SafetyData['kpi']['accidentFree']): SafetyData['kpi'] {
  const open = events.filter((e) => OPEN_STATUS.includes(e.status));
  const urgentOpen = open.filter((e) => e.severity === 'urgent');
  const ppe = events.filter((e) => e.type === 'ppe');
  const helmet = ppe.filter((e) => e.detail.includes('안전모')).length;
  const vest = ppe.filter((e) => e.detail.includes('안전조끼')).length;
  const intr = events.filter((e) => e.type === 'intrusion');
  const actingStatus: EventStatus[] = ['assigned', 'fieldCheck', 'acting', 'escalated'];
  const intrUnconf = intr.filter((e) => e.status === 'new' || e.status === 'confirmed').length;
  const intrActing = intr.filter((e) => actingStatus.includes(e.status)).length;
  return {
    urgent: { total: urgentOpen.length, fire: urgentOpen.filter((e) => e.type === 'fire').length, intrusion: urgentOpen.filter((e) => e.type === 'intrusion').length },
    ppe: { total: ppe.length, helmet, vest, etc: ppe.length - helmet - vest },
    intrusion: { total: intr.length, unconfirmed: intrUnconf, acting: intrActing, done: intr.length - intrUnconf - intrActing },
    open: { total: open.length, urgent: urgentOpen.length, warn: open.filter((e) => e.severity === 'warn').length, watch: open.filter((e) => e.severity === 'watch').length },
    accidentFree,
  };
}

/** events 배열로부터 파생 지표(KPI·유형/구역 분포·구역 집계·카메라 24h·반복 위험
 *  미처리)를 일괄 재계산한다. base()와 각 시나리오 변경 후 마지막에 호출한다. */
function finalize(d: SafetyData): SafetyData {
  d.kpi = deriveKpi(d.events, d.kpi.accidentFree);
  // 유형별 분포 (고정 순서, 이벤트 없으면 빈 배열)
  d.byType = d.events.length ? TYPE_ORDER.map((t) => ({ type: t, count: d.events.filter((e) => e.type === t).length })) : [];
  // 구역별 분포 (건수 내림차순)
  const zc = new Map<string, number>();
  d.events.forEach((e) => zc.set(e.zone, (zc.get(e.zone) ?? 0) + 1));
  d.byZone = [...zc.entries()].map(([zone, count]) => ({ zone, count })).sort((a, b) => b.count - a.count);
  // 구역 카드 집계 (events/urgent/ppe/intrusion/lastEvent만 파생, camOk 등은 유지)
  d.zones = d.zones.map((z) => {
    const evs = d.events.filter((e) => e.zone === z.name);
    const openEvs = evs.filter((e) => OPEN_STATUS.includes(e.status));
    const times = evs.map((e) => e.time).sort();
    return {
      ...z,
      events: evs.length,
      urgent: openEvs.filter((e) => e.severity === 'urgent').length,
      ppe: evs.filter((e) => e.type === 'ppe').length,
      intrusion: evs.filter((e) => e.type === 'intrusion').length,
      lastEvent: times.length ? times[times.length - 1] : '—',
    };
  });
  // 감시 장치 24시간 이벤트 수 (CameraModal의 Stat = 목록 개수 보장)
  d.cameras = d.cameras.map((c) => ({ ...c, events24h: d.events.filter((e) => e.camera === c.id).length }));
  // 반복 위험 구역 미처리 수 (count/delta 등 주간 통계는 유지)
  d.repeatRisks = d.repeatRisks.map((r) => ({ ...r, open: d.events.filter((e) => e.zone === r.zone && e.type === r.type && OPEN_STATUS.includes(e.status)).length }));
  return d;
}

function base(): SafetyData {
  const events = [...BASE_EVENTS, ...GEN_OPEN, ...GEN_DONE].map((e) => ({ ...e, aiFacts: [...e.aiFacts], boxes: [...e.boxes], history: [...e.history] }));
  const d: SafetyData = {
    ok: true,
    freshness: { lastEvent: '09:42:18', visionAi: 'ok', camOk: 46, camTotal: 48, broadcast: 'ok' },
    kpi: {
      // finalize에서 events 배열로부터 파생한다. accidentFree만 고정값.
      urgent: { total: 0, fire: 0, intrusion: 0 },
      ppe: { total: 0, helmet: 0, vest: 0, etc: 0 },
      intrusion: { total: 0, unconfirmed: 0, acting: 0, done: 0 },
      open: { total: 0, urgent: 0, warn: 0, watch: 0 },
      accidentFree: { days: 187, best: 412, goal: 365, lastAccident: '2026-01-06', lastNearMiss: '2026-07-08' },
    },
    events,
    zones: BASE_ZONES.map((z) => ({ ...z })),
    cameras: BASE_CAMERAS.map((c) => ({ ...c })),
    visionFeeds: BASE_FEEDS.map((f) => ({ ...f, boxes: [...f.boxes] })),
    incidents: BASE_INCIDENTS.map((i) => ({ ...i })),
    repeatRisks: BASE_REPEAT.map((r) => ({ ...r })),
    hourly: BASE_HOURLY.map((h) => ({ ...h })),
    daily: BASE_DAILY.map((d2) => ({ ...d2 })),
    byType: [],
    byZone: [],
    byShift: BASE_BY_SHIFT.map((s) => ({ ...s })),
    visionDown: false,
    broadcastDown: false,
  };
  return finalize(d);
}

export function apiOfflineData(): SafetyData {
  const d = base();
  d.ok = false;
  d.errorKind = 'apiOffline';
  return d;
}

/** 쓰러짐 감지 이벤트 (fall 시나리오용) */
const FALL_EVENT: SafetyEvent = {
  id: 'SE-3110', time: '09:38', type: 'fall', detail: '작업자 쓰러짐 감지', zone: '유틸리티실', camera: 'CAM-UT-009',
  severity: 'urgent', aiConfidence: 93, status: 'new', elapsedMin: 2,
  aiFacts: [
    { label: '쓰러짐 감지 시각', value: '09:38:04' }, { label: '움직임 정지', value: '1분 50초' },
    { label: '주변 작업자', value: '없음 (1인 작업)' }, { label: '작업자 추적 ID', value: 'W-0088' },
  ],
  boxes: [{ label: '쓰러짐 W-0088', kind: 'hazard', x: 34, y: 56, w: 30, h: 20 }],
  trackId: 'W-0088', clip: true,
  history: H([['09:38', '최초 감지']]),
};

/** PPE 위반 다수 시나리오: 미처리 PPE 이벤트 12건 추가 (안전모/안전조끼 혼합) */
function ppeSurgeEvents(): SafetyEvent[] {
  return Array.from({ length: 12 }, (_, i) =>
    mk({
      id: `SE-33${10 + i}`, time: `09:${String(5 + i).padStart(2, '0')}`, type: 'ppe',
      detail: i % 3 === 0 ? '안전조끼 미착용' : '안전모 미착용',
      zone: i % 2 ? '포장 구역' : '분쇄 설비 접근로', camera: i % 2 ? 'CAM-PK-044' : 'CAM-SF-012',
      severity: i % 4 === 0 ? 'watch' : 'warn', status: 'new', ai: 90 + (i % 6), elapsedMin: 2 + i,
    }),
  );
}

/** 위험구역 진입 시나리오: 미처리 진입 이벤트 4건 추가 (1건은 긴급) */
function intrusionSurgeEvents(): SafetyEvent[] {
  return [
    mk({ id: 'SE-3405', time: '09:20', type: 'intrusion', detail: '위험구역 무단 진입', zone: '반응조 상부', camera: 'CAM-RX-204', severity: 'urgent', status: 'new', ai: 95, elapsedMin: 2 }),
    mk({ id: 'SE-3404', time: '09:12', type: 'intrusion', detail: '위험구역 무단 진입', zone: '분쇄 설비 접근로', camera: 'CAM-SF-012', severity: 'warn', status: 'confirmed', ai: 90, elapsedMin: 6 }),
    mk({ id: 'SE-3403', time: '09:05', type: 'intrusion', detail: '위험구역 무단 진입', zone: '건조기 배출부', camera: 'CAM-DR-118', severity: 'warn', status: 'new', ai: 89, elapsedMin: 4 }),
    mk({ id: 'SE-3402', time: '08:56', type: 'intrusion', detail: '위험구역 무단 진입', zone: '출하 야드', camera: 'CAM-YD-031', severity: 'warn', status: 'assigned', assignee: '이현장', ai: 88, elapsedMin: 11 }),
  ];
}

/** 화재 전조 시나리오: 두 번째 긴급 화재 이벤트 */
function fireSecondEvent(): SafetyEvent {
  return mk({ id: 'SE-3501', time: '09:30', type: 'fire', detail: '화재·열원 감지 (연기 확산)', zone: '건조기 배출부', camera: 'CAM-DR-118', severity: 'urgent', status: 'new', ai: 94, elapsedMin: 2 });
}

export function buildSafetyData(scenario: Scenario): SafetyData {
  if (scenario === 'apiOffline') return apiOfflineData();
  const d = base();
  switch (scenario) {
    case 'clear':
      // 미처리(진행 중) 이벤트 없이 처리 완료 이력만 남은 상태 — KPI는 finalize가 파생
      d.events = d.events.filter((e) => !OPEN_STATUS.includes(e.status));
      d.visionFeeds = d.visionFeeds.map((f) => ({ ...f, eventId: undefined, severity: undefined, detail: undefined, boxes: [], roi: undefined }));
      break;
    case 'empty':
      d.events = []; d.zones = []; d.cameras = []; d.visionFeeds = []; d.incidents = []; d.repeatRisks = [];
      d.hourly = []; d.daily = []; d.byShift = [];
      d.freshness = { lastEvent: '—', visionAi: 'down', camOk: 0, camTotal: 0, broadcast: 'down' };
      break; // byType/byZone/kpi는 finalize가 빈 배열/0으로 파생
    case 'ppeSurge':
      d.events = [...ppeSurgeEvents(), ...d.events];
      break;
    case 'intrusion':
      d.events = [...intrusionSurgeEvents(), ...d.events.map((e): SafetyEvent => (e.id === 'SE-3101' ? { ...e, status: 'new', elapsedMin: 1, assignee: undefined } : e))];
      break;
    case 'fire':
      d.events = [fireSecondEvent(), ...d.events.map((e): SafetyEvent =>
        e.id === 'SE-3099'
          ? { ...e, status: 'new', elapsedMin: 1, assignee: undefined, aiConfidence: 95, aiFacts: e.aiFacts.map((f) => (f.label === '확대 추세' ? { ...f, value: '확대 중 (주의)' } : f)) }
          : e,
      )];
      break;
    case 'fall':
      d.events = [{ ...FALL_EVENT, aiFacts: [...FALL_EVENT.aiFacts], boxes: [...FALL_EVENT.boxes], history: [...FALL_EVENT.history] }, ...d.events];
      d.cameras = d.cameras.map((c) => (c.id === 'CAM-UT-009' ? { ...c, status: 'ok', ai: 'ok', lastFrame: '1초 전', fps: 15 } : c));
      // 쓰러짐 감지 카메라(CAM-UT-009) 피드를 이상 감지로 전환
      d.visionFeeds = d.visionFeeds.map((f) => (f.camera === 'CAM-UT-009' ? { ...f, status: 'ok', lastFrame: '1초 전', eventId: 'SE-3110', severity: 'urgent', detail: '작업자 쓰러짐 감지', confidence: 93, boxes: [{ label: '쓰러짐 W-0088', kind: 'hazard', x: 34, y: 56, w: 30, h: 20 }] } : f));
      break;
    case 'forklift':
      d.events = d.events.map((e) => (e.id === 'SE-3096' ? { ...e, status: 'new', elapsedMin: 1, assignee: undefined, severity: 'urgent', aiFacts: e.aiFacts.map((f) => (f.label === '예상 거리' ? { ...f, value: '0.9m' } : f)) } : e));
      break;
    case 'cameraFault':
      d.freshness = { ...d.freshness, camOk: 41, camTotal: 48 };
      d.cameras = d.cameras.map((c) =>
        c.id === 'CAM-SF-012' ? { ...c, status: 'offline', ai: 'stopped', lastFrame: '3분 전', fps: 0 }
        : c.id === 'CAM-YD-031' ? { ...c, status: 'unstable', lastFrame: '22초 전', fps: 4, delaySec: 22 }
        : c,
      );
      d.visionFeeds = d.visionFeeds.map((f) => (f.camera === 'CAM-SF-012' ? { ...f, status: 'offline', lastFrame: '3분 전', eventId: undefined, severity: undefined, detail: undefined, boxes: [] } : f));
      d.zones = d.zones.map((z) => (z.id === 'Z-SF' ? { ...z, camOk: 3 } : z.id === 'Z-YD' ? { ...z, camOk: 5 } : z));
      break;
    case 'aiFault':
      d.visionDown = true;
      d.freshness = { ...d.freshness, visionAi: 'down' };
      d.cameras = d.cameras.map((c) => ({ ...c, ai: 'stopped' }));
      break;
    case 'videoDelay':
      d.freshness = { ...d.freshness, visionAi: 'delay' };
      d.cameras = d.cameras.map((c) => ({ ...c, status: c.status === 'ok' ? 'delay' : c.status, lastFrame: '18초 전', delaySec: 18, fps: 6 }));
      break;
    case 'noResponse':
      d.events = d.events.map((e) => (e.id === 'SE-3101' ? { ...e, status: 'assigned', elapsedMin: 24, history: [...e.history, { time: '08:18', label: '담당자 응답 없음 (호출 2회)' }] } : e));
      break;
    case 'escalation':
      d.events = d.events.map((e) => (e.id === 'SE-3099' ? { ...e, status: 'escalated', history: [...e.history, { time: '08:20', label: '에스컬레이션 (공장장·비상 대응팀)', by: '시스템' }] } : e));
      break;
    case 'bulk': {
      const bulk = Array.from({ length: 3 }, (_, k) => d.events.map((e, i) => ({ ...e, id: `${e.id}-B${k}${i}` }))).flat();
      d.events = [...d.events, ...bulk];
      break;
    }
    case 'normal':
    default:
      break;
  }
  return finalize(d);
}
