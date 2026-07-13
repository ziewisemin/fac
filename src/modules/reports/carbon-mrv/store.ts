/**
 * ============================================================================
 * 파일: src/modules/reports/carbon-mrv/store.ts
 * 목적: 탄소 MRV 관리 상태 관리 (zustand)
 * 설명: 시나리오/로딩/데이터, 필터(공장·감축활동·배출범위·산정상태·검증상태·데이터
 *       품질·검색), KPI 카드 필터, 상세 드로어(탭), 조치 액션(산정 실행·재산정·검토
 *       완료·승인·검증 반영·확정·보고서 생성 요청)을 관리한다. Mock 단계에서 액션이
 *       산정·검토·검증 상태와 버전을 직접 갱신한다. 배출계수·기준 시나리오 변경, 산정
 *       확정, 외부 검증 완료는 권한·승인 절차를 거친다(위험 액션 확인 모달).
 * 주요 export: useMrvStore, MrvFilters, KpiCard
 * ============================================================================
 */
import { create } from 'zustand';
import { useNavStore } from '@/core/router/navStore';
import {
  buildMrvData, finalize,
  type MrvData, type MrvCalc, type Activity, type Scope, type CalcStatus, type Verify, type Scenario,
} from './mock';

export type KpiCard = null | 'total' | 'verified' | 'completeness' | 'reviewWait' | 'disclosure';
export type MrvTab = 'overview' | 'activity' | 'formula' | 'factor' | 'quality' | 'evidence' | 'verify' | 'versions';

export interface MrvFilters {
  plant: string | 'all';
  activity: Activity | 'all';
  scope: Scope | 'all';
  calc: CalcStatus | 'all';
  verify: Verify | 'all';
  query: string;
}

const DEFAULT_FILTERS: MrvFilters = { plant: 'all', activity: 'all', scope: 'all', calc: 'all', verify: 'all', query: '' };

interface MrvState {
  scenario: Scenario;
  loading: boolean;
  data: MrvData;
  filters: MrvFilters;
  kpiCard: KpiCard;
  drawerId: string | null;
  drawerTab: MrvTab;
  /** 완전성 부족 항목 모달 (calc id) */
  gapModalId: string | null;
  confirm: { title: string; desc: string; danger?: boolean; onOk: () => void } | null;
  toast: string | null;

  notify: (m: string) => void;
  setScenario: (s: Scenario) => void;
  refresh: () => void;
  setFilters: (patch: Partial<MrvFilters>) => void;
  resetFilters: () => void;
  setKpiCard: (k: KpiCard) => void;
  openCalc: (id: string, tab?: MrvTab) => void;
  setDrawerTab: (t: MrvTab) => void;
  closeCalc: () => void;
  openGap: (id: string) => void;
  closeGap: () => void;
  askConfirm: (c: { title: string; desc: string; danger?: boolean; onOk: () => void }) => void;
  closeConfirm: () => void;

  updateCalc: (id: string, patch: Partial<MrvCalc>) => void;
  /** 산정 실행/재산정 */
  runCalc: (id: string) => void;
  /** 검토 완료 → 승인 대기 */
  markReviewed: (id: string) => void;
  /** 승인 */
  approve: (id: string) => void;
  /** 검증 상태 진행 */
  setVerify: (id: string, v: Verify) => void;
  /** 확정 (새 버전 생성) */
  confirmCalc: (id: string) => void;
  /** 보고서 관리로 MRV 보고서 생성 요청 (모듈 이동) */
  toReport: (id: string) => void;
}

const initial = buildMrvData('normal');

function loadThen(set: (p: Partial<MrvState>) => void, scenario: Scenario, extra?: Partial<MrvState>) {
  set({ loading: true });
  const data = buildMrvData(scenario);
  window.setTimeout(() => {
    set({ loading: false, scenario, data, filters: DEFAULT_FILTERS, kpiCard: null, drawerId: null, gapModalId: null, confirm: null, ...extra });
  }, 380);
}

export const useMrvStore = create<MrvState>((set, get) => ({
  scenario: 'normal',
  loading: false,
  data: initial,
  filters: DEFAULT_FILTERS,
  kpiCard: null,
  drawerId: null,
  drawerTab: 'overview',
  gapModalId: null,
  confirm: null,
  toast: null,

  notify: (m) => { set({ toast: m }); window.setTimeout(() => set({ toast: null }), 2200); },
  setScenario: (s) => loadThen((p) => set(p), s),
  refresh: () => loadThen((p) => set(p), get().scenario),
  setFilters: (patch) => set({ filters: { ...get().filters, ...patch } }),
  resetFilters: () => set({ filters: DEFAULT_FILTERS, kpiCard: null }),
  setKpiCard: (k) => {
    if (get().kpiCard === k || k === null) { set({ kpiCard: null, filters: DEFAULT_FILTERS }); return; }
    const f: MrvFilters = { ...DEFAULT_FILTERS };
    if (k === 'verified') f.verify = 'verified';
    else if (k === 'reviewWait') f.calc = 'calculated';
    set({ kpiCard: k, filters: f });
  },
  openCalc: (id, tab) => set({ drawerId: id, drawerTab: tab ?? 'overview' }),
  setDrawerTab: (t) => set({ drawerTab: t }),
  closeCalc: () => set({ drawerId: null }),
  openGap: (id) => set({ gapModalId: id }),
  closeGap: () => set({ gapModalId: null }),
  askConfirm: (c) => set({ confirm: c }),
  closeConfirm: () => set({ confirm: null }),

  updateCalc: (id, patch) => set({ data: finalize({ ...get().data, calcs: get().data.calcs.map((c) => (c.id === id ? { ...c, ...patch } : c)) }) }),

  runCalc: (id) => {
    get().updateCalc(id, { calc: 'calculating' });
    get().notify('산정을 실행합니다.');
    window.setTimeout(() => get().updateCalc(id, { calc: 'calculated', review: 'reviewing', provisional: true }), 1400);
  },
  markReviewed: (id) => { get().updateCalc(id, { review: 'reviewed' }); get().notify('검토를 완료했습니다.'); },
  approve: (id) => { get().updateCalc(id, { review: 'approved' }); get().notify('승인이 완료되었습니다.'); },
  setVerify: (id, v) => {
    get().updateCalc(id, { verify: v, provisional: v !== 'verified' });
    get().notify(`검증 상태를 변경했습니다.`);
  },
  confirmCalc: (id) => {
    const c = get().data.calcs.find((x) => x.id === id);
    if (!c) return;
    const nextNum = (parseFloat(c.version.replace('v', '')) + 1).toFixed(1);
    const newVer = `v${nextNum}`;
    set({
      data: finalize({
        ...get().data,
        calcs: get().data.calcs.map((x) =>
          x.id === id
            ? { ...x, calc: 'confirmed', review: 'approved', provisional: false, version: newVer,
                versions: [{ version: newVer, at: new Date().toISOString().slice(0, 16).replace('T', ' '), activityVer: x.versions[0]?.activityVer ?? 'AD', factorVer: x.versions[0]?.factorVer ?? 'EF', baselineVer: x.versions[0]?.baselineVer ?? 'BS', amount: x.amount, by: 'ESG 담당자', reason: '검증 반영 확정', confirmed: true }, ...x.versions] }
            : x,
        ),
      }),
    });
    get().notify(`확정했습니다. 새 버전(${newVer})이 생성되었습니다.`);
  },
  toReport: (id) => {
    get().notify('보고서 관리에서 검증 완료 데이터로 MRV 보고서를 생성할 수 있습니다.');
    void id;
    useNavStore.getState().navigate('report-studio');
  },
}));
