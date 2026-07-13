/**
 * ============================================================================
 * 파일: src/modules/reports/report-mgmt/mock.ts
 * 목적: 보고서 관리 목 데이터·타입·파생 로직
 * 설명: 여러 도메인(운영·품질·예지보전·안전·환경·자원순환·AI 모델·탄소 MRV·ESG)의
 *       정보를 모아 보고서를 생성·검토·승인·배포하는 업무를 표현한다. 생성 상태·
 *       검토 상태·배포 상태를 분리된 축으로 다루고, 원천 데이터·기준 시각·버전·수신자·
 *       처리 로그를 함께 가진다. KPI와 목록은 reports 배열에서 파생(deriveKpi)하므로
 *       시나리오가 바뀌어도 정합이 유지된다. 프론트는 백엔드 통합 API로만 데이터를
 *       받으며, 공식 보고서 확정·배포는 담당자 검토·승인을 거친다.
 * 주요 export: Report, REPORT_TYPE, GEN_STATUS, buildReportData
 * ============================================================================
 */

/* ── 축 타입 ──────────────────────────────────────────────────────────────── */

/** 보고서 유형 */
export type ReportType =
  | 'operation' | 'management' | 'quality' | 'maintenance' | 'safety'
  | 'environment' | 'resource' | 'aiPerf' | 'fpImprove' | 'carbonMrv' | 'esg' | 'custom';

/** 생성 방식 */
export type GenMethod = 'autoSchedule' | 'manual' | 'eventDriven' | 'aiRequest' | 'external';

/** 생성 주기 */
export type Cycle = 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly' | 'custom';

/** 생성 상태 (데이터 집계 → 파일 생성) */
export type GenStatus = 'draft' | 'aggregating' | 'generating' | 'generated' | 'failed' | 'dataShort' | 'canceled';
/** 검토·승인 상태 */
export type ReviewStatus = 'none' | 'reviewPending' | 'reviewing' | 'changeReq' | 'approvalPending' | 'approved';
/** 배포 상태 */
export type DeployStatus = 'none' | 'scheduled' | 'deploying' | 'deployed' | 'deployFailed';

/* ── 메타 (라벨·톤·아이콘) ───────────────────────────────────────────────────── */

export const REPORT_TYPE: Record<ReportType, { label: string; icon: string; tone: string; domainModule?: string }> = {
  operation: { label: '운영 보고서', icon: 'monitor-play', tone: 'blue', domainModule: 'dashboard' },
  management: { label: '경영 보고서', icon: 'briefcase', tone: 'violet' },
  quality: { label: '품질 보고서', icon: 'scan-search', tone: 'blue', domainModule: 'quality' },
  maintenance: { label: '예지 보전 보고서', icon: 'activity', tone: 'amber', domainModule: 'maintenance' },
  safety: { label: '안전 보고서', icon: 'shield-alert', tone: 'red', domainModule: 'safety' },
  environment: { label: '환경 보고서', icon: 'leaf', tone: 'green', domainModule: 'environment' },
  resource: { label: '자원순환 보고서', icon: 'recycle', tone: 'blue', domainModule: 'resource' },
  aiPerf: { label: 'AI 모델 성능 보고서', icon: 'brain-circuit', tone: 'violet', domainModule: 'model-registry' },
  fpImprove: { label: '오탐 개선 보고서', icon: 'target', tone: 'amber', domainModule: 'label-queue' },
  carbonMrv: { label: '탄소 MRV 보고서', icon: 'gauge', tone: 'green', domainModule: 'esg' },
  esg: { label: 'ESG 보고서', icon: 'leaf', tone: 'green', domainModule: 'esg' },
  custom: { label: '사용자 정의 보고서', icon: 'file-text', tone: 'neutral' },
};

export const GEN_METHOD: Record<GenMethod, string> = {
  autoSchedule: '정기 자동 생성', manual: '사용자 수동 생성', eventDriven: '이벤트 기반 생성', aiRequest: 'AI 비서 요청', external: '외부 시스템 요청',
};

export const CYCLE: Record<Cycle, string> = {
  daily: '일간', weekly: '주간', monthly: '월간', quarterly: '분기', yearly: '연간', custom: '사용자 지정',
};

export const GEN_STATUS: Record<GenStatus, { label: string; tone: string; icon: string }> = {
  draft: { label: '초안', tone: 'neutral', icon: 'file-pen' },
  aggregating: { label: '데이터 집계 중', tone: 'blue', icon: 'loader' },
  generating: { label: '생성 중', tone: 'blue', icon: 'loader' },
  generated: { label: '생성 완료', tone: 'green', icon: 'check-circle' },
  failed: { label: '생성 실패', tone: 'red', icon: 'alert-octagon' },
  dataShort: { label: '데이터 부족', tone: 'amber', icon: 'alert-triangle' },
  canceled: { label: '취소', tone: 'neutral', icon: 'ban' },
};

