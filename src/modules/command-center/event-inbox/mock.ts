/**
 * ============================================================================
 * 파일: src/modules/command-center/event-inbox/mock.ts
 * 목적: 이벤트 인박스(전 도메인 통합 트리아지) 목 데이터·타입·파생 로직
 * 설명: 품질·안전·환경·예지보전·공정·자원 순환 도메인에서 발생한 이벤트를 하나의
 *       실시간 인박스로 모은다. 위험도(high/medium/low)와 처리 상태(확인 대기~
 *       완료/기각)를 분리된 축으로 다루고, 담당자·SLA(응답 기한/경과)·근거 신호·
 *       AI 신뢰도·관련 대상(카메라/라인/LOT/설비/작업지시)·원인 후보·처리 이력을
 *       가진다. KPI와 목록은 모두 events 배열에서 파생(deriveKpi)하므로 시나리오가
 *       바뀌어도 정합이 유지된다. 프론트는 백엔드 통합 API로만 데이터를 받으며
 *       장치를 직접 제어하지 않는다(조치는 요청·승인 기반).
 * 주요 export: InboxEvent, DOMAIN, RISK, INBOX_STATUS, buildInboxData, makeLiveEvent
 * ============================================================================
 */

/* ── 축 타입 ──────────────────────────────────────────────────────────────── */

/** 도메인 (사이드바 도메인 모듈과 1:1) */
export type Domain = 'quality' | 'safety' | 'environment' | 'maintenance' | 'process' | 'resource';
/** 위험도 축 */
export type Risk = 'high' | 'medium' | 'low';
/**
 * 처리 상태 축 (위험도와 독립)
 *  - new        확인 대기 (미확인)
 *  - ack        확인 (관제 확인 완료)
 *  - assigned   담당 배정
 *  - workorder  작업 지시 발행
 *  - resolved   처리 완료
 *  - dismissed  오탐·기각
 */
export type InboxStatus = 'new' | 'ack' | 'assigned' | 'workorder' | 'resolved' | 'dismissed';

/** 아직 주의가 필요한(열린) 상태 */
export const OPEN_STATUS: InboxStatus[] = ['new', 'ack', 'assigned', 'workorder'];
/** 미확인(트리아지 전) 상태 */
export const UNSEEN_STATUS: InboxStatus[] = ['new'];

/* ── 메타(라벨·톤·아이콘·연결 모듈) ─────────────────────────────────────────── */

export const DOMAIN: Record<Domain, { label: string; icon: string; tone: string; module: string }> = {
  quality: { label: '품질', icon: 'scan-search', tone: 'blue', module: 'quality' },
  safety: { label: '안전', icon: 'shield-alert', tone: 'red', module: 'safety' },
  environment: { label: '환경', icon: 'leaf', tone: 'green', module: 'environment' },
  maintenance: { label: '예지보전', icon: 'activity', tone: 'amber', module: 'maintenance' },
  process: { label: '공정', icon: 'gauge', tone: 'violet', module: 'dashboard' },
  resource: { label: '자원 순환', icon: 'recycle', tone: 'blue', module: 'resource' },
};

export const RISK: Record<Risk, { label: string; tone: string }> = {
  high: { label: 'High', tone: 'red' },
  medium: { label: 'Medium', tone: 'amber' },
  low: { label: 'Low', tone: 'green' },
};

export const INBOX_STATUS: Record<InboxStatus, { label: string; tone: string }> = {
  new: { label: '확인 대기', tone: 'red' },
  ack: { label: '확인', tone: 'amber' },
  assigned: { label: '담당 배정', tone: 'blue' },
  workorder: { label: '작업 지시', tone: 'violet' },
  resolved: { label: '처리 완료', tone: 'green' },
  dismissed: { label: '오탐·기각', tone: 'neutral' },
};

/* ── 도메인 값 ────────────────────────────────────────────────────────────── */

