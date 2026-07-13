/**
 * ============================================================================
 * 파일: src/modules/workflow/rules/mock.ts
 * 목적: 업무 진행 설정(자동화 규칙) Mock 데이터 · 파생 · 시나리오
 * 설명: 자동화 규칙 배열(rules)이 KPI(활성/비활성/오늘 실행/실행 실패/승인 대기/
 *       최근 7일 자동 생성)의 단일 진실원본이다. 규칙은 트리거 → 조건 → 실행 액션 →
 *       승인 수준 → 예외/중복 방지 → 실패 처리 구조를 가진다. 고위험 액션은 자동
 *       실행하지 않고 승인 요청만 생성한다. 실행 이력·충돌 감지도 포함한다.
 * 주요 export: buildRulesData, finalize, RULE_STATUS, TRIGGERS, ACTIONS, APPROVAL_LEVELS, SCENARIOS ...
 * ============================================================================
 */
import type { Tone } from '../shared/bits';

export type RuleStatus = '활성' | '비활성' | '초안' | '검토 중' | '승인 대기' | '오류' | '일시 중지';
export const RULE_STATUS: Record<RuleStatus, { tone: Tone; icon: string }> = {
  '활성': { tone: 'green', icon: 'play-circle' },
  '비활성': { tone: 'neutral', icon: 'pause-circle' },
  '초안': { tone: 'neutral', icon: 'file-pen' },
  '검토 중': { tone: 'amber', icon: 'search' },
  '승인 대기': { tone: 'amber', icon: 'shield-question' },
  '오류': { tone: 'red', icon: 'alert-triangle' },
  '일시 중지': { tone: 'amber', icon: 'pause' },
};

export type ApprovalLevel = '자동 실행' | '사용자 확인 후' | '담당 부서 승인' | '관리자 승인' | '2단계 승인';
export const APPROVAL_LEVELS: ApprovalLevel[] = ['자동 실행', '사용자 확인 후', '담당 부서 승인', '관리자 승인', '2단계 승인'];
export const APPROVAL_TONE: Record<ApprovalLevel, Tone> = {
  '자동 실행': 'green', '사용자 확인 후': 'blue', '담당 부서 승인': 'amber', '관리자 승인': 'amber', '2단계 승인': 'red',
};

export const TRIGGERS: string[] = [
  '이벤트 생성', '이벤트 등급 변경', '이벤트 미확인', 'Health 기준 도달', '이상 점수 기준 도달',
  'RUL 구간 진입', '기준 초과', '동일 이벤트 반복', '작업 기한 임박', '작업 지연', '정기 일정', '외부 시스템 이벤트', '수동 실행',
];

/** 실행 액션 카탈로그 (고위험은 highRisk=true → 자동 실행 금지) */
export interface ActionDef { id: string; label: string; group: '알림' | '업무' | '고위험'; icon: string; highRisk?: boolean }
export const ACTIONS: ActionDef[] = [
  { id: 'notify', label: '알림 생성', group: '알림', icon: 'bell' },
  { id: 'email', label: '이메일 발송', group: '알림', icon: 'mail' },
  { id: 'sms', label: 'SMS 발송', group: '알림', icon: 'message-square' },
  { id: 'mobile', label: '모바일 알림', group: '알림', icon: 'smartphone' },
  { id: 'queue', label: '관제 큐 등록', group: '알림', icon: 'list-checks' },
  { id: 'report', label: '보고서 생성 요청', group: '알림', icon: 'file-text' },
  { id: 'wo-draft', label: '작업 지시 초안 생성', group: '업무', icon: 'file-pen' },
  { id: 'wo-create', label: '작업 지시 생성 요청', group: '업무', icon: 'clipboard-list' },
  { id: 'assignee', label: '담당자 후보 추천', group: '업무', icon: 'user-search' },
  { id: 'dept', label: '담당 부서 배정', group: '업무', icon: 'users' },
  { id: 'inspect', label: '현장 점검 요청', group: '업무', icon: 'search' },
  { id: 'schedule', label: '정비 일정 제안', group: '업무', icon: 'calendar-clock' },
  { id: 'recheck', label: '재검 요청', group: '업무', icon: 'rotate-ccw' },
  { id: 'fp-queue', label: '오탐 검토 큐 등록', group: '업무', icon: 'square-dashed' },
  { id: 'hold', label: '출하 보류 요청', group: '고위험', icon: 'pause-octagon', highRisk: true },
  { id: 'isolate', label: '제품 격리 요청', group: '고위험', icon: 'box', highRisk: true },
  { id: 'line-stop', label: '라인 일시 정지 요청', group: '고위험', icon: 'power', highRisk: true },
  { id: 'broadcast', label: '현장 방송 요청', group: '고위험', icon: 'megaphone', highRisk: true },
  { id: 'rollback', label: '모델 롤백 요청', group: '고위험', icon: 'git-branch', highRisk: true },
];
export const ACTION_BY_ID: Record<string, ActionDef> = Object.fromEntries(ACTIONS.map((a) => [a.id, a]));