export const REVIEW_STATUS: Record<ReviewStatus, { label: string; tone: string; icon: string }> = {
  none: { label: '해당 없음', tone: 'neutral', icon: 'minus' },
  reviewPending: { label: '검토 대기', tone: 'amber', icon: 'clock' },
  reviewing: { label: '검토 중', tone: 'amber', icon: 'eye' },
  changeReq: { label: '수정 요청', tone: 'red', icon: 'file-pen' },
  approvalPending: { label: '승인 대기', tone: 'amber', icon: 'clock' },
  approved: { label: '승인 완료', tone: 'green', icon: 'shield-check' },
};

export const DEPLOY_STATUS: Record<DeployStatus, { label: string; tone: string; icon: string }> = {
  none: { label: '미배포', tone: 'neutral', icon: 'minus' },
  scheduled: { label: '발송 예약', tone: 'blue', icon: 'calendar-clock' },
  deploying: { label: '배포 중', tone: 'blue', icon: 'loader' },
  deployed: { label: '배포 완료', tone: 'green', icon: 'send' },
  deployFailed: { label: '발송 실패', tone: 'red', icon: 'alert-octagon' },
};

/** 배포 채널 */
export type Channel = 'email' | 'notify' | 'download' | 'folder' | 'external';
export const CHANNEL: Record<Channel, { label: string; icon: string }> = {
  email: { label: '이메일', icon: 'mail' },
  notify: { label: '시스템 알림', icon: 'bell' },
  download: { label: '다운로드 링크', icon: 'download' },
  folder: { label: '공유 폴더', icon: 'box' },
  external: { label: '외부 시스템', icon: 'network' },
};

/* ── 값 타입 ──────────────────────────────────────────────────────────────── */

/** 원천 데이터 항목 (원본 화면으로 추적) */
export interface SourceItem {
  label: string;
  value: string;
  module?: string;   // 클릭 시 이동할 원본 모듈 id
  freshness: 'latest' | 'delay' | 'partial' | 'provisional';
  updatedAt: string;
}

/** 승인 단계 */
export interface ApprovalStep {
  name: string;      // 실무 검토 / 부서 책임자 승인 / 최종 승인
  role: string;
  assignee?: string;
  state: 'done' | 'current' | 'pending' | 'rejected';
  at?: string;
  comment?: string;
}

/** 수신자 */
export interface Recipient {
  name: string;
  dept: string;
  channel: Channel;
  state: 'pending' | 'sent' | 'failed';
}

/** 버전 이력 */
export interface Version {
  version: string;
  at: string;
  change: string;
  by: string;
  dataAsOf: string;
  review: ReviewStatus;
}

/** 처리 로그 */
export interface LogEntry {
  time: string;
  label: string;
  by?: string;
  level?: 'info' | 'warn' | 'error';
}

/** 보고서 */
export interface Report {
  id: string;
  name: string;
  desc: string;
  type: ReportType;
  domainLabel: string;         // 적용 도메인 표기
  plant: string;
  lines: string;
  period: string;              // 대상 기간
  cycle: Cycle;
  method: GenMethod;
  dataAsOf: string;            // 데이터 기준 시각
  gen: GenStatus;
  review: ReviewStatus;
  deploy: DeployStatus;
  author: string;
  reviewer?: string;
  approver?: string;
  recipientsSummary: string;   // 수신자 요약(표 표기용)
  formats: string[];           // PDF·Excel 등
  fileSize?: string;
  createdAt: string;           // 생성 시각
  nextAt?: string;             // 다음 생성 예정
  aiDraft: boolean;            // AI 초안 포함 여부
  provisional: boolean;        // 잠정 데이터 포함(경고)
  failReason?: string;
  retriable?: boolean;
  sections: string[];          // 포함 섹션
  template: string;
  sources: SourceItem[];
  approvals: ApprovalStep[];
  recipients: Recipient[];
  versions: Version[];
  logs: LogEntry[];
  pages: number;               // 미리보기 페이지 수
}

/** 템플릿 */
export interface Template {
  id: string;
  name: string;
  type: ReportType;
  domainLabel: string;
  sections: string[];
  defaultPeriod: string;
  defaultRecipients: string;
  active: boolean;
  updatedAt: string;
  usedCount: number;
  custom: boolean;
}

/** 정기 생성 일정 */
export interface Schedule {
  id: string;
  reportName: string;
  type: ReportType;
  cycle: Cycle;
  nextAt: string;         // 다음 생성 시각
  dataDeadline: string;   // 데이터 마감 시각
  reviewer?: string;
  approver?: string;
  deployAt: string;
  state: 'scheduled' | 'soon' | 'today' | 'paused';
}

/* ── KPI ─────────────────────────────────────────────────────────────────── */