/** AI 추정 원인 후보 (확정 아님) */
export interface Cause {
  rank: number;
  label: string;
  source: string;
  evidence?: string;
  deviation?: string;
}

/** 처리 이력 항목 */
export interface Timeline {
  time: string;
  label: string;
  by?: string;
}

/** 관련 대상 (peek/모듈에서 열기용) */
export interface Related {
  camera?: string;
  line?: string;
  lot?: string;
  device?: string;
  workOrder?: string;
  rul?: string;
}

/** 관련 대상 종류 키 */
export type RelatedKey = keyof Related;

/** 통합 이벤트 */
export interface InboxEvent {
  id: string;
  occurredAt: string;   // 'HH:MM'
  domain: Domain;
  risk: Risk;
  status: InboxStatus;
  title: string;
  plant: string;        // 공장/사업장
  zone: string;         // 구역·라인
  signal: string;       // 근거 요약 (Vision·센서·규칙)
  aiConf: number;       // 감지/Vision 신뢰도 %
  value?: string;       // 현재값
  limit?: string;       // 기준값
  assignee?: string;    // 담당자
  elapsedMin: number;   // 발생 후 경과(분)
  slaMin: number;       // 응답 기한(분) — elapsed가 넘으면 SLA 초과
  recommend: string;    // AI 권장 조치
  related: Related;
  causes: Cause[];
  trend: number[];      // 미니 추세
  timeline: Timeline[];
}

/* ── 인박스 데이터 컨테이너 ─────────────────────────────────────────────────── */

export interface InboxKpi {
  /** 미확인(확인 대기) */
  unseen: number;
  /** 미배정(담당자 없음 & 열린 상태) */
  unassigned: number;
  /** High 위험 (열린) */
  high: number;
  /** SLA 임박(80%↑)·초과 (열린) */
  slaRisk: number;
  /** 오늘 처리율 (완료+기각 / 전체) % */
  handledPct: number;
  /** 전체 열린 건수 */
  open: number;
}

export interface InboxData {
  ok: boolean;
  freshness: { lastRecv: string; backend: 'ok' | 'delay' | 'down' };
  kpi: InboxKpi;
  events: InboxEvent[];
  /** 담당자 후보 (배정 모달) */
  assignees: string[];
}

/* ── 담당자 후보 ──────────────────────────────────────────────────────────── */
export const ASSIGNEES = ['김현장', '박선별', '이보전', '최환경', '정품질', '한안전'];

/* ── SLA 판정 헬퍼 ────────────────────────────────────────────────────────── */
/** 열린 이벤트의 SLA 상태: over(초과)·soon(80%↑ 임박)·ok */
export function slaState(e: InboxEvent): 'over' | 'soon' | 'ok' {
  if (!OPEN_STATUS.includes(e.status)) return 'ok';
  if (e.elapsedMin >= e.slaMin) return 'over';
  if (e.elapsedMin >= e.slaMin * 0.8) return 'soon';
  return 'ok';
}

/* ── 시드 이벤트 ──────────────────────────────────────────────────────────── */

let _seq = 5230;
function mk(e: Partial<InboxEvent> & Pick<InboxEvent, 'occurredAt' | 'domain' | 'risk' | 'status' | 'title' | 'zone' | 'signal'>): InboxEvent {
  const id = e.id ?? `EVT-${_seq--}`;
  return {
    id,
    plant: '구지 3공장',
    aiConf: 90,
    elapsedMin: 5,
    slaMin: 15,
    recommend: '현장 확인 후 조치하세요.',
    related: {},
    causes: [],
    trend: [],
    timeline: [{ time: e.occurredAt, label: '이벤트 감지', by: 'AI Vision' }],
    ...e,
  } as InboxEvent;
}

