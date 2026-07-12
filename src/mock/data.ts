/**
 * ============================================================================
 * 파일: src/mock/data.ts
 * 목적: 목(Mock) API가 반환할 샘플 데이터
 * 설명: 백엔드가 붙기 전까지 사용할 가짜 데이터. 실제 API 응답과 동일한 형태를
 *       유지해, 나중에 서버로 교체해도 화면 코드가 바뀌지 않도록 한다.
 * 주요 export: MOCK_CONFIG, MOCK_ME, MOCK_EVENTS
 * ============================================================================
 */

/** GET /config 응답 — 브랜딩·활성모듈·기본언어 */
export const MOCK_CONFIG = {
  branding: {
    appName: 'ZiewCore Factory AI',
    logoText: 'ZC',
    brandColor: '#009db6',
  },
  // 시스템 관리자가 켠 모듈 목록. (예시로 'data-security'는 제외해 on/off를 보여줌)
  enabledModules: [
    'dashboard',
    'live-wall',
    'event-inbox',
    'quality',
    'maintenance',
    'safety',
    'environment',
    'resource',
    'model-registry',
    'datasets',
    'label-queue',
    'ai-assistant',
    'work-orders',
    'workflow-builder',
    'escalation',
    'report-studio',
    'esg',
    'devices',
    'integrations',
    'notifications',
    'users',
    'audit',
    'modules',
    'branding',
  ],
  defaultLocale: 'ko' as const,
};

/** GET /me 응답 — 현재 사용자(시스템 관리자로 가정) */
export const MOCK_ME = {
  id: 'u-001',
  name: '김현장',
  roleLabel: '시스템 관리자',
  roles: ['admin', 'operator'],
};

/** GET /events 응답 — 실시간 이벤트 큐 샘플 */
export const MOCK_EVENTS = [
  {
    id: 'EVT-240710-0912',
    title: '반응조 거품 증가 및 넘침 위험',
    zone: '반응·배합 2라인',
    camera: 'CAM-RX-204',
    risk: 'high' as const,
    type: '공정 이상',
    signal: 'Vision 92% · DCS LT-204 상승',
    time: '09:12',
    status: '확인 대기',
  },
  {
    id: 'EVT-240710-0906',
    title: '건조기 배출부 분진 증가',
    zone: '건조·집진 A',
    camera: 'CAM-DR-118',
    risk: 'medium' as const,
    type: '환경',
    signal: '분진 감지 87% · 차압 9% 상승',
    time: '09:06',
    status: '조치 배정',
  },
  {
    id: 'EVT-240710-0858',
    title: '밸브 V-217 누출 전조',
    zone: 'HCl 공급 밸브',
    camera: 'CAM-UT-048',
    risk: 'high' as const,
    type: '예지보전',
    signal: 'RUL 28일 · 압력 응답 지연',
    time: '08:58',
    status: '작업지시',
  },
  {
    id: 'EVT-240710-0840',
    title: '포장 라벨 누락',
    zone: '포장·출하 B',
    camera: 'CAM-PK-031',
    risk: 'medium' as const,
    type: '품질',
    signal: '제품 라벨 미검출 · LOT LNF-0726',
    time: '08:40',
    status: '확인 완료',
  },
  {
    id: 'EVT-240710-0814',
    title: '안전모 미착용',
    zone: '분쇄 설비 접근로',
    camera: 'CAM-SF-077',
    risk: 'low' as const,
    type: '안전',
    signal: 'PPE 미착용 96%',
    time: '08:14',
    status: '완료',
  },
];

/**
 * GET /dashboard/kpi 응답 — 대시보드 상단 지표
 * 각 지표는 현재값(value), 전일 대비 증감(delta), 최근 추세(spark)를 가진다.
 */
export const MOCK_KPI = {
  highRisk: {
    value: 7,
    delta: 2,
    unit: '건',
    breakdown: [
      { key: 'unconfirmed', value: 4, tone: 'red' },
      { key: 'inProgress', value: 2, tone: 'amber' },
      { key: 'done', value: 1, tone: 'green' },
    ],
  },
  rulWarning: {
    value: 17,
    delta: -3,
    unit: '대',
    breakdown: [
      { key: 'd7', value: 2, tone: 'red' },
      { key: 'd30', value: 5, tone: 'amber' },
      { key: 'watch', value: 10, tone: 'neutral' },
    ],
  },
  completionRate: {
    value: 96,
    delta: 1,
    unit: '%',
    breakdown: [
      { key: 'done', value: 96, tone: 'green' },
      { key: 'incomplete', value: 4, tone: 'neutral' },
    ],
  },
  assistantHandled: {
    value: 38,
    delta: 8,
    unit: '건',
    breakdown: [
      { key: 'rootCause', value: 14, tone: 'violet' },
      { key: 'draft', value: 12, tone: 'blue' },
      { key: 'report', value: 12, tone: 'neutral' },
    ],
  },
};

/** GET /dashboard/trend 응답 — 시간대별 이벤트·감지량 추세 */
export const MOCK_TREND = [
  { hour: '00', events: 1, detect: 60 },
  { hour: '01', events: 2, detect: 75 },
  { hour: '02', events: 1, detect: 52 },
  { hour: '03', events: 3, detect: 90 },
  { hour: '04', events: 2, detect: 70 },
  { hour: '05', events: 4, detect: 110 },
  { hour: '06', events: 5, detect: 140 },
  { hour: '07', events: 6, detect: 175 },
  { hour: '08', events: 8, detect: 210 },
  { hour: '09', events: 7, detect: 190 },
];