export interface ReportKpi {
  weekGenerated: number;   // 이번 주 생성 완료
  weekGenerating: number;  // 생성 중
  reviewWait: number;      // 검토 대기(담당자)
  approvalWait: number;    // 승인 대기
  scheduledToday: number;  // 오늘 예정
  scheduledWeek: number;   // 이번 주 예정
  failed: number;          // 생성 실패
  retriable: number;
  deployed: number;        // 배포 완료
  templatesActive: number;
  templatesCustom: number;
}

export interface ReportData {
  ok: boolean;
  conn: {
    genServer: 'ok' | 'delay' | 'down';
    fileStore: 'ok' | 'delay' | 'down';
    mail: 'ok' | 'delay' | 'down';
    aggregate: 'ok' | 'delay' | 'down';
    lastSync: string;
  };
  kpi: ReportKpi;
  reports: Report[];
  templates: Template[];
  schedules: Schedule[];
  reviewers: string[];
  approvers: string[];
}

/* ── 후보 담당자 ──────────────────────────────────────────────────────────── */
export const REVIEWERS = ['공장장', 'ESG 담당자', 'AI 운영자', '품질 책임자', '안전 관리자', '환경 담당자'];
export const APPROVERS = ['시스템 관리자', '공장장', '부서 책임자'];

/* ── 열린(진행 중) 상태 판정 ──────────────────────────────────────────────── */
export const OPEN_REVIEW: ReviewStatus[] = ['reviewPending', 'reviewing', 'changeReq', 'approvalPending'];

/* ── 시드 ────────────────────────────────────────────────────────────────── */

const SECTIONS_OP = ['표지', 'KPI 요약', '이벤트 추세', '도메인별 현황', '조치 이력', '결론'];
const SECTIONS_ESG = ['표지', '감축량 요약', '감축원별 기여도', '활동 데이터', '검증 상태', '공시 준비'];