/** 기본 이벤트 세트 (전 도메인 혼합, 최신순) */
function baseEvents(): InboxEvent[] {
  return [
    mk({
      occurredAt: '09:12', domain: 'process', risk: 'high', status: 'new',
      title: '반응조 거품 증가 및 넘침 위험', zone: '반응·배합 2라인',
      signal: 'Vision 92% · DCS LT-204 상승', aiConf: 92, value: '레벨 88%', limit: '80% 이하',
      elapsedMin: 3, slaMin: 10,
      recommend: '반응조 투입 속도 하향·소포제 투입을 검토하세요.',
      related: { camera: 'CAM-RX-204', line: '반응·배합 2라인' },
      trend: [62, 68, 74, 79, 84, 88],
      causes: [
        { rank: 1, label: '투입 속도 과다', source: 'DCS 유량 FT-203', deviation: '정상 대비 +18%' },
        { rank: 2, label: '소포제 부족', source: '약품 탱크 레벨', evidence: 'Vision 거품 6개 트랙' },
      ],
    }),
    mk({
      occurredAt: '09:06', domain: 'environment', risk: 'medium', status: 'ack',
      title: '건조기 배출부 분진 증가', zone: '건조·집진 A',
      signal: '분진 감지 87% · 차압 9% 상승', aiConf: 87, value: '분진 8.2mg/m³', limit: '6.0mg/m³',
      assignee: '최환경', elapsedMin: 9, slaMin: 20,
      recommend: '집진 필터 차압 점검·탈진 주기 단축을 검토하세요.',
      related: { camera: 'CAM-DR-118', line: '건조·집진 A' },
      trend: [5.1, 5.6, 6.3, 7.0, 7.8, 8.2],
      timeline: [
        { time: '09:06', label: '이벤트 감지', by: 'AI Vision' },
        { time: '09:08', label: '관제 확인', by: '최환경' },
      ],
    }),
    mk({
      occurredAt: '08:58', domain: 'maintenance', risk: 'high', status: 'workorder',
      title: '밸브 V-217 누출 전조', zone: 'HCl 공급 밸브',
      signal: 'RUL 28일 · 압력 응답 지연', aiConf: 84, value: 'RUL 28일', limit: '30일 이하 경보',
      assignee: '이보전', elapsedMin: 14, slaMin: 30,
      recommend: '정비 작업 지시(밸브 점검·시일 교체)를 발행했습니다.',
      related: { camera: 'CAM-UT-048', device: 'V-217', workOrder: 'WO-2451', rul: '28일' },
      trend: [46, 42, 38, 34, 30, 28],
      causes: [
        { rank: 1, label: '시일 마모', source: '압력 응답 지연 3.2s', deviation: '정상 1.1s' },
      ],
      timeline: [
        { time: '08:58', label: '이벤트 감지', by: '예지보전' },
        { time: '09:01', label: '담당 배정', by: '이보전' },
        { time: '09:04', label: '작업 지시 발행 WO-2451', by: '이보전' },
      ],
    }),
    mk({
      occurredAt: '08:40', domain: 'quality', risk: 'medium', status: 'assigned',
      title: '포장 라벨 누락', zone: '포장·출하 B',
      signal: '제품 라벨 미검출 · LOT LNF-0726', aiConf: 96, value: '미검출', limit: '라벨 필수',
      assignee: '정품질', elapsedMin: 32, slaMin: 30,
      recommend: '해당 LOT 격리·재라벨 후 재검사를 요청하세요.',
      related: { camera: 'CAM-PK-031', line: '포장·출하 B', lot: 'LNF-0726' },
      trend: [],
      timeline: [
        { time: '08:40', label: '이벤트 감지', by: 'AI Vision' },
        { time: '08:44', label: '담당 배정', by: '정품질' },
      ],
    }),
    mk({
      occurredAt: '08:14', domain: 'safety', risk: 'low', status: 'resolved',
      title: '안전모 미착용', zone: '분쇄 설비 접근로',
      signal: 'PPE 미착용 96%', aiConf: 96,
      assignee: '한안전', elapsedMin: 0, slaMin: 15,
      recommend: '현장 방송·재교육으로 종결했습니다.',
      related: { camera: 'CAM-SF-077' },
      trend: [],
      timeline: [
        { time: '08:14', label: '이벤트 감지', by: 'AI Vision' },
        { time: '08:16', label: '현장 방송', by: '한안전' },
        { time: '08:22', label: '처리 완료', by: '한안전' },
      ],
    }),
    mk({
      occurredAt: '09:20', domain: 'resource', risk: 'high', status: 'new',
      title: 'PVC 함량 기준 초과', zone: '선별 2라인 · NIR',
      signal: 'NIR PVC 2.6% · Vision 93%', aiConf: 93, value: 'PVC 2.6%', limit: '2.0% 이하',
      elapsedMin: 2, slaMin: 10,
      recommend: '재선별 요청·해당 원료 LOT 추적을 검토하세요.',
      related: { camera: 'CAM-RC-021', line: '선별 2라인', lot: 'MAT-2261' },
      trend: [1.6, 1.8, 2.0, 2.2, 2.4, 2.6],
      causes: [
        { rank: 1, label: '혼합 원료 PVC 다량 혼입', source: 'NIR 스펙트럼', evidence: 'Vision PVC 트랙 6' },
      ],
    }),
    mk({
      occurredAt: '09:02', domain: 'quality', risk: 'high', status: 'new',
      title: '표면 스크래치 급증', zone: '검사 3라인',
      signal: 'Vision 결함 89% · 시간당 12건', aiConf: 89, value: '12건/h', limit: '5건/h',
      elapsedMin: 11, slaMin: 15,
      recommend: '이송 롤러 정렬·필름 장력을 점검하세요.',
      related: { camera: 'CAM-QC-311', line: '검사 3라인', lot: 'LNF-0731' },
      trend: [3, 4, 6, 8, 10, 12],
      causes: [
        { rank: 1, label: '이송 롤러 이물', source: '결함 위치 편중', deviation: '우측 편중 78%' },
        { rank: 2, label: '필름 장력 변동', source: 'DCS 장력 센서' },
      ],
    }),
    mk({
      occurredAt: '08:50', domain: 'maintenance', risk: 'medium', status: 'ack',
      title: '컨베이어 모터 진동 상승', zone: '분쇄 라인 M-12',
      signal: '진동 RMS 4.8mm/s · RUL 45일', aiConf: 80, value: '4.8mm/s', limit: '4.5mm/s',
      assignee: '이보전', elapsedMin: 24, slaMin: 30,
      recommend: '베어링 상태 점검·윤활 주기를 확인하세요.',
      related: { device: 'M-12', rul: '45일' },
      trend: [3.9, 4.1, 4.3, 4.5, 4.7, 4.8],
    }),
    mk({
      occurredAt: '08:35', domain: 'environment', risk: 'low', status: 'assigned',
      title: '폐수 pH 하한 근접', zone: '폐수 처리 T-3',
      signal: 'pH 6.3 · 하한 6.0', aiConf: 75, value: 'pH 6.3', limit: '6.0 이상',
      assignee: '최환경', elapsedMin: 40, slaMin: 60,
      recommend: '중화제 투입량 조정을 검토하세요.',
      related: { device: 'T-3' },
      trend: [7.1, 6.9, 6.7, 6.5, 6.4, 6.3],
    }),
    mk({
      occurredAt: '08:20', domain: 'safety', risk: 'high', status: 'workorder',
      title: '위험 구역 무단 진입', zone: '프레스 P-2 방호 구역',
      signal: 'Vision 인원 감지 94% · 방호문 열림', aiConf: 94,
      assignee: '한안전', elapsedMin: 55, slaMin: 10,
      recommend: '설비 정지 요청·출입 통제 작업 지시를 발행했습니다.',
      related: { camera: 'CAM-SF-102', device: 'P-2', workOrder: 'WO-2448' },
      trend: [],
      timeline: [
        { time: '08:20', label: '이벤트 감지', by: 'AI Vision' },
        { time: '08:21', label: '설비 정지 요청', by: '한안전' },
        { time: '08:25', label: '작업 지시 발행 WO-2448', by: '한안전' },
      ],
    }),
    mk({
      occurredAt: '07:58', domain: 'process', risk: 'medium', status: 'resolved',
      title: '건조로 온도 편차', zone: '소성 RHK-2',
      signal: 'DCS TT-501 편차 ±12℃', aiConf: 70, value: '±12℃', limit: '±8℃',
      assignee: '김현장', elapsedMin: 0, slaMin: 30,
      recommend: '버너 밸런스 조정으로 종결했습니다.',
      related: { device: 'RHK-2' },
      trend: [6, 8, 10, 12, 9, 5],
      timeline: [
        { time: '07:58', label: '이벤트 감지', by: '공정' },
        { time: '08:10', label: '처리 완료', by: '김현장' },
      ],
    }),
    mk({
      occurredAt: '07:44', domain: 'quality', risk: 'low', status: 'dismissed',
      title: '이물 오탐 (그림자)', zone: '검사 1라인',
      signal: 'Vision 이물 61% (저신뢰)', aiConf: 61,
      assignee: '정품질', elapsedMin: 0, slaMin: 20,
      recommend: '조명 반사에 의한 오탐으로 기각했습니다.',
      related: { camera: 'CAM-QC-108' },
      trend: [],
      timeline: [
        { time: '07:44', label: '이벤트 감지', by: 'AI Vision' },
        { time: '07:50', label: '오탐 기각', by: '정품질' },
      ],
    }),
    mk({
      occurredAt: '09:24', domain: 'resource', risk: 'medium', status: 'new',
      title: '금속 회수율 저하', zone: '선별 1라인 · 자력',
      signal: '회수율 78% · 목표 82%', aiConf: 82, value: '78%', limit: '82% 이상',
      elapsedMin: 1, slaMin: 20,
      recommend: '자력 선별기 벨트 속도·이격 조정을 검토하세요.',
      related: { device: 'MAG-1', line: '선별 1라인' },
      trend: [83, 82, 81, 80, 79, 78],
    }),
    mk({
      occurredAt: '09:18', domain: 'maintenance', risk: 'low', status: 'new',
      title: '집진 팬 베어링 온도 상승', zone: '집진 F-4',
      signal: '온도 68℃ · RUL 60일', aiConf: 72, value: '68℃', limit: '70℃',
      elapsedMin: 6, slaMin: 45,
      recommend: '윤활 상태·냉각 팬 동작을 점검하세요.',
      related: { device: 'F-4', rul: '60일' },
      trend: [58, 60, 62, 64, 66, 68],
    }),
    mk({
      occurredAt: '08:05', domain: 'safety', risk: 'medium', status: 'resolved',
      title: '지게차-보행자 근접', zone: '출하장 통로',
      signal: 'Vision 근접 경보 88%', aiConf: 88,
      assignee: '한안전', elapsedMin: 0, slaMin: 15,
      recommend: '동선 분리 안내로 종결했습니다.',
      related: { camera: 'CAM-SF-090' },
      trend: [],
      timeline: [
        { time: '08:05', label: '이벤트 감지', by: 'AI Vision' },
        { time: '08:12', label: '처리 완료', by: '한안전' },
      ],
    }),
    mk({
      occurredAt: '07:30', domain: 'environment', risk: 'medium', status: 'resolved',
      title: '배출 가스 SOx 상승', zone: '소각로 스택',
      signal: 'CEMS SOx 42ppm · 기준 50ppm', aiConf: 78, value: '42ppm', limit: '50ppm',
      assignee: '최환경', elapsedMin: 0, slaMin: 30,
      recommend: '탈황 설비 정상 · 관찰 후 종결했습니다.',
      related: { device: 'STACK-1' },
      trend: [30, 33, 37, 40, 42, 38],
      timeline: [
        { time: '07:30', label: '이벤트 감지', by: '환경' },
        { time: '07:55', label: '처리 완료', by: '최환경' },
      ],
    }),
  ];
}

