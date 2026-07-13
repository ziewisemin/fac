/**
 * ============================================================================
 * 파일: src/modules/workflow/work-orders/mock.ts
 * 목적: 작업 지시 관리 Mock 데이터 · 파생 · 시나리오 (단일 진실원본)
 * 설명: 작업 지시 배열(orders)이 KPI(긴급/진행 중/대기/지연/오늘 완료/주간 완료율)의
 *       단일 진실원본이다. deriveKpi로 카드 숫자를 배열에서 파생해 카드=목록 정합을
 *       유지한다. 상태/우선순위/도메인/생성 경로는 색상만이 아니라 아이콘+라벨로
 *       구분한다. 기한은 절대+상대(remainMin)로 함께 보여준다.
 *       ※ 프론트는 백엔드 통합 API로만 동작하며 설비를 직접 제어하지 않는다.
 * 주요 export: buildWoData, finalize, WO_STATUS, WO_PRIORITY, WO_DOMAIN, WO_ORIGIN, SCENARIOS, ...
 * ============================================================================
 */
import type { Tone } from '../shared/bits';

/* ── 열거 · 표시 맵 ─────────────────────────────────────────────────────────── */

export type WoStatus =
  | '초안' | '승인 대기' | '배정 대기' | '작업 대기' | '진행 중' | '현장 확인 중'
  | '일시 중단' | '완료 검토' | '완료' | '취소' | '재작업' | '지연';

export type WoPriority = 'P1' | 'P2' | 'P3' | 'P4';
export type WoDomain = '품질 검사' | '예지 보전' | '안전 관리' | '환경 관리' | '자원 순환' | '시스템 관리' | '기타';
export type WoOrigin = '사용자 직접' | '이벤트 생성' | 'AI 비서 초안' | '자동화 규칙' | '외부 시스템' | '정기 작업';
export type SlaState = '준수' | '임박' | '초과' | '해당 없음';

export const WO_STATUS: Record<WoStatus, { tone: Tone; icon: string }> = {
  '초안': { tone: 'neutral', icon: 'file-pen' },
  '승인 대기': { tone: 'amber', icon: 'shield-question' },
  '배정 대기': { tone: 'amber', icon: 'user-plus' },
  '작업 대기': { tone: 'amber', icon: 'clock' },
  '진행 중': { tone: 'blue', icon: 'loader' },
  '현장 확인 중': { tone: 'blue', icon: 'search' },
  '일시 중단': { tone: 'neutral', icon: 'pause' },
  '완료 검토': { tone: 'violet', icon: 'clipboard-check' },
  '완료': { tone: 'green', icon: 'check-circle' },
  '취소': { tone: 'neutral', icon: 'x-circle' },
  '재작업': { tone: 'red', icon: 'rotate-ccw' },
  '지연': { tone: 'red', icon: 'alert-triangle' },
};

/** 진행 중으로 간주하는 상태(작업 수행 중) */
export const ACTIVE_STATUSES: WoStatus[] = ['진행 중', '현장 확인 중'];
/** 대기로 간주하는 상태(시작 전) */
export const WAITING_STATUSES: WoStatus[] = ['배정 대기', '작업 대기'];
/** 종료 상태 */
export const CLOSED_STATUSES: WoStatus[] = ['완료', '취소'];

export const WO_PRIORITY: Record<WoPriority, { label: string; tone: Tone; icon: string }> = {
  P1: { label: 'P1 긴급', tone: 'red', icon: 'flame' },
  P2: { label: 'P2 높음', tone: 'amber', icon: 'chevrons-up' },
  P3: { label: 'P3 보통', tone: 'blue', icon: 'equal' },
  P4: { label: 'P4 낮음', tone: 'neutral', icon: 'chevron-down' },
};

export const WO_DOMAIN: Record<WoDomain, { tone: Tone; icon: string; module?: string }> = {
  '품질 검사': { tone: 'violet', icon: 'scan-search', module: 'quality' },
  '예지 보전': { tone: 'blue', icon: 'activity', module: 'maintenance' },
  '안전 관리': { tone: 'red', icon: 'shield-alert', module: 'safety' },
  '환경 관리': { tone: 'green', icon: 'leaf', module: 'environment' },
  '자원 순환': { tone: 'amber', icon: 'recycle', module: 'resource' },
  '시스템 관리': { tone: 'neutral', icon: 'settings', module: 'devices' },
  '기타': { tone: 'neutral', icon: 'dot' },
};

