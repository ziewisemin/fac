/**
 * ============================================================================
 * 파일: src/modules/reports/carbon-mrv/mock.ts
 * 목적: 탄소 MRV(측정·산정·보고·검증) 목 데이터·타입·파생 로직
 * 설명: 온실가스 감축 실적의 측정→산정→보고→검증→공시 흐름을 표현한다. 감축량은
 *       단순 KPI가 아니라 산정식(기준/프로젝트/누출), 활동 데이터, 배출계수, 데이터
 *       완전성(부족 원인 포함), 불확실성 범위, 증빙 자료, 검증 상태와 함께 관리한다.
 *       산정·검토·검증을 분리된 축으로 다루고, 잠정값과 검증 완료 값을 구분한다.
 *       KPI와 목록은 calcs 배열에서 파생(deriveKpi)하므로 시나리오가 바뀌어도 정합이
 *       유지된다. 감축량은 tCO₂e 단위로 표기하며, 확정값은 검토·검증을 거친다.
 *       프론트는 백엔드 통합 API로만 데이터를 받는다.
 * 주요 export: MrvCalc, REDUCTION, CALC_STATUS, buildMrvData
 * ============================================================================
 */

/* ── 축 타입 ──────────────────────────────────────────────────────────────── */

/** 배출 범위 */
export type Scope = 'scope1' | 'scope2' | 'scope3' | 'project' | 'avoided';
/** 감축 활동 */
export type Activity =
  | 'resourceRecovery' | 'srfFuel' | 'recycledMaterial' | 'landfillAvoid'
  | 'processEff' | 'energySaving' | 'wasteHeat' | 'equipEff' | 'transport';

/** 산정 상태 */
export type CalcStatus = 'draft' | 'collecting' | 'calculable' | 'calculating' | 'calculated' | 'dataShort' | 'recalcNeeded' | 'confirmed';
/** 검토 상태 */
export type MrvReview = 'none' | 'reviewing' | 'changeReq' | 'reviewed' | 'approved';
/** 검증 상태 */
export type Verify = 'none' | 'internalIng' | 'internalDone' | 'externalPrep' | 'externalIng' | 'verified' | 'supplement';

/* ── 메타 ────────────────────────────────────────────────────────────────── */

export const SCOPE: Record<Scope, { label: string; tone: string }> = {
  scope1: { label: 'Scope 1', tone: 'red' },
  scope2: { label: 'Scope 2', tone: 'amber' },
  scope3: { label: 'Scope 3', tone: 'blue' },
  project: { label: '감축 프로젝트', tone: 'green' },
  avoided: { label: '회피 배출', tone: 'violet' },
};

export const REDUCTION: Record<Activity, { label: string; icon: string; tone: string }> = {
  resourceRecovery: { label: '자원 회수', icon: 'recycle', tone: 'green' },
  srfFuel: { label: 'SRF 대체연료', icon: 'flame', tone: 'amber' },
  recycledMaterial: { label: '재활용 원료 사용', icon: 'boxes', tone: 'blue' },
  landfillAvoid: { label: '매립 회피', icon: 'shield-check', tone: 'green' },
  processEff: { label: '공정 효율화', icon: 'gauge', tone: 'violet' },
  energySaving: { label: '에너지 절감', icon: 'zap', tone: 'amber' },
  wasteHeat: { label: '폐열 회수', icon: 'thermometer', tone: 'red' },
  equipEff: { label: '설비 효율 개선', icon: 'settings', tone: 'blue' },
  transport: { label: '운송 최적화', icon: 'truck', tone: 'neutral' },
};