/* ── 파생 KPI ─────────────────────────────────────────────────────────────── */

function deriveKpi(d: InboxData): InboxKpi {
  const open = d.events.filter((e) => OPEN_STATUS.includes(e.status));
  const unseen = d.events.filter((e) => e.status === 'new').length;
  const unassigned = open.filter((e) => !e.assignee).length;
  const high = open.filter((e) => e.risk === 'high').length;
  const slaRisk = open.filter((e) => slaState(e) !== 'ok').length;
  const closed = d.events.filter((e) => e.status === 'resolved' || e.status === 'dismissed').length;
  const handledPct = d.events.length ? Math.round((closed / d.events.length) * 100) : 0;
  return { unseen, unassigned, high, slaRisk, handledPct, open: open.length };
}

/** 파생 지표 재계산 (base·시나리오·상태 변경 후 호출) */
export function finalize(d: InboxData): InboxData {
  return { ...d, kpi: deriveKpi(d) };
}

/* ── base / 오프라인 ──────────────────────────────────────────────────────── */

function base(): InboxData {
  const d: InboxData = {
    ok: true,
    freshness: { lastRecv: '09:42:18', backend: 'ok' },
    kpi: { unseen: 0, unassigned: 0, high: 0, slaRisk: 0, handledPct: 0, open: 0 },
    events: baseEvents(),
    assignees: ASSIGNEES,
  };
  return finalize(d);
}