export const WO_ORIGIN: Record<WoOrigin, { tone: Tone; icon: string }> = {
  '사용자 직접': { tone: 'neutral', icon: 'user' },
  '이벤트 생성': { tone: 'blue', icon: 'list-checks' },
  'AI 비서 초안': { tone: 'violet', icon: 'bot' },
  '자동화 규칙': { tone: 'green', icon: 'workflow' },
  '외부 시스템': { tone: 'amber', icon: 'network' },
  '정기 작업': { tone: 'neutral', icon: 'calendar-clock' },
};

export const SLA_TONE: Record<SlaState, Tone> = { '준수': 'green', '임박': 'amber', '초과': 'red', '해당 없음': 'neutral' };

/* ── 데이터 타입 ────────────────────────────────────────────────────────────── */

export interface RelatedTarget { kind: '설비' | '이벤트' | 'LOT' | '카메라' | '배출구' | '선별 라인'; label: string; module?: string }
export interface ProgressLog { time: string; actor: string; kind: string; note: string }
export interface WoEvent { id: string; risk: string; aiVerdict: string; aiConfidence: number; occurredAt: string; module: string; sensors: string[] }
export interface WoProcedure { pre: string[]; steps: string[]; checklist: { text: string; done: boolean }[]; tools: string[]; parts: string[]; safety: string[]; needStop: boolean; needApproval: boolean }
export interface WoResult { abnormal: boolean; cause: string; action: string; parts: string; workMin: number; stopMin: number; normalized: boolean; needMore: boolean; nextCheck: string; reviewer: string; aiHit: boolean; needRework: boolean }
export interface WoAttachment { kind: '작업 전' | '작업 중' | '작업 후' | '영상' | '문서' | '보고서'; name: string }

export interface WorkOrder {
  id: string;
  title: string;
  desc: string;
  domain: WoDomain;
  type: string;
  priority: WoPriority;
  status: WoStatus;
  dept: string;
  assignee: string | null;
  creator: string;
  origin: WoOrigin;
  createdAt: string;
  startedAt?: string;
  dueAbs: string;
  dueRemainMin: number | null; // null = 완료/취소로 기한 무의미
  sla: SlaState;
  reportStage: number; // 0=없음, 1~3=단계별 보고 진행 단계
  related: RelatedTarget[];
  event?: WoEvent;
  procedure?: WoProcedure;
  progress: ProgressLog[];
  attachments: WoAttachment[];
  result?: WoResult;
  reworkCount: number;
  doneToday?: boolean;
}

export interface WoKpi {
  urgent: number; urgentDueSoon: number;
  inProgress: number; slaOkPct: number;
  waiting: number;
  delayed: number; delayedReporting: number;
  todayDone: number; todayRework: number;
  weekRatePct: number; avgHours: number; wowDelta: number;
}

export type ConnState = '정상' | '지연' | '오류' | '미연결';
export interface WoStatus2 { woApi: ConnState; extSystem: ConnState; lastSync: string; live: boolean }

export interface WoData {
  ok: boolean;
  orders: WorkOrder[];
  status: WoStatus2;
  kpi: WoKpi;
}

/* ── 기본 데이터 ────────────────────────────────────────────────────────────── */