export const CALC_STATUS: Record<CalcStatus, { label: string; tone: string; icon: string }> = {
  draft: { label: '초안', tone: 'neutral', icon: 'file-pen' },
  collecting: { label: '데이터 수집 중', tone: 'blue', icon: 'loader' },
  calculable: { label: '계산 가능', tone: 'blue', icon: 'check-circle' },
  calculating: { label: '산정 중', tone: 'blue', icon: 'loader' },
  calculated: { label: '산정 완료', tone: 'green', icon: 'check-circle' },
  dataShort: { label: '데이터 부족', tone: 'amber', icon: 'alert-triangle' },
  recalcNeeded: { label: '재산정 필요', tone: 'amber', icon: 'refresh-cw' },
  confirmed: { label: '확정', tone: 'green', icon: 'shield-check' },
};

export const MRV_REVIEW: Record<MrvReview, { label: string; tone: string; icon: string }> = {
  none: { label: '미검토', tone: 'neutral', icon: 'minus' },
  reviewing: { label: '검토 중', tone: 'amber', icon: 'eye' },
  changeReq: { label: '수정 요청', tone: 'red', icon: 'file-pen' },
  reviewed: { label: '검토 완료', tone: 'blue', icon: 'check-circle' },
  approved: { label: '승인 완료', tone: 'green', icon: 'shield-check' },
};

export const VERIFY: Record<Verify, { label: string; tone: string; icon: string }> = {
  none: { label: '미검증', tone: 'neutral', icon: 'minus' },
  internalIng: { label: '내부 검증 중', tone: 'amber', icon: 'eye' },
  internalDone: { label: '내부 검증 완료', tone: 'blue', icon: 'check-circle' },
  externalPrep: { label: '외부 검증 준비', tone: 'blue', icon: 'clock' },
  externalIng: { label: '외부 검증 중', tone: 'amber', icon: 'eye' },
  verified: { label: '검증 완료', tone: 'green', icon: 'shield-check' },
  supplement: { label: '보완 요청', tone: 'red', icon: 'alert-triangle' },
};

/** 데이터 완전성 상태 */
export type Completeness = 'good' | 'review' | 'supplement' | 'impossible';
export const COMPLETENESS: Record<Completeness, { label: string; tone: string }> = {
  good: { label: '양호', tone: 'green' },
  review: { label: '검토 필요', tone: 'amber' },
  supplement: { label: '보완 필요', tone: 'red' },
  impossible: { label: '산정 불가', tone: 'red' },
};

/* ── 값 타입 ──────────────────────────────────────────────────────────────── */

/** 활동 데이터 항목 */
export interface ActivityDatum {
  item: string;
  value: string;
  unit: string;
  source: string;          // 계량 시스템 / 자원순환 모듈 / 환경 모듈 / ERP / MES / 수기 입력 / 외부 문서
  method: '직접 측정' | '시스템 연동' | '계산값' | '추정값' | '수기 입력';
  cycle: string;
  updatedAt: string;
  quality: 'ok' | 'estimated' | 'missing';
  module?: string;         // 원본 모듈 이동
}

/** 배출계수 */
export interface EmissionFactor {
  name: string;
  value: string;
  unit: string;
  source: string;          // 국가 배출계수 / 국제 기준 / 공급업체 / 자체 측정 / 외부 검증값
  year: string;
  region: string;
  version: string;
  verified: boolean;
}

/** 완전성 부족 항목 */
export interface GapItem {
  label: string;
  detail: string;
  kind: 'missing' | 'estimated' | 'reviewWait';
}

/** 증빙 자료 */
export interface Evidence {
  name: string;
  type: string;            // 계량 기록 / 인보이스 / 시험 성적서 / 센서 교정 성적서 등
  relatedData: string;
  author: string;
  registeredAt: string;
  review: 'ok' | 'wait' | 'supplement';
  validUntil?: string;
}

/** 검증 체크리스트 항목 */
export interface CheckItem {
  label: string;
  state: 'pass' | 'wait' | 'fail';
}

/** 변경 이력(산정 버전) */
export interface CalcVersion {
  version: string;
  at: string;
  activityVer: string;
  factorVer: string;
  baselineVer: string;
  amount: number;          // tCO2e
  by: string;
  reason: string;
  confirmed: boolean;
}