export function apiOfflineData(): InboxData {
  return { ...base(), ok: false, freshness: { lastRecv: '—', backend: 'down' } };
}

/* ── 시나리오 ─────────────────────────────────────────────────────────────── */

export type Scenario =
  | 'normal'
  | 'surge'       // 대량 유입 (신규 다수)
  | 'highRisk'    // High 위험 집중
  | 'slaBreach'   // SLA 초과 다수
  | 'calm'        // 대부분 종결
  | 'empty'       // 빈 인박스
  | 'apiOffline';

export const SCENARIOS: { id: Scenario; label: string }[] = [
  { id: 'normal', label: '정상' },
  { id: 'surge', label: '대량 유입' },
  { id: 'highRisk', label: 'High 집중' },
  { id: 'slaBreach', label: 'SLA 초과' },
  { id: 'calm', label: '대부분 종결' },
  { id: 'empty', label: '빈 인박스' },
  { id: 'apiOffline', label: 'API 오프라인' },
];

export function buildInboxData(scenario: Scenario): InboxData {
  if (scenario === 'apiOffline') return apiOfflineData();
  const d = base();

  switch (scenario) {
    case 'surge': {
      const extra: InboxEvent[] = [
        mk({ occurredAt: '09:28', domain: 'quality', risk: 'high', status: 'new', title: '연속 표면 결함', zone: '검사 2라인', signal: 'Vision 91% · 연속 8건', aiConf: 91, elapsedMin: 1, slaMin: 15, related: { camera: 'CAM-QC-208' } }),
        mk({ occurredAt: '09:27', domain: 'safety', risk: 'medium', status: 'new', title: '보호구 미착용', zone: '용접 구역', signal: 'PPE 미착용 90%', aiConf: 90, elapsedMin: 2, slaMin: 15, related: { camera: 'CAM-SF-140' } }),
        mk({ occurredAt: '09:26', domain: 'resource', risk: 'medium', status: 'new', title: '이물 증가', zone: '선별 3라인', signal: 'Vision 이물 84%', aiConf: 84, elapsedMin: 3, slaMin: 20, related: { camera: 'CAM-RC-033' } }),
        mk({ occurredAt: '09:25', domain: 'process', risk: 'high', status: 'new', title: '압력 급상승', zone: '반응조 R-1', signal: 'DCS PT-101 +22%', aiConf: 88, elapsedMin: 4, slaMin: 10, related: { device: 'R-1' } }),
        mk({ occurredAt: '09:23', domain: 'environment', risk: 'medium', status: 'new', title: '악취 감지', zone: '슬러지 저장조', signal: 'e-nose 지수 상승', aiConf: 68, elapsedMin: 5, slaMin: 30, related: { device: 'SLG-1' } }),
      ];
      d.events = [...extra, ...d.events];
      break;
    }
    case 'highRisk':
      d.events = d.events.map((e) =>
        OPEN_STATUS.includes(e.status) ? { ...e, risk: 'high' as Risk } : e,
      );
      break;
    case 'slaBreach':
      d.events = d.events.map((e) =>
        OPEN_STATUS.includes(e.status) ? { ...e, elapsedMin: e.slaMin + 12 } : e,
      );
      break;
    case 'calm':
      d.events = d.events.map((e) =>
        e.status === 'new' || e.status === 'ack' ? { ...e, status: 'resolved' as InboxStatus, assignee: e.assignee ?? '김현장' } : e,
      );
      break;
    case 'empty':
      d.events = [];
      break;
  }

  return finalize(d);
}

