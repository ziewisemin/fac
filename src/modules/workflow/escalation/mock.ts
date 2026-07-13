/**
 * ============================================================================
 * 파일: src/modules/workflow/escalation/mock.ts
 * 목적: 단계별 보고 정책 Mock 데이터 · 파생 · 시나리오
 * 설명: 정책 배열(policies)과 진행 중 보고 배열(live)이 KPI(활성 정책/보고 진행 중/
 *       미확인 이벤트/보고 실패/당직 미설정/오늘 최고 보고 단계)의 단일 진실원본이다.
 *       정책은 위험도·업무 유형별 단계(0~3단계) 보고 흐름과 주간·야간·휴일 담당자,
 *       알림 채널을 정의한다. "단계별 보고"는 미확인·미조치 상태가 지속될 때 상위
 *       담당자에게 순차적으로 알리는 절차다(에스컬레이션).
 * 주요 export: buildEscData, finalize, POLICY_STATUS, CHANNEL_TONE, REPORT_STATE, SCENARIOS ...
 * ============================================================================
 */
import type { Tone } from '../shared/bits';

export type PolicyStatus = '활성' | '비활성' | '초안' | '검토 중';
export const POLICY_STATUS: Record<PolicyStatus, { tone: Tone; icon: string }> = {
  '활성': { tone: 'green', icon: 'play-circle' }, '비활성': { tone: 'neutral', icon: 'pause-circle' }, '초안': { tone: 'neutral', icon: 'file-pen' }, '검토 중': { tone: 'amber', icon: 'search' },
};

export type ChannelState = '정상' | '지연' | '실패' | '설정 없음' | '테스트 필요';
export const CHANNEL_TONE: Record<ChannelState, Tone> = { '정상': 'green', '지연': 'amber', '실패': 'red', '설정 없음': 'neutral', '테스트 필요': 'amber' };

export type ReportState = '대기' | '1단계 진행' | '2단계 진행' | '3단계 진행' | '수신 확인' | '응답 없음' | '종료' | '실패';
export const REPORT_STATE: Record<ReportState, { tone: Tone; icon: string }> = {
  '대기': { tone: 'neutral', icon: 'clock' }, '1단계 진행': { tone: 'blue', icon: 'bell' }, '2단계 진행': { tone: 'amber', icon: 'bell-ring' },
  '3단계 진행': { tone: 'red', icon: 'siren' }, '수신 확인': { tone: 'green', icon: 'check-circle' }, '응답 없음': { tone: 'red', icon: 'bell-off' }, '종료': { tone: 'neutral', icon: 'square' }, '실패': { tone: 'red', icon: 'x-circle' },
};

export const CHANNELS = ['앱 알림', '이메일', 'SMS', '메신저', '전화 연결', '관제 배너', '현장 방송'];

export interface Stage { level: number; name: string; startCond: string; delayMin: number; recipients: string[]; channels: string[]; repeat: number; repeatMin: number; needConfirm: boolean }
export interface Schedule { dayStart: string; dayEnd: string; dayOwner: string; nightOwner: string; holidayOwner: string; backup: string; dutyLinked: boolean }

export interface EscPolicy {
  id: string; name: string; desc: string; domain: string; target: string; risk: string; status: PolicyStatus;
  stages: Stage[]; schedule: Schedule; channels: string[]; endConds: string[];
  lastRun: string; owner: string; version: number;
}

export interface LiveEsc {
  id: string; target: string; targetType: '이벤트' | '작업 지시'; policyName: string;
  currentStage: number; state: ReportState; startedAt: string; lastNotifiedAt: string; nextAt: string;
  recipient: string; confirmed: boolean; assignee: string;
}

export interface ChannelStatus { name: string; state: ChannelState }
export interface EscExec { time: string; policy: string; target: string; stage: number; recipient: string; channel: string; result: '발송' | '수신 확인' | '실패' | '응답 없음'; failReason?: string; confirmedAt?: string }