function baseOrders(): WorkOrder[] {
  return [
    {
      id: 'WO-240712-018', title: 'V-217 밸브 이상 진동 정밀 점검', desc: 'RUL 예측 급락 및 진동 상승. 베어링·씰 상태 점검 후 필요 시 교체.',
      domain: '예지 보전', type: '정밀 점검', priority: 'P1', status: '진행 중', dept: '보전팀', assignee: '박정비', creator: 'AI 비서', origin: 'AI 비서 초안',
      createdAt: '07-12 08:40', startedAt: '07-12 09:05', dueAbs: '오늘 18:00', dueRemainMin: 180, sla: '준수', reportStage: 0,
      related: [{ kind: '설비', label: 'V-217', module: 'maintenance' }, { kind: '이벤트', label: 'EVT-240712-018', module: 'maintenance' }],
      event: { id: 'EVT-240712-018', risk: 'CRITICAL', aiVerdict: '베어링 마모 진행', aiConfidence: 88, occurredAt: '07-12 08:38', module: 'maintenance', sensors: ['진동 RMS 4.8mm/s', '온도 72℃'] },
      procedure: { pre: ['설비 정지 승인 확인', 'LOTO 적용'], steps: ['진동 측정', '베어링 상태 확인', '씰 누유 점검', '시험 운전'], checklist: [{ text: 'LOTO 적용', done: true }, { text: '진동 재측정', done: false }, { text: '시험 운전 정상', done: false }], tools: ['진동계', '토크렌치'], parts: ['베어링 6208', '오일씰'], safety: ['회전체 정지 확인', '보호구 착용'], needStop: true, needApproval: false },
      progress: [
        { time: '08:40', actor: 'AI 비서', kind: '초안 생성', note: '이벤트 기반 작업 지시 초안' },
        { time: '08:52', actor: '이팀장', kind: '배정', note: '박정비 배정' },
        { time: '09:05', actor: '박정비', kind: '작업 시작', note: '현장 도착·LOTO 적용' },
      ],
      attachments: [{ kind: '작업 전', name: 'v217_before.jpg' }], reworkCount: 0,
    },
    {
      id: 'WO-240712-017', title: '집진기 A 필터 차압 상승 대응', desc: '차압 기준 초과. 필터 교체 및 탈진 밸브 점검.',
      domain: '환경 관리', type: '필터 교체', priority: 'P2', status: '현장 확인 중', dept: '환경팀', assignee: '정환경', creator: '김관제', origin: '이벤트 생성',
      createdAt: '07-12 07:20', startedAt: '07-12 07:50', dueAbs: '오늘 15:00', dueRemainMin: 0, sla: '임박', reportStage: 1,
      related: [{ kind: '배출구', label: 'STACK-02', module: 'environment' }, { kind: '이벤트', label: 'EVT-240712-011', module: 'environment' }],
      event: { id: 'EVT-240712-011', risk: 'HIGH', aiVerdict: '필터 폐색', aiConfidence: 81, occurredAt: '07-12 07:12', module: 'environment', sensors: ['차압 2.1kPa', '먼지 42mg/m³'] },
      progress: [{ time: '07:20', actor: '김관제', kind: '생성', note: '이벤트에서 생성' }, { time: '07:35', actor: '한환경', kind: '배정', note: '정환경 배정' }, { time: '07:50', actor: '정환경', kind: '작업 시작', note: '' }],
      attachments: [], reworkCount: 0,
    },
    {
      id: 'WO-240712-015', title: '동일 LOT 라벨 인식 불량 출하 검토', desc: 'LNF-0726 라벨 오인식 3건. 출하 보류 요청 및 재검.',
      domain: '품질 검사', type: '출하 검토', priority: 'P1', status: '승인 대기', dept: '품질팀', assignee: '정품질', creator: '자동화 규칙', origin: '자동화 규칙',
      createdAt: '07-12 06:55', dueAbs: '오늘 14:00', dueRemainMin: -60, sla: '초과', reportStage: 2,
      related: [{ kind: 'LOT', label: 'LNF-0726', module: 'quality' }, { kind: '카메라', label: 'CAM-RX-204', module: 'quality' }],
      event: { id: 'EVT-240712-009', risk: 'HIGH', aiVerdict: '라벨 오인식 반복', aiConfidence: 76, occurredAt: '07-12 06:50', module: 'quality', sensors: ['불량 3건/LOT'] },
      procedure: { pre: ['출하 보류 승인 필요'], steps: ['LOT 격리', '재검', '원인 분석'], checklist: [{ text: 'LOT 격리', done: false }], tools: [], parts: [], safety: [], needStop: false, needApproval: true },
      progress: [{ time: '06:55', actor: '자동화 규칙', kind: '생성', note: '품질 불량 출하 검토 규칙' }, { time: '06:56', actor: '시스템', kind: '승인 요청', note: '출하 보류는 품질 책임자 승인 필수' }],
      attachments: [], reworkCount: 0,
    },
    {
      id: 'WO-240711-042', title: '위험구역 방책 파손 보수', desc: '남측 위험구역 방책 일부 파손. 임시 차단 후 보수.',
      domain: '안전 관리', type: '시설 보수', priority: 'P2', status: '배정 대기', dept: '안전관리', assignee: null, creator: '최안전', origin: '사용자 직접',
      createdAt: '07-12 08:10', dueAbs: '내일 10:00', dueRemainMin: 1140, sla: '준수', reportStage: 0,
      related: [{ kind: '이벤트', label: 'EVT-240711-088', module: 'safety' }],
      progress: [{ time: '08:10', actor: '최안전', kind: '생성', note: '순찰 중 발견' }],
      attachments: [{ kind: '작업 전', name: 'fence_damage.jpg' }], reworkCount: 0,
    },
    {
      id: 'WO-240711-039', title: '선별 라인 SORT-03 스크류 이물 제거', desc: '이물 끼임으로 선별 효율 저하. 이물 제거 및 정렬.',
      domain: '자원 순환', type: '이물 제거', priority: 'P3', status: '작업 대기', dept: '운영팀', assignee: '오운영', creator: '김관제', origin: '이벤트 생성',
      createdAt: '07-12 08:25', dueAbs: '오늘 20:00', dueRemainMin: 300, sla: '준수', reportStage: 0,
      related: [{ kind: '선별 라인', label: 'SORT-03', module: 'resource' }],
      progress: [{ time: '08:25', actor: '김관제', kind: '생성', note: '' }, { time: '08:30', actor: '유운영', kind: '배정', note: '오운영 배정' }],
      attachments: [], reworkCount: 0,
    },
    {
      id: 'WO-240711-036', title: '라벨 프린터 정기 점검', desc: '월간 정기 점검 및 헤드 청소.',
      domain: '품질 검사', type: '정기 점검', priority: 'P4', status: '지연', dept: '품질팀', assignee: '한품질', creator: '정기 작업', origin: '정기 작업',
      createdAt: '07-10 09:00', startedAt: '07-11 10:00', dueAbs: '어제 17:00', dueRemainMin: -900, sla: '초과', reportStage: 3,
      related: [{ kind: '설비', label: 'PRT-11', module: 'quality' }],
      progress: [{ time: '07-10 09:00', actor: '정기 작업', kind: '생성', note: '월간 정기' }, { time: '07-11 10:00', actor: '한품질', kind: '작업 시작', note: '' }, { time: '07-11 16:00', actor: '한품질', kind: '일시 중단', note: '부품 대기' }],
      attachments: [], reworkCount: 0,
    },
    {
      id: 'WO-240711-030', title: '압축기 C 오일 교환', desc: '정기 오일 교환 완료. 정상화 확인.',
      domain: '예지 보전', type: '오일 교환', priority: 'P3', status: '완료 검토', dept: '보전팀', assignee: '박정비', creator: '정기 작업', origin: '정기 작업',
      createdAt: '07-11 13:00', startedAt: '07-11 14:00', dueAbs: '오늘 12:00', dueRemainMin: -30, sla: '초과', reportStage: 0,
      related: [{ kind: '설비', label: 'CMP-C', module: 'maintenance' }],
      procedure: { pre: [], steps: ['오일 배출', '필터 교환', '오일 주입', '시험 운전'], checklist: [{ text: '오일 배출', done: true }, { text: '필터 교환', done: true }, { text: '시험 운전', done: true }], tools: ['오일건'], parts: ['오일 필터', '합성유 20L'], safety: [], needStop: true, needApproval: false },
      progress: [{ time: '13:00', actor: '정기 작업', kind: '생성', note: '' }, { time: '14:00', actor: '박정비', kind: '작업 시작', note: '' }, { time: '15:30', actor: '박정비', kind: '완료 요청', note: '결과 입력 완료' }],
      attachments: [{ kind: '작업 후', name: 'cmpc_after.jpg' }],
      result: { abnormal: false, cause: '정기 교환', action: '오일·필터 교환', parts: '오일 필터, 합성유 20L', workMin: 90, stopMin: 90, normalized: true, needMore: false, nextCheck: '08-11', reviewer: '이팀장', aiHit: true, needRework: false },
      reworkCount: 0,
    },
    {
      id: 'WO-240711-022', title: 'CAM-RX-207 초점 재조정', desc: '검사 카메라 초점 흐림. 재조정 후 검사 정확도 확인.',
      domain: '품질 검사', type: '카메라 조정', priority: 'P3', status: '완료', dept: '품질팀', assignee: '정품질', creator: '김관제', origin: '이벤트 생성',
      createdAt: '07-11 10:20', startedAt: '07-11 10:40', dueAbs: '완료', dueRemainMin: null, sla: '준수', reportStage: 0,
      related: [{ kind: '카메라', label: 'CAM-RX-207', module: 'quality' }],
      progress: [{ time: '10:20', actor: '김관제', kind: '생성', note: '' }, { time: '10:40', actor: '정품질', kind: '작업 시작', note: '' }, { time: '11:20', actor: '이팀장', kind: '완료 승인', note: '' }],
      attachments: [{ kind: '작업 후', name: 'cam207.jpg' }],
      result: { abnormal: true, cause: '초점 틀어짐', action: '초점 재조정·검사 재보정', parts: '—', workMin: 40, stopMin: 0, normalized: true, needMore: false, nextCheck: '—', reviewer: '이팀장', aiHit: true, needRework: false },
      reworkCount: 0, doneToday: true,
    },
    {
      id: 'WO-240711-018', title: '배출구 STACK-01 센서 교정', desc: 'TMS 센서 드리프트. 교정 완료.',
      domain: '환경 관리', type: '센서 교정', priority: 'P3', status: '완료', dept: '환경팀', assignee: '정환경', creator: '외부 시스템', origin: '외부 시스템',
      createdAt: '07-11 09:00', startedAt: '07-11 09:30', dueAbs: '완료', dueRemainMin: null, sla: '준수', reportStage: 0,
      related: [{ kind: '배출구', label: 'STACK-01', module: 'environment' }],
      progress: [{ time: '09:00', actor: '외부 시스템', kind: '생성', note: 'CMMS 연동' }, { time: '09:30', actor: '정환경', kind: '작업 시작', note: '' }, { time: '10:10', actor: '한환경', kind: '완료 승인', note: '' }],
      attachments: [], result: { abnormal: true, cause: '센서 드리프트', action: '교정', parts: '—', workMin: 40, stopMin: 0, normalized: true, needMore: false, nextCheck: '10-11', reviewer: '한환경', aiHit: true, needRework: false },
      reworkCount: 0, doneToday: true,
    },
    {
      id: 'WO-240710-055', title: '컨베이어 B 벨트 사행 재작업', desc: '벨트 사행 재발. 정렬 롤러 재조정 필요.',
      domain: '예지 보전', type: '벨트 정렬', priority: 'P2', status: '재작업', dept: '보전팀', assignee: '박정비', creator: '김관제', origin: '이벤트 생성',
      createdAt: '07-10 14:00', startedAt: '07-10 14:30', dueAbs: '오늘 16:00', dueRemainMin: 60, sla: '임박', reportStage: 0,
      related: [{ kind: '설비', label: 'CNV-B', module: 'maintenance' }],
      progress: [{ time: '07-10 14:00', actor: '김관제', kind: '생성', note: '' }, { time: '07-10 16:00', actor: '이팀장', kind: '재작업 요청', note: '사행 재발 — 정렬 미흡' }],
      attachments: [], reworkCount: 1,
    },
    {
      id: 'WO-240710-041', title: '야간 소음 민원 현장 점검', desc: '야간 소음 기준 초과 민원. 현장 소음 측정.',
      domain: '환경 관리', type: '현장 점검', priority: 'P3', status: '일시 중단', dept: '환경팀', assignee: '정환경', creator: '최안전', origin: '사용자 직접',
      createdAt: '07-10 20:30', startedAt: '07-10 21:00', dueAbs: '오늘 10:00', dueRemainMin: -300, sla: '초과', reportStage: 1,
      related: [{ kind: '이벤트', label: 'EVT-240710-121', module: 'environment' }],
      progress: [{ time: '20:30', actor: '최안전', kind: '생성', note: '' }, { time: '21:00', actor: '정환경', kind: '작업 시작', note: '' }, { time: '21:40', actor: '정환경', kind: '일시 중단', note: '야간 장비 대기' }],
      attachments: [], reworkCount: 0,
    },
    {
      id: 'WO-240712-020', title: '신규 설비 P-330 초기 셋업 점검', desc: '신규 도입 설비 초기 셋업 및 안전 점검.',
      domain: '시스템 관리', type: '초기 셋업', priority: 'P4', status: '초안', dept: '보전팀', assignee: null, creator: '이팀장', origin: '사용자 직접',
      createdAt: '07-12 08:55', dueAbs: '모레 09:00', dueRemainMin: 2820, sla: '해당 없음', reportStage: 0,
      related: [{ kind: '설비', label: 'P-330', module: 'devices' }],
      progress: [{ time: '08:55', actor: '이팀장', kind: '초안 작성', note: '' }],
      attachments: [], reworkCount: 0,
    },
    {
      id: 'WO-240712-013', title: '분쇄기 D 베어링 온도 상승 점검', desc: '베어링 온도 상승 추세. 윤활 상태 점검.',
      domain: '예지 보전', type: '점검', priority: 'P2', status: '작업 대기', dept: '보전팀', assignee: '한보전', creator: 'AI 비서', origin: 'AI 비서 초안',
      createdAt: '07-12 08:00', dueAbs: '오늘 17:00', dueRemainMin: 240, sla: '준수', reportStage: 0,
      related: [{ kind: '설비', label: 'CRS-D', module: 'maintenance' }, { kind: '이벤트', label: 'EVT-240712-006', module: 'maintenance' }],
      event: { id: 'EVT-240712-006', risk: 'MEDIUM', aiVerdict: '윤활 부족 가능', aiConfidence: 72, occurredAt: '07-12 07:55', module: 'maintenance', sensors: ['베어링 온도 68℃'] },
      progress: [{ time: '08:00', actor: 'AI 비서', kind: '초안 생성', note: '' }, { time: '08:20', actor: '이팀장', kind: '배정', note: '한보전 배정' }],
      attachments: [], reworkCount: 0,
    },
    {
      id: 'WO-240711-005', title: '오탐 반복 모델 재검 요청', desc: '동일 클래스 오탐 반복. 오탐 검토 큐 등록 및 재검.',
      domain: '품질 검사', type: '모델 재검', priority: 'P4', status: '취소', dept: '품질팀', assignee: 'AI 담당자', creator: '자동화 규칙', origin: '자동화 규칙',
      createdAt: '07-11 11:00', dueAbs: '취소', dueRemainMin: null, sla: '해당 없음', reportStage: 0,
      related: [{ kind: '카메라', label: 'CAM-RX-204', module: 'quality' }],
      progress: [{ time: '11:00', actor: '자동화 규칙', kind: '생성', note: '' }, { time: '11:30', actor: 'AI 담당자', kind: '작업 취소', note: '모델 버전 롤백으로 대체' }],
      attachments: [], reworkCount: 0,
    },
  ];
}