/** MRV 산정 */
export interface MrvCalc {
  id: string;
  activity: Activity;
  desc: string;
  plant: string;
  boundary: string;        // 조직 경계
  period: string;
  scope: Scope;
  baseline: string;        // 기준 시나리오명
  projectScenario: string;
  amount: number;          // 최종 감축량 tCO2e
  baselineEmission: number;
  projectEmission: number;
  leakage: number;
  methodology: string;
  completenessPct: number;
  completeness: Completeness;
  gaps: GapItem[];
  uncertaintyLow: number;  // 산정 범위 하한
  uncertaintyHigh: number; // 상한
  estimateRatio: number;   // 추정 데이터 비중 %
  calc: CalcStatus;
  review: MrvReview;
  verify: Verify;
  owner: string;
  reviewer?: string;
  verifier?: string;
  version: string;
  calculatedAt: string;
  provisional: boolean;    // 잠정값(검증 미완료)
  vsPrevPct: number;       // 전월 대비
  sharePct: number;        // 전체 기여 비율
  activityData: ActivityDatum[];
  factors: EmissionFactor[];
  evidence: Evidence[];
  checklist: CheckItem[];
  versions: CalcVersion[];
}

/* ── KPI ─────────────────────────────────────────────────────────────────── */
export interface MrvKpi {
  total: number;           // 총 감축량 tCO2e (이번 달 누적)
  vsPrevPct: number;       // 전월 대비
  verified: number;        // 검증 완료 감축량
  verifying: number;       // 검토·검증 중 감축량
  completenessPct: number; // 전체 완전성
  gapCount: number;        // 누락 데이터 수
  reviewWait: number;      // 산정 검토 대기 건
  approvalWait: number;
  disclosurePct: number;   // 공시 준비율
  disclosureDone: number;
  disclosureTodo: number;
  topActivity: string;     // 주요 감축원
  topSharePct: number;
}

/** 공시 준비 항목 */
export interface DisclosureTask {
  label: string;
  done: boolean;
  owner: string;
  dueAt: string;
}

/** 활동 성과(보조 지표) */
export interface Performance {
  label: string;
  value: string;
  unit: string;
  linkedActivity: string;
}

export interface MrvData {
  ok: boolean;
  conn: {
    activityCollect: 'ok' | 'delay' | 'down';
    envResource: 'ok' | 'delay' | 'down';
    factorStore: 'ok' | 'delay' | 'down';
    calcEngine: 'ok' | 'delay' | 'down';
    evidenceStore: 'ok' | 'delay' | 'down';
    lastCalc: string;
  };
  kpi: MrvKpi;
  calcs: MrvCalc[];
  disclosure: DisclosureTask[];
  performance: Performance[];
  reviewers: string[];
  verifiers: string[];
}

export const REVIEWERS = ['ESG 담당자', '환경 책임자', '공장장'];
export const VERIFIERS = ['내부 검증팀', '외부 검증기관(TÜV)', 'ESG 검증 컨설턴트'];

export const OPEN_VERIFY: Verify[] = ['internalIng', 'externalPrep', 'externalIng', 'supplement'];

/* ── 시드 ────────────────────────────────────────────────────────────────── */