function baseReports(): Report[] {
  return [
    {
      id: 'RPT-2607-001', name: '월간 AI 관제 KPI 보고서', desc: '통합 관제 KPI·이벤트·조치 월간 종합',
      type: 'operation', domainLabel: '통합 관제', plant: '구지 3공장', lines: '전체', period: '2026년 6월',
      cycle: 'monthly', method: 'autoSchedule', dataAsOf: '2026-06-30 23:59',
      gen: 'generated', review: 'approved', deploy: 'deployed',
      author: 'AI 운영자', reviewer: '공장장', approver: '시스템 관리자',
      recipientsSummary: '공장장 외 8명', formats: ['PDF', 'Excel'], fileSize: '4.2MB',
      createdAt: '2026-07-01 06:00', nextAt: '2026-08-01 06:00', aiDraft: true, provisional: false,
      sections: SECTIONS_OP, template: '월간 운영 KPI 표준',
      sources: [
        { label: '이벤트 처리 건수', value: '1,284건', module: 'event-inbox', freshness: 'latest', updatedAt: '06-30 23:59' },
        { label: '조치 완료율', value: '96%', module: 'work-orders', freshness: 'latest', updatedAt: '06-30 23:59' },
        { label: '설비 Health 평균', value: '84 / 100', module: 'maintenance', freshness: 'latest', updatedAt: '06-30 23:59' },
        { label: 'AI 모델 운영 성능', value: 'mAP 0.91', module: 'model-registry', freshness: 'latest', updatedAt: '06-30 22:00' },
      ],
      approvals: [
        { name: '작성 완료', role: '작성자', assignee: 'AI 운영자', state: 'done', at: '07-01 06:10' },
        { name: '실무 검토', role: '검토자', assignee: '공장장', state: 'done', at: '07-01 09:30', comment: '이상 없음' },
        { name: '최종 승인', role: '승인자', assignee: '시스템 관리자', state: 'done', at: '07-01 10:15' },
      ],
      recipients: [
        { name: '공장장', dept: '경영', channel: 'email', state: 'sent' },
        { name: 'AI 운영팀', dept: 'AI 운영', channel: 'notify', state: 'sent' },
        { name: '보전팀', dept: '보전', channel: 'email', state: 'sent' },
      ],
      versions: [
        { version: 'v1.2', at: '2026-07-01 10:15', change: '최종 승인본', by: '시스템 관리자', dataAsOf: '06-30 23:59', review: 'approved' },
        { version: 'v1.1', at: '2026-07-01 09:30', change: '검토 반영(결론 문구)', by: '공장장', dataAsOf: '06-30 23:59', review: 'reviewing' },
        { version: 'v1.0', at: '2026-07-01 06:10', change: '자동 생성 초안', by: '시스템', dataAsOf: '06-30 23:59', review: 'reviewPending' },
      ],
      logs: [
        { time: '07-01 06:00', label: '정기 생성 시작', by: '스케줄러' },
        { time: '07-01 06:08', label: '데이터 집계 완료 (4개 도메인)', by: '집계 엔진' },
        { time: '07-01 06:10', label: 'PDF·Excel 생성 완료', by: '생성 서버' },
        { time: '07-01 10:15', label: '최종 승인 → 배포', by: '시스템 관리자' },
      ],
      pages: 18,
    },
    {
      id: 'RPT-2607-002', name: '자원순환 탄소 MRV 보고서', desc: '자원순환 부문 온실가스 감축 실적 MRV',
      type: 'carbonMrv', domainLabel: '자원순환·ESG', plant: '울산 자원순환센터', lines: '전체', period: '2026년 6월',
      cycle: 'monthly', method: 'autoSchedule', dataAsOf: '2026-06-30 23:59',
      gen: 'generated', review: 'reviewing', deploy: 'none',
      author: 'ESG 담당자', reviewer: 'ESG 담당자', approver: undefined,
      recipientsSummary: 'ESG 담당 외 5명', formats: ['PDF'], fileSize: '2.8MB',
      createdAt: '2026-07-02 09:00', nextAt: undefined, aiDraft: true, provisional: true,
      sections: SECTIONS_ESG, template: 'ESG 탄소 MRV 표준',
      sources: [
        { label: 'CO₂ 감축량', value: '2,610 tCO₂e', module: 'esg', freshness: 'provisional', updatedAt: '06-30 23:59' },
        { label: '자원 회수율', value: '82.4%', module: 'resource', freshness: 'latest', updatedAt: '06-30 23:59' },
        { label: '데이터 완전성', value: '88%', module: 'esg', freshness: 'partial', updatedAt: '06-30 23:59' },
        { label: 'SRF 생산량', value: '1,020 t', module: 'resource', freshness: 'latest', updatedAt: '06-30 23:59' },
      ],
      approvals: [
        { name: '작성 완료', role: '작성자', assignee: 'ESG 담당자', state: 'done', at: '07-02 09:10' },
        { name: '실무 검토', role: '검토자', assignee: 'ESG 담당자', state: 'current' },
        { name: '부서 책임자 승인', role: '승인자', state: 'pending' },
      ],
      recipients: [
        { name: 'ESG 담당', dept: 'ESG', channel: 'email', state: 'pending' },
        { name: '환경팀', dept: '환경', channel: 'email', state: 'pending' },
      ],
      versions: [
        { version: 'v0.9', at: '2026-07-02 09:10', change: 'AI 초안 생성 (잠정 데이터 포함)', by: '시스템', dataAsOf: '06-30 23:59', review: 'reviewing' },
      ],
      logs: [
        { time: '07-02 09:00', label: '정기 생성 시작', by: '스케줄러' },
        { time: '07-02 09:05', label: 'MRV 일부 데이터 검토 중 — 잠정값 사용', by: '집계 엔진', level: 'warn' },
        { time: '07-02 09:10', label: 'AI 초안 생성 완료', by: 'AI 비서' },
      ],
      pages: 12,
    },
    {
      id: 'RPT-2607-003', name: '오탐 개선 추세 보고서', desc: 'AI 모델 오탐·재학습 개선 주간 추세',
      type: 'fpImprove', domainLabel: 'AI 모델 관리', plant: '구지 3공장', lines: '전체', period: '최근 7일',
      cycle: 'weekly', method: 'autoSchedule', dataAsOf: '2026-07-12 08:00',
      gen: 'generated', review: 'approved', deploy: 'deployed',
      author: 'AI 운영자', reviewer: 'AI 운영자', approver: undefined,
      recipientsSummary: 'AI 운영팀', formats: ['PDF', 'CSV'], fileSize: '1.4MB',
      createdAt: '2026-07-12 08:00', nextAt: '2026-07-19 08:00', aiDraft: false, provisional: false,
      sections: ['표지', '오탐 추세', '재학습 반영', '개선 효과'], template: '주간 AI 성능 표준',
      sources: [
        { label: '오탐 관련 건수', value: '86건', module: 'label-queue', freshness: 'latest', updatedAt: '07-12 08:00' },
        { label: '재학습 반영', value: '12건', module: 'datasets', freshness: 'latest', updatedAt: '07-12 08:00' },
        { label: '모델 mAP', value: '0.91', module: 'model-registry', freshness: 'latest', updatedAt: '07-12 07:00' },
      ],
      approvals: [
        { name: '작성 완료', role: '작성자', assignee: 'AI 운영자', state: 'done', at: '07-12 08:05' },
        { name: '실무 검토', role: '검토자', assignee: 'AI 운영자', state: 'done', at: '07-12 08:20' },
      ],
      recipients: [{ name: 'AI 운영팀', dept: 'AI 운영', channel: 'notify', state: 'sent' }],
      versions: [{ version: 'v1.0', at: '2026-07-12 08:05', change: '자동 생성', by: '시스템', dataAsOf: '07-12 08:00', review: 'approved' }],
      logs: [
        { time: '07-12 08:00', label: '정기 생성 시작', by: '스케줄러' },
        { time: '07-12 08:05', label: 'PDF·CSV 생성 완료', by: '생성 서버' },
        { time: '07-12 08:20', label: '검토 완료 → 배포', by: 'AI 운영자' },
      ],
      pages: 8,
    },
    {
      id: 'RPT-2607-004', name: '설비 RUL 리스크 보고서', desc: 'RUL 30일 이내 설비 리스크 일간 요약',
      type: 'maintenance', domainLabel: '예지 보전', plant: '구지 3공장', lines: '전체', period: '2026-07-12',
      cycle: 'daily', method: 'autoSchedule', dataAsOf: '2026-07-12 06:00',
      gen: 'generating', review: 'none', deploy: 'none',
      author: '시스템', recipientsSummary: '보전팀 전체', formats: ['PDF'],
      createdAt: '2026-07-13 06:00', nextAt: '2026-07-14 06:00', aiDraft: false, provisional: false,
      sections: ['표지', 'RUL 위험 설비', '정비 권고'], template: '일간 설비 리스크 표준',
      sources: [
        { label: 'RUL ≤30일 설비', value: '17대', module: 'maintenance', freshness: 'latest', updatedAt: '07-13 06:00' },
      ],
      approvals: [{ name: '작성 완료', role: '작성자', state: 'current' }],
      recipients: [{ name: '보전팀', dept: '보전', channel: 'notify', state: 'pending' }],
      versions: [],
      logs: [
        { time: '07-13 06:00', label: '정기 생성 시작', by: '스케줄러' },
        { time: '07-13 06:01', label: '데이터 집계 중…', by: '집계 엔진' },
      ],
      pages: 0,
    },
    {
      id: 'RPT-2607-005', name: '주간 안전 관리 보고서', desc: 'PPE·위험구역·근접 이벤트 주간 종합',
      type: 'safety', domainLabel: '안전 관리', plant: '구지 3공장', lines: '전체', period: '최근 7일',
      cycle: 'weekly', method: 'manual', dataAsOf: '2026-07-12 18:00',
      gen: 'generated', review: 'reviewPending', deploy: 'none',
      author: '안전 관리자', reviewer: '안전 관리자', recipientsSummary: '안전팀 외 3명', formats: ['PDF'], fileSize: '2.1MB',
      createdAt: '2026-07-13 08:30', aiDraft: true, provisional: false,
      sections: ['표지', '안전 이벤트 요약', 'PPE 미착용', '위험 구역', '결론'], template: '주간 안전 표준',
      sources: [
        { label: '안전 이벤트', value: '42건', module: 'safety', freshness: 'latest', updatedAt: '07-12 18:00' },
        { label: 'PPE 미착용', value: '18건', module: 'safety', freshness: 'latest', updatedAt: '07-12 18:00' },
      ],
      approvals: [
        { name: '작성 완료', role: '작성자', assignee: '안전 관리자', state: 'done', at: '07-13 08:35' },
        { name: '실무 검토', role: '검토자', assignee: '안전 관리자', state: 'current' },
      ],
      recipients: [{ name: '안전팀', dept: '안전', channel: 'email', state: 'pending' }],
      versions: [{ version: 'v1.0', at: '2026-07-13 08:35', change: 'AI 초안 + 수동 보완', by: '안전 관리자', dataAsOf: '07-12 18:00', review: 'reviewPending' }],
      logs: [
        { time: '07-13 08:30', label: '수동 생성 요청', by: '안전 관리자' },
        { time: '07-13 08:35', label: 'PDF 생성 완료', by: '생성 서버' },
      ],
      pages: 10,
    },
    {
      id: 'RPT-2607-006', name: '월간 환경 배출 보고서', desc: '대기·수질·소음 배출 및 초과 이력 월간',
      type: 'environment', domainLabel: '환경 관리', plant: '구지 3공장', lines: '전체', period: '2026년 6월',
      cycle: 'monthly', method: 'autoSchedule', dataAsOf: '2026-06-30 23:59',
      gen: 'failed', review: 'none', deploy: 'none',
      author: '시스템', recipientsSummary: '환경팀 외 2명', formats: ['PDF'],
      createdAt: '2026-07-01 07:00', nextAt: '2026-08-01 07:00', aiDraft: false, provisional: false,
      failReason: 'CEMS 데이터 소스 응답 없음 — 6/28~6/30 배출 데이터 누락', retriable: true,
      sections: ['표지', '배출 요약', '초과 이력', '개선 조치'], template: '월간 환경 표준',
      sources: [
        { label: 'CEMS 배출 데이터', value: '수집 실패', module: 'environment', freshness: 'partial', updatedAt: '06-27 23:59' },
      ],
      approvals: [],
      recipients: [{ name: '환경팀', dept: '환경', channel: 'email', state: 'pending' }],
      versions: [],
      logs: [
        { time: '07-01 07:00', label: '정기 생성 시작', by: '스케줄러' },
        { time: '07-01 07:03', label: 'CEMS 데이터 소스 응답 없음', by: '집계 엔진', level: 'error' },
        { time: '07-01 07:03', label: '생성 실패 — 재시도 가능', by: '집계 엔진', level: 'error' },
      ],
      pages: 0,
    },
    {
      id: 'RPT-2607-007', name: '분기 ESG 종합 보고서', desc: 'E·S·G 통합 분기 공시용 보고서',
      type: 'esg', domainLabel: '전사 ESG', plant: '전사', lines: '전체', period: '2026년 2분기',
      cycle: 'quarterly', method: 'manual', dataAsOf: '2026-06-30 23:59',
      gen: 'generated', review: 'approvalPending', deploy: 'none',
      author: 'ESG 담당자', reviewer: 'ESG 담당자', approver: '부서 책임자',
      recipientsSummary: '경영진 외 12명', formats: ['PDF', 'Excel'], fileSize: '8.6MB',
      createdAt: '2026-07-05 14:00', aiDraft: true, provisional: false,
      sections: ['표지', 'ESG 요약', '환경(E)', '사회(S)', '지배구조(G)', '탄소 MRV', '결론'], template: '분기 ESG 공시 표준',
      sources: [
        { label: 'CO₂ 감축량(검증 완료)', value: '2,470 tCO₂e', module: 'esg', freshness: 'latest', updatedAt: '06-30 23:59' },
        { label: '안전 사고', value: '0건', module: 'safety', freshness: 'latest', updatedAt: '06-30 23:59' },
        { label: '자원 회수율', value: '82.4%', module: 'resource', freshness: 'latest', updatedAt: '06-30 23:59' },
      ],
      approvals: [
        { name: '작성 완료', role: '작성자', assignee: 'ESG 담당자', state: 'done', at: '07-05 14:20' },
        { name: '실무 검토', role: '검토자', assignee: 'ESG 담당자', state: 'done', at: '07-06 10:00' },
        { name: '부서 책임자 승인', role: '승인자', assignee: '부서 책임자', state: 'current' },
      ],
      recipients: [
        { name: '경영진', dept: '경영', channel: 'email', state: 'pending' },
        { name: 'IR팀', dept: 'IR', channel: 'folder', state: 'pending' },
      ],
      versions: [
        { version: 'v1.1', at: '2026-07-06 10:00', change: '검토 반영', by: 'ESG 담당자', dataAsOf: '06-30 23:59', review: 'approvalPending' },
        { version: 'v1.0', at: '2026-07-05 14:20', change: 'AI 초안 + 수동 편집', by: 'ESG 담당자', dataAsOf: '06-30 23:59', review: 'reviewing' },
      ],
      logs: [
        { time: '07-05 14:00', label: '수동 생성 요청', by: 'ESG 담당자' },
        { time: '07-05 14:20', label: 'PDF·Excel 생성 완료', by: '생성 서버' },
        { time: '07-06 10:00', label: '실무 검토 완료 → 승인 대기', by: 'ESG 담당자' },
      ],
      pages: 34,
    },
    {
      id: 'RPT-2607-008', name: '주간 품질 검사 보고서', desc: '양품률·결함 유형·오탐 주간 요약',
      type: 'quality', domainLabel: '품질 검사', plant: '구지 3공장', lines: '검사 1~4라인', period: '최근 7일',
      cycle: 'weekly', method: 'autoSchedule', dataAsOf: '2026-07-12 18:00',
      gen: 'dataShort', review: 'none', deploy: 'none',
      author: '시스템', recipientsSummary: '품질팀', formats: ['PDF'],
      createdAt: '2026-07-13 07:30', nextAt: '2026-07-20 07:30', aiDraft: false, provisional: false,
      failReason: '검사 3라인 데이터 8시간 누락 — 완전성 71%(기준 90%)', retriable: true,
      sections: ['표지', '양품률', '결함 유형', '결론'], template: '주간 품질 표준',
      sources: [
        { label: '검사 건수', value: '일부 누락', module: 'quality', freshness: 'partial', updatedAt: '07-12 10:00' },
      ],
      approvals: [],
      recipients: [{ name: '품질팀', dept: '품질', channel: 'email', state: 'pending' }],
      versions: [],
      logs: [
        { time: '07-13 07:30', label: '정기 생성 시작', by: '스케줄러' },
        { time: '07-13 07:32', label: '데이터 완전성 71% — 기준 미달', by: '집계 엔진', level: 'warn' },
        { time: '07-13 07:32', label: '생성 보류 — 데이터 부족', by: '집계 엔진', level: 'warn' },
      ],
      pages: 0,
    },
  ];
}