export interface RuleCondition { field: string; op: string; value: string }
export interface RuleExec { time: string; trigger: string; actions: string[]; approval: string; result: '성공' | '승인 대기' | '차단' | '실패' | '재시도 성공'; failReason?: string; ms: number; wo?: string }

export interface AutoRule {
  id: string;
  name: string;
  desc: string;
  domain: string;
  trigger: string;
  conditions: RuleCondition[];
  condMode: '모두 충족' | '하나 이상';
  actions: string[]; // action ids
  approval: ApprovalLevel;
  priority: number;
  status: RuleStatus;
  owner: string;
  lastRun: string;
  lastResult: '성공' | '승인 대기' | '차단' | '실패' | '없음';
  runCount: number;
  // 예외/중복 방지
  suppressMin: number;      // 동일 이벤트 재실행 억제(분)
  maxRuns: number;          // 최대 실행 횟수(0=무제한)
  nightBlock: boolean;      // 야간 실행 제한
  holidayBlock: boolean;    // 휴일 실행 제한
  skipIfWoExists: boolean;  // 관련 작업 이미 존재 시 생성 금지
  minConfidence: number;    // AI 신뢰도 미만 실행 금지
  // 실패 처리
  retry: boolean; maxRetry: number;
  history: RuleExec[];
  version: number;
}

export interface RulesKpi { active: number; inactive: number; todayRuns: number; failed: number; approvalWait: number; weekAutoWo: number }
export type ConnState = '정상' | '지연' | '오류' | '미연결';
export interface RulesStatus2 { engine: ConnState; notify: ConnState; woSystem: ConnState; lastRun: string; activeRules: number }
export interface RulesData { ok: boolean; rules: AutoRule[]; status: RulesStatus2; kpi: RulesKpi }