function baseCalcs(): MrvCalc[] {
  return [
    {
      id: 'MRV-2606-01', activity: 'resourceRecovery', desc: '폐기물 내 금속·유가물 회수를 통한 매립 배출 회피',
      plant: '울산 자원순환센터', boundary: '울산 사업장', period: '2026년 6월', scope: 'avoided',
      baseline: '매립 처리 기준 시나리오', projectScenario: '자원 회수·재활용 처리',
      amount: 1180, baselineEmission: 1520, projectEmission: 330, leakage: 10,
      methodology: 'IPCC 폐기물 부문 · 매립 회피 감축량',
      completenessPct: 94, completeness: 'good', gaps: [],
      uncertaintyLow: 1120, uncertaintyHigh: 1240, estimateRatio: 6,
      calc: 'confirmed', review: 'approved', verify: 'verified',
      owner: 'ESG 담당자', reviewer: '환경 책임자', verifier: '외부 검증기관(TÜV)',
      version: 'v2.0', calculatedAt: '2026-07-01 10:00', provisional: false, vsPrevPct: 4.2, sharePct: 45.2,
      activityData: [
        { item: '회수 금속량', value: '412', unit: 't', source: '계량 시스템', method: '직접 측정', cycle: '일간', updatedAt: '06-30 23:59', quality: 'ok', module: 'resource' },
        { item: '매립 회피량', value: '1,240', unit: 't', source: '자원순환 모듈', method: '시스템 연동', cycle: '일간', updatedAt: '06-30 23:59', quality: 'ok', module: 'resource' },
        { item: '폐기물 수분', value: '18', unit: '%', source: '시험 성적서', method: '직접 측정', cycle: '주간', updatedAt: '06-28 14:00', quality: 'ok' },
      ],
      factors: [
        { name: '매립 메탄 배출계수', value: '1.23', unit: 'tCO₂e/t', source: '국가 배출계수', year: '2025', region: '대한민국', version: 'v3', verified: true },
        { name: '재활용 처리 배출계수', value: '0.27', unit: 'tCO₂e/t', source: '국제 기준', year: '2024', region: 'IPCC', version: 'v2', verified: true },
      ],
      evidence: [
        { name: '6월 계량 기록.xlsx', type: '계량 기록', relatedData: '회수 금속량', author: 'ESG 담당자', registeredAt: '2026-07-01', review: 'ok' },
        { name: 'TÜV 검증 의견서.pdf', type: '검증 의견서', relatedData: '전체 산정', author: '외부 검증기관', registeredAt: '2026-07-08', review: 'ok', validUntil: '2027-07-08' },
      ],
      checklist: [
        { label: '조직 경계 확인', state: 'pass' }, { label: '대상 기간 확인', state: 'pass' }, { label: '활동 데이터 원본 확인', state: 'pass' },
        { label: '배출계수 출처 확인', state: 'pass' }, { label: '단위 변환 확인', state: 'pass' }, { label: '중복 산정 여부 확인', state: 'pass' },
        { label: '기준 시나리오 확인', state: 'pass' }, { label: '증빙 자료 확인', state: 'pass' }, { label: '산정식 재계산', state: 'pass' }, { label: '불확실성 확인', state: 'pass' },
      ],
      versions: [
        { version: 'v2.0', at: '2026-07-01 10:00', activityVer: 'AD-2606', factorVer: 'EF-v3', baselineVer: 'BS-v2', amount: 1180, by: 'ESG 담당자', reason: '외부 검증 반영 확정', confirmed: true },
        { version: 'v1.0', at: '2026-06-30 18:00', activityVer: 'AD-2606', factorVer: 'EF-v2', baselineVer: 'BS-v2', amount: 1150, by: '시스템', reason: '초기 산정', confirmed: false },
      ],
    },
    {
      id: 'MRV-2606-02', activity: 'srfFuel', desc: 'SRF 대체연료 사용을 통한 화석연료 대체 감축',
      plant: '울산 자원순환센터', boundary: '울산 사업장', period: '2026년 6월', scope: 'project',
      baseline: '화석연료(유연탄) 사용 기준', projectScenario: 'SRF 대체연료 투입',
      amount: 920, baselineEmission: 1180, projectEmission: 255, leakage: 5,
      methodology: '대체연료 열량 기반 감축량',
      completenessPct: 88, completeness: 'review', gaps: [
        { label: '대체 화석연료량', detail: '운송 인보이스 4건 추정값 사용', kind: 'estimated' },
        { label: '저위발열량', detail: '시험 성적서 1건 검토 대기', kind: 'reviewWait' },
      ],
      uncertaintyLow: 850, uncertaintyHigh: 990, estimateRatio: 14,
      calc: 'calculated', review: 'reviewing', verify: 'internalIng',
      owner: 'ESG 담당자', reviewer: 'ESG 담당자', verifier: '내부 검증팀',
      version: 'v1.1', calculatedAt: '2026-07-02 09:00', provisional: true, vsPrevPct: 2.1, sharePct: 35.2,
      activityData: [
        { item: 'SRF 생산량', value: '1,020', unit: 't', source: '자원순환 모듈', method: '시스템 연동', cycle: '일간', updatedAt: '06-30 23:59', quality: 'ok', module: 'resource' },
        { item: '대체 화석연료량', value: '640', unit: 't', source: '외부 문서', method: '추정값', cycle: '월간', updatedAt: '06-30 12:00', quality: 'estimated' },
        { item: '저위발열량', value: '18.2', unit: 'MJ/kg', source: '시험 성적서', method: '직접 측정', cycle: '월간', updatedAt: '06-25 10:00', quality: 'ok' },
      ],
      factors: [
        { name: '유연탄 배출계수', value: '2.42', unit: 'tCO₂e/t', source: '국가 배출계수', year: '2025', region: '대한민국', version: 'v3', verified: true },
        { name: 'SRF 배출계수', value: '0.89', unit: 'tCO₂e/t', source: '공급업체 자료', year: '2025', region: '대한민국', version: 'v1', verified: false },
      ],
      evidence: [
        { name: 'SRF 생산일지.pdf', type: '생산 기록', relatedData: 'SRF 생산량', author: 'ESG 담당자', registeredAt: '2026-07-02', review: 'ok' },
        { name: '연료 인보이스.pdf', type: '인보이스', relatedData: '대체 화석연료량', author: 'ESG 담당자', registeredAt: '2026-07-02', review: 'wait' },
      ],
      checklist: [
        { label: '조직 경계 확인', state: 'pass' }, { label: '대상 기간 확인', state: 'pass' }, { label: '활동 데이터 원본 확인', state: 'wait' },
        { label: '배출계수 출처 확인', state: 'wait' }, { label: '단위 변환 확인', state: 'pass' }, { label: '중복 산정 여부 확인', state: 'pass' },
        { label: '기준 시나리오 확인', state: 'pass' }, { label: '증빙 자료 확인', state: 'wait' }, { label: '산정식 재계산', state: 'pass' }, { label: '불확실성 확인', state: 'wait' },
      ],
      versions: [
        { version: 'v1.1', at: '2026-07-02 09:00', activityVer: 'AD-2606', factorVer: 'EF-v3', baselineVer: 'BS-v1', amount: 920, by: 'ESG 담당자', reason: '활동 데이터 갱신', confirmed: false },
        { version: 'v1.0', at: '2026-07-01 20:00', activityVer: 'AD-2605', factorVer: 'EF-v3', baselineVer: 'BS-v1', amount: 895, by: '시스템', reason: '초기 산정', confirmed: false },
      ],
    },
    {
      id: 'MRV-2606-03', activity: 'processEff', desc: '소성 공정 효율화를 통한 에너지 사용 감축',
      plant: '구지 3공장', boundary: '구지 사업장', period: '2026년 6월', scope: 'scope1',
      baseline: '전년 동월 공정 배출 기준', projectScenario: '버너 밸런스 최적화',
      amount: 510, baselineEmission: 3120, projectEmission: 2610, leakage: 0,
      methodology: '공정 에너지 원단위 개선 기반',
      completenessPct: 91, completeness: 'good', gaps: [
        { label: '전력 사용량', detail: '6/29 계량 데이터 1건 누락', kind: 'missing' },
      ],
      uncertaintyLow: 470, uncertaintyHigh: 550, estimateRatio: 9,
      calc: 'calculated', review: 'reviewed', verify: 'internalDone',
      owner: '환경 담당자', reviewer: '공장장', verifier: '내부 검증팀',
      version: 'v1.0', calculatedAt: '2026-07-01 15:00', provisional: true, vsPrevPct: -1.5, sharePct: 19.6,
      activityData: [
        { item: '전력 사용량', value: '1,240', unit: 'MWh', source: '계량 시스템', method: '직접 측정', cycle: '일간', updatedAt: '06-30 23:59', quality: 'missing', module: 'environment' },
        { item: '생산량', value: '8,600', unit: 't', source: 'MES', method: '시스템 연동', cycle: '일간', updatedAt: '06-30 23:59', quality: 'ok' },
      ],
      factors: [
        { name: '전력 배출계수', value: '0.4594', unit: 'tCO₂e/MWh', source: '국가 배출계수', year: '2025', region: '대한민국', version: 'v3', verified: true },
      ],
      evidence: [
        { name: '공정 효율 분석.xlsx', type: '생산 기록', relatedData: '생산량', author: '환경 담당자', registeredAt: '2026-07-01', review: 'ok' },
      ],
      checklist: [
        { label: '조직 경계 확인', state: 'pass' }, { label: '대상 기간 확인', state: 'pass' }, { label: '활동 데이터 원본 확인', state: 'wait' },
        { label: '배출계수 출처 확인', state: 'pass' }, { label: '단위 변환 확인', state: 'pass' }, { label: '중복 산정 여부 확인', state: 'pass' },
        { label: '기준 시나리오 확인', state: 'pass' }, { label: '증빙 자료 확인', state: 'pass' }, { label: '산정식 재계산', state: 'pass' }, { label: '불확실성 확인', state: 'pass' },
      ],
      versions: [
        { version: 'v1.0', at: '2026-07-01 15:00', activityVer: 'AD-2606', factorVer: 'EF-v3', baselineVer: 'BS-v1', amount: 510, by: '환경 담당자', reason: '초기 산정', confirmed: false },
      ],
    },
  ];
}