function baseTemplates(): Template[] {
  return [
    { id: 'TPL-01', name: '월간 운영 KPI 표준', type: 'operation', domainLabel: '통합 관제', sections: SECTIONS_OP, defaultPeriod: '월간', defaultRecipients: '공장장 외 8명', active: true, updatedAt: '2026-05-20', usedCount: 24, custom: false },
    { id: 'TPL-02', name: 'ESG 탄소 MRV 표준', type: 'carbonMrv', domainLabel: '자원순환·ESG', sections: SECTIONS_ESG, defaultPeriod: '월간', defaultRecipients: 'ESG 담당 외 5명', active: true, updatedAt: '2026-06-01', usedCount: 12, custom: false },
    { id: 'TPL-03', name: '주간 AI 성능 표준', type: 'aiPerf', domainLabel: 'AI 모델 관리', sections: ['표지', '오탐 추세', '재학습 반영', '개선 효과'], defaultPeriod: '주간', defaultRecipients: 'AI 운영팀', active: true, updatedAt: '2026-06-10', usedCount: 31, custom: false },
    { id: 'TPL-04', name: '일간 설비 리스크 표준', type: 'maintenance', domainLabel: '예지 보전', sections: ['표지', 'RUL 위험 설비', '정비 권고'], defaultPeriod: '일간', defaultRecipients: '보전팀 전체', active: true, updatedAt: '2026-06-15', usedCount: 58, custom: false },
    { id: 'TPL-05', name: '분기 ESG 공시 표준', type: 'esg', domainLabel: '전사 ESG', sections: ['표지', 'ESG 요약', '환경(E)', '사회(S)', '지배구조(G)', '탄소 MRV', '결론'], defaultPeriod: '분기', defaultRecipients: '경영진 외 12명', active: true, updatedAt: '2026-04-30', usedCount: 4, custom: false },
    { id: 'TPL-06', name: '현장용 안전 요약(사용자)', type: 'safety', domainLabel: '안전 관리', sections: ['표지', '안전 이벤트 요약', 'PPE 미착용'], defaultPeriod: '주간', defaultRecipients: '현장 반장', active: false, updatedAt: '2026-06-28', usedCount: 3, custom: true },
  ];
}