export interface EscKpi { activePolicies: number; reportingNow: number; unconfirmed: number; reportFail: number; dutyUnset: number; todayMaxStage: number }
export type ConnState = '정상' | '지연' | '오류' | '미연결';
export interface EscStatus2 { engine: ConnState; channels: ConnState; duty: ConnState; lastRun: string; activePolicies: number }
export interface EscData { ok: boolean; policies: EscPolicy[]; live: LiveEsc[]; channelStatus: ChannelStatus[]; history: EscExec[]; status: EscStatus2; kpi: EscKpi }

function stage(level: number, name: string, startCond: string, delayMin: number, recipients: string[], channels: string[], repeat = 1, repeatMin = 5, needConfirm = true): Stage {
  return { level, name, startCond, delayMin, recipients, channels, repeat, repeatMin, needConfirm };
}

function basePolicies(): EscPolicy[] {
  const schedule = (dayOwner: string, nightOwner: string, holidayOwner: string, backup: string, dutyLinked = true): Schedule => ({ dayStart: '08:00', dayEnd: '20:00', dayOwner, nightOwner, holidayOwner, backup, dutyLinked });
  return [
    {
      id: 'EP-01', name: 'CRITICAL 이벤트 보고', desc: 'CRITICAL 이벤트 미확인 시 현장 책임자 → 부서장 → 공장장 순차 보고', domain: '전체', target: 'CRITICAL 이벤트', risk: 'CRITICAL', status: '활성',
      stages: [
        stage(0, '최초 담당자', '이벤트 생성 즉시', 1, ['담당자'], ['앱 알림', 'SMS']),
        stage(1, '현장 책임자', '5분 미확인', 5, ['라인 책임자'], ['앱 알림', 'SMS', '전화 연결']),
        stage(2, '부서장', '10분 미확인', 10, ['부서장'], ['SMS', '전화 연결']),
        stage(3, '공장장·비상 대응팀', '15분 미조치', 15, ['공장장', '비상 대응팀'], ['SMS', '전화 연결', '관제 배너']),
      ],
      schedule: schedule('김관제', '야간 당직 안전관리자', '휴일 당직자', '한관제'), channels: ['앱 알림', 'SMS', '전화 연결', '관제 배너'], endConds: ['이벤트 확인', '작업 시작', '정상화 확인', '관리자 종료'], lastRun: '08:38', owner: '시스템 관리자', version: 5,
    },
    {
      id: 'EP-02', name: '안전 PPE 위반 보고', desc: 'PPE 미착용/위험구역 진입 미확인 시 안전관리자 → 안전팀장 보고', domain: '안전 관리', target: '안전 PPE 위반', risk: 'HIGH', status: '활성',
      stages: [
        stage(0, '안전관리자', '즉시', 0, ['안전관리자'], ['앱 알림', 'SMS']),
        stage(1, '안전팀장', '10분 미확인', 10, ['안전팀장'], ['SMS', '전화 연결']),
        stage(2, '공장장', '20분 미조치', 20, ['공장장'], ['전화 연결']),
      ],
      schedule: schedule('최안전', '야간 당직 안전관리자', '휴일 안전 당직', '안전팀'), channels: ['앱 알림', 'SMS', '전화 연결'], endConds: ['이벤트 확인', '현장 조치'], lastRun: '어제 22:10', owner: '안전 담당자', version: 3,
    },
    {
      id: 'EP-03', name: 'RUL 7일 이내 보고', desc: 'RUL 7일 이내 설비 미조치 시 보전팀장 → 설비 임원 보고', domain: '예지 보전', target: 'RUL 7일 이내', risk: 'HIGH', status: '활성',
      stages: [
        stage(0, '보전 담당자', '즉시', 0, ['보전 담당자'], ['앱 알림']),
        stage(1, '보전팀장', '4시간 미조치', 240, ['보전팀장'], ['앱 알림', '이메일']),
        stage(2, '설비 담당 임원', '1일 미조치', 1440, ['설비 임원'], ['이메일']),
      ],
      schedule: schedule('박정비', '—', '—', '한보전', false), channels: ['앱 알림', '이메일'], endConds: ['작업 시작', '정비 완료'], lastRun: '07-11 09:00', owner: 'AI 담당자', version: 2,
    },
    {
      id: 'EP-04', name: '환경 기준 초과 보고', desc: '배출 기준 초과 미조치 시 환경팀 → 환경팀장 → 공장장 보고', domain: '환경 관리', target: '환경 기준 초과', risk: 'HIGH', status: '활성',
      stages: [
        stage(0, '환경 담당자', '즉시', 0, ['환경 담당자'], ['앱 알림', 'SMS']),
        stage(1, '환경팀장', '15분 미확인', 15, ['환경팀장'], ['SMS']),
        stage(2, '공장장', '30분 미조치', 30, ['공장장'], ['SMS', '전화 연결']),
      ],
      schedule: schedule('정환경', '야간 당직', '휴일 당직', '한환경'), channels: ['앱 알림', 'SMS', '전화 연결'], endConds: ['정상화 확인'], lastRun: '07:12', owner: '환경 담당자', version: 4,
    },
    {
      id: 'EP-05', name: '작업 지시 기한 초과 보고', desc: '작업 지시 기한 초과 시 담당 부서장 → 관리자 보고', domain: '전체', target: '작업 지시 기한 초과', risk: 'MEDIUM', status: '활성',
      stages: [
        stage(0, '담당자', '즉시', 0, ['담당자'], ['앱 알림']),
        stage(1, '부서장', '30분 미조치', 30, ['부서장'], ['앱 알림', 'SMS']),
        stage(2, '관리자', '2시간 미조치', 120, ['관리자'], ['SMS']),
      ],
      schedule: schedule('이팀장', '야간 당직', '휴일 당직', '—'), channels: ['앱 알림', 'SMS'], endConds: ['작업 시작', '완료'], lastRun: '09:30', owner: '자동화 관리자', version: 1,
    },
    {
      id: 'EP-06', name: '자동화 실행 실패 보고', desc: '자동화 규칙 실행 실패 시 AI 담당자 보고', domain: '전체', target: '자동화 실행 실패', risk: 'MEDIUM', status: '초안',
      stages: [stage(0, 'AI 담당자', '즉시', 0, ['AI 담당자'], ['앱 알림', '이메일'])],
      schedule: schedule('AI 담당자', '—', '—', '—', false), channels: ['앱 알림', '이메일'], endConds: ['재시도 성공', '수동 처리'], lastRun: '—', owner: 'AI 담당자', version: 1,
    },
  ];
}