/* ── 파생 · 마감 ────────────────────────────────────────────────────────────── */

export function deriveKpi(orders: WorkOrder[]): WoKpi {
  const open = orders.filter((o) => !CLOSED_STATUSES.includes(o.status));
  const urgentList = open.filter((o) => o.priority === 'P1');
  const inProg = orders.filter((o) => ACTIVE_STATUSES.includes(o.status));
  const waiting = orders.filter((o) => WAITING_STATUSES.includes(o.status));
  const delayed = orders.filter((o) => o.status === '지연' || (o.dueRemainMin !== null && o.dueRemainMin < 0 && !CLOSED_STATUSES.includes(o.status)));
  const doneToday = orders.filter((o) => o.doneToday);
  const slaOkInProg = inProg.filter((o) => o.sla === '준수').length;

  return {
    urgent: urgentList.length,
    urgentDueSoon: urgentList.filter((o) => o.dueRemainMin !== null && o.dueRemainMin <= 240).length,
    inProgress: inProg.length,
    slaOkPct: inProg.length ? Math.round((slaOkInProg / inProg.length) * 100) : 100,
    waiting: waiting.length,
    delayed: delayed.length,
    delayedReporting: delayed.filter((o) => o.reportStage > 0).length,
    todayDone: doneToday.length,
    todayRework: orders.filter((o) => o.status === '재작업').length,
    weekRatePct: 94,
    avgHours: 5.4,
    wowDelta: 3,
  };
}