function baseSchedules(): Schedule[] {
  return [
    { id: 'SCH-01', reportName: '설비 RUL 리스크 보고서', type: 'maintenance', cycle: 'daily', nextAt: '2026-07-13 06:00', dataDeadline: '2026-07-13 05:30', reviewer: '보전 책임자', approver: undefined, deployAt: '2026-07-13 07:00', state: 'today' },
    { id: 'SCH-02', reportName: '주간 품질 검사 보고서', type: 'quality', cycle: 'weekly', nextAt: '2026-07-13 07:30', dataDeadline: '2026-07-13 07:00', reviewer: '품질 책임자', approver: undefined, deployAt: '2026-07-13 09:00', state: 'today' },
    { id: 'SCH-03', reportName: '주간 안전 관리 보고서', type: 'safety', cycle: 'weekly', nextAt: '2026-07-14 08:00', dataDeadline: '2026-07-14 07:30', reviewer: '안전 관리자', approver: undefined, deployAt: '2026-07-14 09:30', state: 'soon' },
    { id: 'SCH-04', reportName: '월간 AI 관제 KPI 보고서', type: 'operation', cycle: 'monthly', nextAt: '2026-08-01 06:00', dataDeadline: '2026-07-31 23:59', reviewer: '공장장', approver: '시스템 관리자', deployAt: '2026-08-01 10:00', state: 'scheduled' },
    { id: 'SCH-05', reportName: '자원순환 탄소 MRV 보고서', type: 'carbonMrv', cycle: 'monthly', nextAt: '2026-08-02 09:00', dataDeadline: '2026-08-01 23:59', reviewer: 'ESG 담당자', approver: '부서 책임자', deployAt: '미정', state: 'scheduled' },
    { id: 'SCH-06', reportName: '분기 ESG 종합 보고서', type: 'esg', cycle: 'quarterly', nextAt: '2026-10-05 14:00', dataDeadline: '2026-09-30 23:59', reviewer: 'ESG 담당자', approver: '부서 책임자', deployAt: '2026-10-08 10:00', state: 'scheduled' },
  ];
}