/* ── 라이브 이벤트 생성기 (실시간 유입 데모) ──────────────────────────────────── */

const LIVE_POOL: Array<Pick<InboxEvent, 'domain' | 'risk' | 'title' | 'zone' | 'signal' | 'aiConf' | 'slaMin' | 'recommend'> & { related: Related }> = [
  { domain: 'quality', risk: 'high', title: '치수 불량 감지', zone: '검사 4라인', signal: 'Vision 90% · 규격 이탈', aiConf: 90, slaMin: 15, recommend: '금형 정렬을 점검하세요.', related: { camera: 'CAM-QC-401' } },
  { domain: 'safety', risk: 'medium', title: '안전모 미착용', zone: '자재 반입구', signal: 'PPE 미착용 93%', aiConf: 93, slaMin: 15, recommend: '현장 방송으로 안내하세요.', related: { camera: 'CAM-SF-055' } },
  { domain: 'environment', risk: 'low', title: '소음 기준 근접', zone: '송풍기 B-2', signal: '소음 82dB · 기준 85', aiConf: 66, slaMin: 40, recommend: '방음 커버 상태를 확인하세요.', related: { device: 'B-2' } },
  { domain: 'maintenance', risk: 'medium', title: '펌프 누수 전조', zone: '냉각수 P-7', signal: '유량 -14% · RUL 40일', aiConf: 79, slaMin: 30, recommend: '실링 상태를 점검하세요.', related: { device: 'P-7', rul: '40일' } },
  { domain: 'process', risk: 'high', title: '유량 급감', zone: '이송 배관 L-9', signal: 'DCS FT-909 -30%', aiConf: 85, slaMin: 10, recommend: '배관 막힘·밸브 상태를 확인하세요.', related: { device: 'L-9' } },
  { domain: 'resource', risk: 'medium', title: '로봇 미선별 증가', zone: '선별 2라인 · 로봇', signal: '미선별 9건/h', aiConf: 81, slaMin: 20, recommend: '그리퍼 상태·픽 좌표를 점검하세요.', related: { device: 'ROB-2' } },
];

/**
 * 라이브 이벤트 1건을 생성한다. seq(호출 순번)과 clock('HH:MM')을 인자로 받아
 * Math.random/Date를 쓰지 않고 결정적으로 만든다.
 */
export function makeLiveEvent(seq: number, clock: string): InboxEvent {
  const t = LIVE_POOL[seq % LIVE_POOL.length];
  return mk({
    id: `EVT-L${seq}`,
    occurredAt: clock,
    domain: t.domain,
    risk: t.risk,
    status: 'new',
    title: t.title,
    zone: t.zone,
    signal: t.signal,
    aiConf: t.aiConf,
    elapsedMin: 0,
    slaMin: t.slaMin,
    recommend: t.recommend,
    related: t.related,
    timeline: [{ time: clock, label: '이벤트 감지', by: 'AI Vision' }],
  });
}