function baseLive(): LiveEsc[] {
  return [
    { id: 'ESC-3021', target: 'EVT-240712-018', targetType: '이벤트', policyName: 'CRITICAL 이벤트 보고', currentStage: 2, state: '2단계 진행', startedAt: '08:38', lastNotifiedAt: '08:53', nextAt: '09:03', recipient: '부서장 이팀장', confirmed: false, assignee: '박정비' },
    { id: 'ESC-3019', target: 'EVT-240712-011', targetType: '이벤트', policyName: '환경 기준 초과 보고', currentStage: 1, state: '1단계 진행', startedAt: '07:12', lastNotifiedAt: '07:27', nextAt: '07:42', recipient: '환경팀장', confirmed: false, assignee: '정환경' },
    { id: 'ESC-3016', target: 'WO-240711-036', targetType: '작업 지시', policyName: '작업 지시 기한 초과 보고', currentStage: 3, state: '3단계 진행', startedAt: '어제 17:00', lastNotifiedAt: '09:20', nextAt: '11:20', recipient: '관리자', confirmed: false, assignee: '한품질' },
    { id: 'ESC-3012', target: 'EVT-240712-009', targetType: '이벤트', policyName: 'CRITICAL 이벤트 보고', currentStage: 1, state: '수신 확인', startedAt: '06:50', lastNotifiedAt: '06:55', nextAt: '—', recipient: '라인 책임자', confirmed: true, assignee: '정품질' },
    { id: 'ESC-3008', target: 'EVT-240710-121', targetType: '이벤트', policyName: '환경 기준 초과 보고', currentStage: 2, state: '응답 없음', startedAt: '어제 21:00', lastNotifiedAt: '어제 21:40', nextAt: '—', recipient: '야간 당직', confirmed: false, assignee: '정환경' },
    { id: 'ESC-3005', target: 'EVT-240712-006', targetType: '이벤트', policyName: 'RUL 7일 이내 보고', currentStage: 1, state: '1단계 진행', startedAt: '08:00', lastNotifiedAt: '08:04', nextAt: '12:00', recipient: '보전팀장', confirmed: false, assignee: '한보전' },
    { id: 'ESC-3002', target: 'WO-240712-015', targetType: '작업 지시', policyName: '작업 지시 기한 초과 보고', currentStage: 2, state: '2단계 진행', startedAt: '07:00', lastNotifiedAt: '08:30', nextAt: '09:00', recipient: '부서장', confirmed: false, assignee: '정품질' },
    { id: 'ESC-2998', target: 'EVT-240711-088', targetType: '이벤트', policyName: '안전 PPE 위반 보고', currentStage: 0, state: '1단계 진행', startedAt: '08:10', lastNotifiedAt: '08:10', nextAt: '08:20', recipient: '안전관리자', confirmed: false, assignee: '최안전' },
  ];
}