function baseDisclosure(): DisclosureTask[] {
  return [
    { label: '감축량 산정 완료', done: true, owner: 'ESG 담당자', dueAt: '2026-07-05' },
    { label: '담당자 검토 완료', done: true, owner: 'ESG 담당자', dueAt: '2026-07-06' },
    { label: '승인 완료', done: false, owner: '부서 책임자', dueAt: '2026-07-10' },
    { label: '내부 검증 완료', done: true, owner: '내부 검증팀', dueAt: '2026-07-07' },
    { label: '증빙 자료 확보', done: false, owner: 'ESG 담당자', dueAt: '2026-07-09' },
    { label: '산정 방법론 문서화', done: true, owner: 'ESG 담당자', dueAt: '2026-07-04' },
    { label: '기준 시나리오 문서화', done: true, owner: 'ESG 담당자', dueAt: '2026-07-04' },
    { label: '배출계수 출처 확보', done: false, owner: 'ESG 담당자', dueAt: '2026-07-09' },
    { label: '보고서 생성', done: false, owner: 'ESG 담당자', dueAt: '2026-07-11' },
    { label: '외부 검증 자료 준비', done: false, owner: '외부 검증기관', dueAt: '2026-07-15' },
  ];
}

function basePerformance(): Performance[] {
  return [
    { label: '자원 회수율', value: '82.4', unit: '%', linkedActivity: '자원 회수' },
    { label: '자원화율', value: '76.1', unit: '%', linkedActivity: '재활용 원료 사용' },
    { label: '최종 처분율', value: '6.4', unit: '%', linkedActivity: '매립 회피' },
    { label: 'SRF 생산량', value: '1,020', unit: 't', linkedActivity: 'SRF 대체연료' },
    { label: '재생원료 사용량', value: '540', unit: 't', linkedActivity: '재활용 원료 사용' },
    { label: '에너지 절감량', value: '1,240', unit: 'MWh', linkedActivity: '공정 효율화' },
    { label: '매립 회피량', value: '1,240', unit: 't', linkedActivity: '매립 회피' },
  ];
}