function baseRules(): AutoRule[] {
  return [
    {
      id: 'AR-01', name: '고위험 이벤트 대응', desc: 'CRITICAL 이벤트 발생 시 즉시 알림·관제 큐 등록·담당 부서 통보', domain: '전체',
      trigger: '이벤트 생성', conditions: [{ field: '위험도', op: '=', value: 'CRITICAL' }], condMode: '모두 충족',
      actions: ['email', 'sms', 'queue', 'dept'], approval: '자동 실행', priority: 1, status: '활성', owner: '자동화 관리자',
      lastRun: '08:38', lastResult: '성공', runCount: 42, suppressMin: 10, maxRuns: 0, nightBlock: false, holidayBlock: false, skipIfWoExists: false, minConfidence: 0,
      retry: true, maxRetry: 3, version: 4,
      history: [
        { time: '08:38', trigger: 'EVT-240712-018', actions: ['email', 'sms', 'queue'], approval: '자동', result: '성공', ms: 420 },
        { time: '07:12', trigger: 'EVT-240712-011', actions: ['email', 'queue'], approval: '자동', result: '성공', ms: 380 },
      ],
    },
    {
      id: 'AR-02', name: 'RUL 30일 이내 점검', desc: '중요도 A 설비 RUL 30일 이내 진입 시 작업 지시 초안·담당자 추천·정비 일정 제안', domain: '예지 보전',
      trigger: 'RUL 구간 진입', conditions: [{ field: '설비 중요도', op: '=', value: 'A' }, { field: '데이터 신뢰도', op: '≥', value: '80%' }], condMode: '모두 충족',
      actions: ['wo-draft', 'assignee', 'schedule'], approval: '사용자 확인 후', priority: 2, status: '활성', owner: 'AI 담당자',
      lastRun: '08:00', lastResult: '승인 대기', runCount: 18, suppressMin: 1440, maxRuns: 0, nightBlock: true, holidayBlock: true, skipIfWoExists: true, minConfidence: 80,
      retry: true, maxRetry: 2, version: 3,
      history: [{ time: '08:00', trigger: 'RUL CRS-D 28일', actions: ['wo-draft', 'assignee'], approval: '사용자 확인', result: '승인 대기', ms: 640, wo: 'WO-240712-013' }],
    },
    {
      id: 'AR-03', name: '품질 불량 출하 검토', desc: '동일 LOT 라벨 불량 3건 이상 시 품질팀 알림·출하 보류 요청 생성(품질 책임자 승인 필수)', domain: '품질 검사',
      trigger: '동일 이벤트 반복', conditions: [{ field: '동일 LOT 불량', op: '≥', value: '3건' }], condMode: '모두 충족',
      actions: ['notify', 'hold'], approval: '담당 부서 승인', priority: 1, status: '활성', owner: '품질 책임자',
      lastRun: '06:55', lastResult: '승인 대기', runCount: 6, suppressMin: 60, maxRuns: 0, nightBlock: false, holidayBlock: false, skipIfWoExists: true, minConfidence: 70,
      retry: false, maxRetry: 0, version: 2,
      history: [{ time: '06:55', trigger: 'LNF-0726', actions: ['notify', 'hold'], approval: '담당 부서 승인', result: '승인 대기', ms: 510, wo: 'WO-240712-015' }],
    },
    {
      id: 'AR-04', name: '반복 오탐 검토', desc: '동일 클래스 오탐 24시간 내 3회 시 오탐 검토 큐 등록·AI 담당자 알림', domain: '품질 검사',
      trigger: '동일 이벤트 반복', conditions: [{ field: '동일 클래스 오탐', op: '≥', value: '3회' }, { field: '기간', op: '≤', value: '24시간' }], condMode: '모두 충족',
      actions: ['fp-queue', 'notify'], approval: '자동 실행', priority: 3, status: '비활성', owner: 'AI 담당자',
      lastRun: '어제 15:20', lastResult: '성공', runCount: 11, suppressMin: 120, maxRuns: 0, nightBlock: false, holidayBlock: false, skipIfWoExists: false, minConfidence: 0,
      retry: true, maxRetry: 2, version: 5,
      history: [{ time: '어제 15:20', trigger: 'CAM-RX-204 오탐 3회', actions: ['fp-queue'], approval: '자동', result: '성공', ms: 300 }],
    },
    {
      id: 'AR-05', name: '환경 기준 초과 대응', desc: '배출 기준 초과 시 환경팀 알림·현장 점검 요청', domain: '환경 관리',
      trigger: '기준 초과', conditions: [{ field: '먼지 농도', op: '>', value: '기준' }], condMode: '하나 이상',
      actions: ['notify', 'inspect'], approval: '자동 실행', priority: 2, status: '활성', owner: '환경팀',
      lastRun: '07:12', lastResult: '성공', runCount: 23, suppressMin: 30, maxRuns: 0, nightBlock: false, holidayBlock: false, skipIfWoExists: true, minConfidence: 0,
      retry: true, maxRetry: 3, version: 2,
      history: [{ time: '07:12', trigger: 'STACK-02 차압', actions: ['notify', 'inspect'], approval: '자동', result: '성공', ms: 350, wo: 'WO-240712-017' }],
    },
    {
      id: 'AR-06', name: '작업 지연 상위 보고', desc: '작업 지시 기한 초과 시 담당 부서·관리자 알림 및 보고 단계 실행', domain: '전체',
      trigger: '작업 지연', conditions: [{ field: '기한 초과', op: '≥', value: '30분' }], condMode: '모두 충족',
      actions: ['notify', 'email'], approval: '자동 실행', priority: 2, status: '오류', owner: '자동화 관리자',
      lastRun: '09:30', lastResult: '실패', runCount: 9, suppressMin: 60, maxRuns: 0, nightBlock: false, holidayBlock: false, skipIfWoExists: false, minConfidence: 0,
      retry: true, maxRetry: 3, version: 1,
      history: [{ time: '09:30', trigger: 'WO-240711-036 지연', actions: ['email'], approval: '자동', result: '실패', failReason: '알림 발송 실패: 이메일 게이트웨이 오류', ms: 5200 }],
    },
  ];
}