function baseChannelStatus(): ChannelStatus[] {
  return [
    { name: '앱 알림', state: '정상' }, { name: '이메일', state: '정상' }, { name: 'SMS', state: '지연' },
    { name: '메신저', state: '정상' }, { name: '전화 연결', state: '테스트 필요' }, { name: '관제 배너', state: '정상' }, { name: '현장 방송', state: '설정 없음' },
  ];
}

function baseHistory(): EscExec[] {
  return [
    { time: '09:20', policy: '작업 지시 기한 초과 보고', target: 'WO-240711-036', stage: 3, recipient: '관리자', channel: 'SMS', result: '발송' },
    { time: '08:53', policy: 'CRITICAL 이벤트 보고', target: 'EVT-240712-018', stage: 2, recipient: '부서장 이팀장', channel: '전화 연결', result: '발송' },
    { time: '08:38', policy: 'CRITICAL 이벤트 보고', target: 'EVT-240712-018', stage: 0, recipient: '박정비', channel: 'SMS', result: '수신 확인', confirmedAt: '08:40' },
    { time: '07:27', policy: '환경 기준 초과 보고', target: 'EVT-240712-011', stage: 1, recipient: '환경팀장', channel: 'SMS', result: '발송' },
    { time: '어제 21:40', policy: '환경 기준 초과 보고', target: 'EVT-240710-121', stage: 2, recipient: '야간 당직', channel: 'SMS', result: '응답 없음' },
    { time: '어제 20:10', policy: '안전 PPE 위반 보고', target: 'EVT-240710-098', stage: 1, recipient: '안전팀장', channel: '전화 연결', result: '실패', failReason: '당직자 미설정 — 대체 수신자로 전환' },
  ];
}