/* ── KPI 파생 ─────────────────────────────────────────────────────────────── */

function deriveKpi(d: MrvData): MrvKpi {
  const c = d.calcs;
  const total = c.reduce((a, x) => a + x.amount, 0);
  const verified = c.filter((x) => x.verify === 'verified').reduce((a, x) => a + x.amount, 0);
  const verifying = c.filter((x) => OPEN_VERIFY.includes(x.verify) || x.review === 'reviewing').reduce((a, x) => a + x.amount, 0);
  const completenessPct = c.length ? Math.round(c.reduce((a, x) => a + x.completenessPct, 0) / c.length) : 0;
  const gapCount = c.reduce((a, x) => a + x.gaps.length, 0);
  const reviewWait = c.filter((x) => x.review === 'reviewing' || x.review === 'none').length;
  const approvalWait = c.filter((x) => x.review === 'reviewed').length;
  const dDone = d.disclosure.filter((x) => x.done).length;
  const disclosurePct = d.disclosure.length ? Math.round((dDone / d.disclosure.length) * 100) : 0;
  const top = [...c].sort((a, b) => b.amount - a.amount)[0];
  const vsPrevPct = c.length ? Math.round((c.reduce((a, x) => a + x.vsPrevPct, 0) / c.length) * 10) / 10 : 0;
  return {
    total, vsPrevPct, verified, verifying, completenessPct, gapCount,
    reviewWait, approvalWait, disclosurePct, disclosureDone: dDone, disclosureTodo: d.disclosure.length - dDone,
    topActivity: top ? REDUCTION[top.activity].label : '—', topSharePct: top ? Math.round((top.amount / (total || 1)) * 1000) / 10 : 0,
  };
}