export function deriveKpi(rules: AutoRule[]): RulesKpi {
  const active = rules.filter((r) => r.status === '활성');
  return {
    active: active.length,
    inactive: rules.filter((r) => ['비활성', '초안', '일시 중지'].includes(r.status)).length,
    todayRuns: rules.reduce((n, r) => n + r.history.filter((h) => !h.time.includes('어제')).length, 0),
    failed: rules.filter((r) => r.lastResult === '실패' || r.status === '오류').length,
    approvalWait: rules.filter((r) => r.lastResult === '승인 대기').length,
    weekAutoWo: rules.reduce((n, r) => n + r.history.filter((h) => h.wo).length, 0) + 5,
  };
}

export function finalize(d: RulesData): RulesData {
  d.kpi = deriveKpi(d.rules);
  d.status.activeRules = d.kpi.active;
  return d;
}

export type Scenario = 'normal' | 'autoRun' | 'condMiss' | 'approvalWait' | 'approvalReject' | 'woCreated' | 'notifyFail' | 'extFail' | 'dupBlock' | 'conflict' | 'retryOk' | 'autoStop' | 'empty' | 'error';
export const SCENARIOS: { id: Scenario; label: string }[] = [
  { id: 'normal', label: '정상 자동 실행' }, { id: 'condMiss', label: '조건 미충족' }, { id: 'approvalWait', label: '승인 필요' },
  { id: 'approvalReject', label: '승인 거절' }, { id: 'woCreated', label: '작업 지시 생성' }, { id: 'notifyFail', label: '알림 발송 실패' },
  { id: 'extFail', label: '외부 시스템 장애' }, { id: 'dupBlock', label: '중복 실행 차단' }, { id: 'conflict', label: '규칙 충돌' },
  { id: 'retryOk', label: '재시도 성공' }, { id: 'autoStop', label: '규칙 자동 중지' }, { id: 'empty', label: '빈 데이터' }, { id: 'error', label: '전체 장애' },
];

function baseStatus(): RulesStatus2 { return { engine: '정상', notify: '정상', woSystem: '정상', lastRun: '방금', activeRules: 0 }; }

export function buildRulesData(scenario: Scenario): RulesData {
  if (scenario === 'error') return { ok: false, rules: [], status: { ...baseStatus(), engine: '오류', notify: '오류', woSystem: '오류' }, kpi: deriveKpi([]) };
  if (scenario === 'empty') return finalize({ ok: true, rules: [], status: baseStatus(), kpi: deriveKpi([]) });

  let rules = baseRules();
  const status = baseStatus();
  switch (scenario) {
    case 'notifyFail': status.notify = '오류'; rules = rules.map((r) => (r.id === 'AR-06' ? r : { ...r, status: r.status })); break;
    case 'extFail': status.woSystem = '오류'; break;
    case 'approvalWait': rules = rules.map((r) => (r.approval !== '자동 실행' ? { ...r, lastResult: '승인 대기', status: '활성' } : r)); break;
    case 'autoStop': rules = rules.map((r) => (r.id === 'AR-06' ? { ...r, status: '일시 중지', lastResult: '실패' } : r)); break;
    case 'conflict': rules = [...rules, { ...rules[0], id: 'AR-07', name: '고위험 이벤트 대응(중복)', priority: 1, version: 1 }]; break;
    case 'retryOk': rules = rules.map((r) => (r.id === 'AR-06' ? { ...r, status: '활성', lastResult: '성공', history: [{ time: '09:31', trigger: '재시도', actions: ['email'], approval: '자동', result: '재시도 성공', ms: 700 }, ...r.history] } : r)); break;
  }
  return finalize({ ok: true, rules, status, kpi: deriveKpi(rules) });
}

/** 규칙 충돌 감지: 동일 트리거+동일 위험도 조건에 서로 다른/중복 규칙. */
export function detectConflicts(rules: AutoRule[]): { a: string; b: string; reason: string }[] {
  const out: { a: string; b: string; reason: string }[] = [];
  for (let i = 0; i < rules.length; i++) {
    for (let j = i + 1; j < rules.length; j++) {
      const a = rules[i], b = rules[j];
      if (a.status === '비활성' || b.status === '비활성') continue;
      if (a.trigger === b.trigger && a.domain === b.domain) {
        out.push({ a: a.name, b: b.name, reason: `동일 트리거(${a.trigger})·도메인(${a.domain}) — 중복 작업/알림 발생 가능` });
      }
    }
  }
  return out;
}