export function finalize(d: WoData): WoData {
  d.kpi = deriveKpi(d.orders);
  return d;
}

/* ── 시나리오 ──────────────────────────────────────────────────────────────── */

export type Scenario =
  | 'normal' | 'urgent' | 'dueSoon' | 'slaOver' | 'unassigned' | 'paused'
  | 'reviewWait' | 'rework' | 'extFail' | 'bulk' | 'empty' | 'error';

export const SCENARIOS: { id: Scenario; label: string }[] = [
  { id: 'normal', label: '정상 작업' },
  { id: 'urgent', label: '긴급 작업 발생' },
  { id: 'dueSoon', label: '기한 임박' },
  { id: 'slaOver', label: 'SLA 초과' },
  { id: 'unassigned', label: '담당자 미지정' },
  { id: 'paused', label: '작업 중단' },
  { id: 'reviewWait', label: '완료 검토 대기' },
  { id: 'rework', label: '재작업 요청' },
  { id: 'extFail', label: '외부 연동 실패' },
  { id: 'bulk', label: '대량 작업' },
  { id: 'empty', label: '빈 데이터' },
  { id: 'error', label: '전체 장애' },
];

function baseStatus(): WoStatus2 {
  return { woApi: '정상', extSystem: '정상', lastSync: '방금', live: true };
}