export function finalize(d: MrvData): MrvData {
  // sharePct 재계산 (총량 대비)
  const total = d.calcs.reduce((a, x) => a + x.amount, 0) || 1;
  const calcs = d.calcs.map((x) => ({ ...x, sharePct: Math.round((x.amount / total) * 1000) / 10 }));
  return { ...d, calcs, kpi: deriveKpi({ ...d, calcs }) };
}

function base(): MrvData {
  const d: MrvData = {
    ok: true,
    conn: { activityCollect: 'ok', envResource: 'ok', factorStore: 'ok', calcEngine: 'ok', evidenceStore: 'ok', lastCalc: '2026-07-02 09:00' },
    kpi: {} as MrvKpi,
    calcs: baseCalcs(),
    disclosure: baseDisclosure(),
    performance: basePerformance(),
    reviewers: REVIEWERS,
    verifiers: VERIFIERS,
  };
  return finalize(d);
}

export function apiOfflineData(): MrvData {
  return { ...base(), ok: false, conn: { activityCollect: 'down', envResource: 'down', factorStore: 'down', calcEngine: 'down', evidenceStore: 'down', lastCalc: '—' } };
}

/* ── 시나리오 ─────────────────────────────────────────────────────────────── */

export type Scenario =
  | 'normal' | 'collecting' | 'dataShort' | 'estimateHeavy' | 'factorWait'
  | 'baselineChange' | 'recalc' | 'internalVerify' | 'externalPrep' | 'verified'
  | 'supplement' | 'disclosureReady' | 'evidenceMissing' | 'engineDown' | 'bulk' | 'empty' | 'apiOffline';