export function deriveKpi(d: Pick<EscData, 'policies' | 'live'>): EscKpi {
  const active = d.policies.filter((p) => p.status === '활성');
  const reporting = d.live.filter((l) => ['1단계 진행', '2단계 진행', '3단계 진행'].includes(l.state));
  const dutyUnset = d.policies.filter((p) => p.status === '활성' && (p.schedule.nightOwner === '—' || p.schedule.holidayOwner === '—')).length;
  return {
    activePolicies: active.length,
    reportingNow: reporting.length,
    unconfirmed: d.live.filter((l) => !l.confirmed && l.state !== '종료' && l.targetType === '이벤트').length,
    reportFail: d.live.filter((l) => l.state === '실패' || l.state === '응답 없음').length,
    dutyUnset,
    todayMaxStage: d.live.reduce((m, l) => Math.max(m, l.currentStage), 0),
  };
}

export function finalize(d: EscData): EscData {
  d.kpi = deriveKpi(d);
  d.status.activePolicies = d.kpi.activePolicies;
  return d;
}

export type Scenario = 'normal' | 'stage1' | 'stage2' | 'stage3' | 'night' | 'holiday' | 'noResponse' | 'dutyUnset' | 'smsFail' | 'emailFail' | 'backup' | 'manualEnd' | 'bulk' | 'empty' | 'error';
export const SCENARIOS: { id: Scenario; label: string }[] = [
  { id: 'normal', label: '정상 1단계 종료' }, { id: 'stage2', label: '2단계 상향' }, { id: 'stage3', label: '3단계 상향' },
  { id: 'night', label: '야간 당직 적용' }, { id: 'holiday', label: '휴일 정책 적용' }, { id: 'noResponse', label: '담당자 미응답' },
  { id: 'dutyUnset', label: '당직자 미설정' }, { id: 'smsFail', label: 'SMS 실패' }, { id: 'backup', label: '대체 수신자 적용' },
  { id: 'manualEnd', label: '보고 수동 종료' }, { id: 'bulk', label: '대량 동시 보고' }, { id: 'empty', label: '빈 데이터' }, { id: 'error', label: '전체 장애' },
];

function baseStatus(): EscStatus2 { return { engine: '정상', channels: '정상', duty: '정상', lastRun: '방금', activePolicies: 0 }; }

export function buildEscData(scenario: Scenario): EscData {
  if (scenario === 'error') return { ok: false, policies: [], live: [], channelStatus: [], history: [], status: { ...baseStatus(), engine: '오류', channels: '오류', duty: '오류' }, kpi: deriveKpi({ policies: [], live: [] }) };
  if (scenario === 'empty') return finalize({ ok: true, policies: [], live: [], channelStatus: baseChannelStatus(), history: [], status: baseStatus(), kpi: deriveKpi({ policies: [], live: [] }) });

  let policies = basePolicies();
  let live = baseLive();
  const channelStatus = baseChannelStatus();
  const status = baseStatus();

  switch (scenario) {
    case 'stage2': live = live.map((l) => (l.currentStage < 2 && l.state.includes('진행') ? { ...l, currentStage: 2, state: '2단계 진행' } : l)); break;
    case 'stage3': live = live.map((l) => (l.state.includes('진행') ? { ...l, currentStage: 3, state: '3단계 진행' } : l)); break;
    case 'noResponse': live = live.map((l) => (l.state.includes('진행') ? { ...l, state: '응답 없음', confirmed: false } : l)); break;
    case 'dutyUnset': policies = policies.map((p) => ({ ...p, schedule: { ...p.schedule, nightOwner: '—', holidayOwner: '—' } })); status.duty = '오류'; break;
    case 'smsFail': channelStatus.forEach((c) => { if (c.name === 'SMS') c.state = '실패'; }); status.channels = '지연'; break;
    case 'manualEnd': live = live.map((l, i) => (i === 0 ? { ...l, state: '종료' } : l)); break;
    case 'bulk': { const extra = Array.from({ length: 14 }, (_, i) => ({ ...live[i % live.length], id: `ESC-BULK-${100 + i}`, target: `EVT-BULK-${i}` })); live = [...live, ...extra]; break; }
  }
  return finalize({ ok: true, policies, live, channelStatus, history: baseHistory(), status, kpi: deriveKpi({ policies, live }) });
}