/* ── KPI 파생 ─────────────────────────────────────────────────────────────── */

function deriveKpi(d: ReportData): ReportKpi {
  const r = d.reports;
  const weekGenerated = r.filter((x) => x.gen === 'generated').length;
  const weekGenerating = r.filter((x) => x.gen === 'generating' || x.gen === 'aggregating').length;
  const reviewWait = r.filter((x) => x.review === 'reviewPending' || x.review === 'reviewing').length;
  const approvalWait = r.filter((x) => x.review === 'approvalPending').length;
  const failed = r.filter((x) => x.gen === 'failed' || x.gen === 'dataShort').length;
  const retriable = r.filter((x) => (x.gen === 'failed' || x.gen === 'dataShort') && x.retriable).length;
  const deployed = r.filter((x) => x.deploy === 'deployed').length;
  const scheduledToday = d.schedules.filter((s) => s.state === 'today').length;
  const scheduledWeek = d.schedules.filter((s) => s.state === 'today' || s.state === 'soon').length;
  const templatesActive = d.templates.filter((t) => t.active).length;
  const templatesCustom = d.templates.filter((t) => t.custom).length;
  return { weekGenerated, weekGenerating, reviewWait, approvalWait, scheduledToday, scheduledWeek, failed, retriable, deployed, templatesActive, templatesCustom };
}