export const SCENARIOS: { id: Scenario; label: string }[] = [
  { id: 'normal', label: '정상 산정' },
  { id: 'collecting', label: '데이터 수집 중' },
  { id: 'dataShort', label: '완전성 부족' },
  { id: 'estimateHeavy', label: '추정값 포함' },
  { id: 'factorWait', label: '배출계수 검토' },
  { id: 'baselineChange', label: '기준 변경' },
  { id: 'recalc', label: '재산정 필요' },
  { id: 'internalVerify', label: '내부 검증 중' },
  { id: 'externalPrep', label: '외부 검증 준비' },
  { id: 'verified', label: '검증 완료' },
  { id: 'supplement', label: '검증 보완' },
  { id: 'disclosureReady', label: '공시 준비 완료' },
  { id: 'evidenceMissing', label: '증빙 누락' },
  { id: 'engineDown', label: '계산 엔진 장애' },
  { id: 'bulk', label: '대량 산정' },
  { id: 'empty', label: '빈 데이터' },
  { id: 'apiOffline', label: 'API 오프라인' },
];

export function buildMrvData(scenario: Scenario): MrvData {
  if (scenario === 'apiOffline') return apiOfflineData();
  const d = base();

  switch (scenario) {
    case 'collecting':
      d.conn.activityCollect = 'delay';
      d.calcs = d.calcs.map((c) => ({ ...c, calc: 'collecting', review: 'none', verify: 'none', provisional: true }));
      break;
    case 'dataShort':
      d.calcs = d.calcs.map((c, i) => (i < 2 ? { ...c, calc: 'dataShort', completenessPct: 68, completeness: 'supplement', gaps: [...c.gaps, { label: '계량 데이터', detail: '8건 누락 (기간 불일치)', kind: 'missing' }] } : c));
      break;
    case 'estimateHeavy':
      d.calcs = d.calcs.map((c) => ({ ...c, estimateRatio: 32, completeness: 'review', provisional: true }));
      break;
    case 'factorWait':
      d.calcs = d.calcs.map((c) => ({ ...c, factors: c.factors.map((f) => ({ ...f, verified: false })), calc: 'recalcNeeded' }));
      break;
    case 'baselineChange':
      d.calcs = d.calcs.map((c, i) => (i === 0 ? { ...c, calc: 'recalcNeeded', review: 'changeReq', baseline: c.baseline + ' (개정 검토)' } : c));
      break;
    case 'recalc':
      d.calcs = d.calcs.map((c) => ({ ...c, calc: 'recalcNeeded', verify: 'supplement' }));
      break;
    case 'internalVerify':
      d.calcs = d.calcs.map((c) => (c.verify === 'verified' ? c : { ...c, verify: 'internalIng', review: 'reviewed' }));
      break;
    case 'externalPrep':
      d.calcs = d.calcs.map((c) => (c.verify === 'verified' ? c : { ...c, verify: 'externalPrep', review: 'approved', calc: 'calculated' }));
      break;
    case 'verified':
      d.calcs = d.calcs.map((c) => ({ ...c, calc: 'confirmed', review: 'approved', verify: 'verified', provisional: false }));
      d.disclosure = d.disclosure.map((t) => ({ ...t, done: true }));
      break;
    case 'supplement':
      d.calcs = d.calcs.map((c, i) => (i < 2 ? { ...c, verify: 'supplement' } : c));
      break;
    case 'disclosureReady':
      d.disclosure = d.disclosure.map((t) => ({ ...t, done: true }));
      break;
    case 'evidenceMissing':
      d.conn.evidenceStore = 'down';
      d.calcs = d.calcs.map((c) => ({ ...c, evidence: [] }));
      break;
    case 'engineDown':
      d.conn.calcEngine = 'down';
      break;
    case 'bulk': {
      const extra: MrvCalc[] = Array.from({ length: 9 }).map((_, i) => {
        const b = d.calcs[i % d.calcs.length];
        return { ...b, id: `MRV-2606-1${(i + 10).toString().padStart(2, '0')}`, amount: Math.round(b.amount * (0.6 + (i % 5) * 0.1)) };
      });
      d.calcs = [...d.calcs, ...extra];
      break;
    }
    case 'empty':
      d.calcs = [];
      d.disclosure = [];
      break;
  }

  return finalize(d);
}