export function buildWoData(scenario: Scenario): WoData {
  if (scenario === 'error') return { ok: false, orders: [], status: { ...baseStatus(), woApi: '오류', extSystem: '오류', live: false }, kpi: deriveKpi([]) };
  if (scenario === 'empty') return finalize({ ok: true, orders: [], status: baseStatus(), kpi: deriveKpi([]) });

  let orders = baseOrders();
  const status = baseStatus();

  switch (scenario) {
    case 'urgent':
      orders = [
        { ...orders[0], priority: 'P1', status: '진행 중' },
        { ...orders[1], priority: 'P1', sla: '임박' },
        ...orders.slice(2),
      ];
      break;
    case 'dueSoon':
      orders = orders.map((o) => (CLOSED_STATUSES.includes(o.status) ? o : { ...o, dueRemainMin: o.dueRemainMin === null ? null : Math.min(o.dueRemainMin, 90), sla: 'RemainSoon' as unknown as SlaState }));
      orders = orders.map((o) => (CLOSED_STATUSES.includes(o.status) ? o : { ...o, sla: o.dueRemainMin !== null && o.dueRemainMin < 0 ? '초과' : '임박' }));
      break;
    case 'slaOver':
      orders = orders.map((o) => (CLOSED_STATUSES.includes(o.status) ? o : { ...o, dueRemainMin: o.dueRemainMin === null ? null : -120, sla: '초과', status: o.status === '진행 중' ? '지연' : o.status }));
      break;
    case 'unassigned':
      orders = orders.map((o) => (CLOSED_STATUSES.includes(o.status) ? o : { ...o, assignee: null, status: o.status === '진행 중' ? '배정 대기' : o.status }));
      break;
    case 'paused':
      orders = orders.map((o, i) => (i < 3 && !CLOSED_STATUSES.includes(o.status) ? { ...o, status: '일시 중단' } : o));
      break;
    case 'reviewWait':
      orders = orders.map((o, i) => (i < 4 && !CLOSED_STATUSES.includes(o.status) ? { ...o, status: '완료 검토' } : o));
      break;
    case 'rework':
      orders = orders.map((o, i) => (i < 3 ? { ...o, status: '재작업', reworkCount: (o.reworkCount || 0) + 1 } : o));
      break;
    case 'extFail':
      status.extSystem = '오류';
      break;
    case 'bulk': {
      const extra: WorkOrder[] = Array.from({ length: 22 }, (_, i) => ({
        ...orders[i % orders.length],
        id: `WO-BULK-${(100 + i).toString()}`,
        title: `${orders[i % orders.length].title} (대량 ${i + 1})`,
      }));
      orders = [...orders, ...extra];
      break;
    }
  }
  return finalize({ ok: true, orders, status, kpi: deriveKpi(orders) });
}