export function finalize(d: ReportData): ReportData {
  return { ...d, kpi: deriveKpi(d) };
}

function base(): ReportData {
  const d: ReportData = {
    ok: true,
    conn: { genServer: 'ok', fileStore: 'ok', mail: 'ok', aggregate: 'ok', lastSync: '09:42:18' },
    kpi: {} as ReportKpi,
    reports: baseReports(),
    templates: baseTemplates(),
    schedules: baseSchedules(),
    reviewers: REVIEWERS,
    approvers: APPROVERS,
  };
  return finalize(d);
}

export function apiOfflineData(): ReportData {
  return { ...base(), ok: false, conn: { genServer: 'down', fileStore: 'down', mail: 'down', aggregate: 'down', lastSync: '—' } };
}

/* ── 시나리오 ─────────────────────────────────────────────────────────────── */

export type Scenario =
  | 'normal' | 'generating' | 'reviewWait' | 'approvalWait' | 'changeReq'
  | 'genFail' | 'dataShort' | 'mailFail' | 'storeDown' | 'bulk' | 'empty' | 'apiOffline';

export const SCENARIOS: { id: Scenario; label: string }[] = [
  { id: 'normal', label: '정상' },
  { id: 'generating', label: '생성 중' },
  { id: 'reviewWait', label: '검토 대기' },
  { id: 'approvalWait', label: '승인 대기' },
  { id: 'changeReq', label: '수정 요청' },
  { id: 'genFail', label: '생성 실패' },
  { id: 'dataShort', label: '데이터 부족' },
  { id: 'mailFail', label: '메일 발송 실패' },
  { id: 'storeDown', label: '저장소 장애' },
  { id: 'bulk', label: '대량 보고서' },
  { id: 'empty', label: '빈 데이터' },
  { id: 'apiOffline', label: 'API 오프라인' },
];

export function buildReportData(scenario: Scenario): ReportData {
  if (scenario === 'apiOffline') return apiOfflineData();
  const d = base();

  switch (scenario) {
    case 'generating':
      d.reports = d.reports.map((r, i) => (i < 3 ? { ...r, gen: 'generating', review: 'none', deploy: 'none' } : r));
      break;
    case 'reviewWait':
      d.reports = d.reports.map((r) => (r.gen === 'generated' ? { ...r, review: 'reviewPending', deploy: 'none' } : r));
      break;
    case 'approvalWait':
      d.reports = d.reports.map((r) => (r.gen === 'generated' ? { ...r, review: 'approvalPending', deploy: 'none' } : r));
      break;
    case 'changeReq':
      d.reports = d.reports.map((r, i) => (i < 2 && r.gen === 'generated' ? { ...r, review: 'changeReq', deploy: 'none' } : r));
      break;
    case 'genFail':
      d.reports = d.reports.map((r, i) => (i < 3 ? { ...r, gen: 'failed', review: 'none', deploy: 'none', retriable: true, failReason: r.failReason ?? '데이터 소스 응답 없음 — 재시도 가능' } : r));
      break;
    case 'dataShort':
      d.reports = d.reports.map((r, i) => (i < 3 ? { ...r, gen: 'dataShort', review: 'none', deploy: 'none', retriable: true, failReason: r.failReason ?? '데이터 완전성 기준 미달' } : r));
      break;
    case 'mailFail':
      d.conn.mail = 'down';
      d.reports = d.reports.map((r) => (r.deploy === 'deployed' ? { ...r, deploy: 'deployFailed' } : r));
      break;
    case 'storeDown':
      d.conn.fileStore = 'down';
      break;
    case 'bulk': {
      const extra: Report[] = Array.from({ length: 10 }).map((_, i) => {
        const b = d.reports[i % d.reports.length];
        return { ...b, id: `RPT-2607-1${(i + 10).toString().padStart(2, '0')}`, name: `${b.name} (${i + 1})` };
      });
      d.reports = [...d.reports, ...extra];
      break;
    }
    case 'empty':
      d.reports = [];
      d.schedules = [];
      break;
  }

  return finalize(d);
}
