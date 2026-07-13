/**
 * ============================================================================
 * 파일: src/modules/reports/report-mgmt/store.ts
 * 목적: 보고서 관리 상태 관리 (zustand)
 * 설명: 시나리오/로딩/데이터, 필터(유형·도메인·주기·상태·생성방식·작성자·검색), KPI
 *       카드 필터, 상세 드로어(탭), 보고서 생성 모달, 조치 액션(생성 요청·재시도·검토
 *       완료·수정 요청·승인·배포·AI 초안)을 관리한다. Mock 단계에서 액션이 보고서의
 *       생성·검토·배포 상태와 처리 로그를 직접 갱신한다. 공식 확정·배포는 승인 절차를
 *       거치며, AI 초안은 항상 "AI 초안"으로 표시된다.
 * 주요 export: useReportStore, ReportFilters, KpiCard
 * ============================================================================
 */
import { create } from 'zustand';
import {
  buildReportData, finalize,
  type ReportData, type Report, type ReportType, type GenMethod, type Cycle, type Scenario,
  type LogEntry,
} from './mock';

/** KPI 카드 → 목록 필터 프리셋 */
export type KpiCard = null | 'weekGen' | 'reviewWait' | 'scheduled' | 'failed' | 'deployed';
/** 상세 드로어 탭 */
export type ReportTab = 'overview' | 'preview' | 'data' | 'review' | 'deploy' | 'versions' | 'logs';
/** 페이지 상단 탭(목록/일정/템플릿) */
export type PageTab = 'list' | 'schedule' | 'template';

export interface ReportFilters {
  type: ReportType | 'all';
  method: GenMethod | 'all';
  cycle: Cycle | 'all';
  status: 'all' | 'generated' | 'reviewing' | 'approved' | 'deployed' | 'failed';
  author: string | 'all';
  query: string;
}

const DEFAULT_FILTERS: ReportFilters = { type: 'all', method: 'all', cycle: 'all', status: 'all', author: 'all', query: '' };

interface ReportState {
  scenario: Scenario;
  loading: boolean;
  data: ReportData;
  pageTab: PageTab;
  filters: ReportFilters;
  kpiCard: KpiCard;
  drawerId: string | null;
  drawerTab: ReportTab;
  createOpen: boolean;
  /** 확인 모달 (위험 액션: 승인·배포·삭제) */
  confirm: { title: string; desc: string; danger?: boolean; onOk: () => void } | null;
  toast: string | null;

  notify: (m: string) => void;
  setScenario: (s: Scenario) => void;
  refresh: () => void;
  setPageTab: (t: PageTab) => void;
  setFilters: (patch: Partial<ReportFilters>) => void;
  resetFilters: () => void;
  setKpiCard: (k: KpiCard) => void;
  openReport: (id: string, tab?: ReportTab) => void;
  setDrawerTab: (t: ReportTab) => void;
  closeReport: () => void;
  openCreate: () => void;
  closeCreate: () => void;
  askConfirm: (c: { title: string; desc: string; danger?: boolean; onOk: () => void }) => void;
  closeConfirm: () => void;

  updateReport: (id: string, patch: Partial<Report>, log?: Omit<LogEntry, 'time'> & { time?: string }) => void;
  /** 새 보고서 생성 요청 */
  createReport: (draft: Partial<Report>) => void;
  /** 생성 실패 재시도 */
  retry: (id: string) => void;
  /** 검토 완료 → 승인 대기 */
  markReviewed: (id: string) => void;
  /** 수정 요청 */
  requestChange: (id: string, comment: string) => void;
  /** 승인 완료 */
  approve: (id: string) => void;
  /** 배포 */
  deploy: (id: string) => void;
  /** 재발송 (실패 수신자) */
  redeploy: (id: string) => void;
}

const initial = buildReportData('normal');

function nowClock(): string {
  const d = new Date();
  return `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function loadThen(set: (p: Partial<ReportState>) => void, scenario: Scenario, extra?: Partial<ReportState>) {
  set({ loading: true });
  const data = buildReportData(scenario);
  window.setTimeout(() => {
    set({ loading: false, scenario, data, filters: DEFAULT_FILTERS, kpiCard: null, drawerId: null, createOpen: false, confirm: null, ...extra });
  }, 380);
}

export const useReportStore = create<ReportState>((set, get) => ({
  scenario: 'normal',
  loading: false,
  data: initial,
  pageTab: 'list',
  filters: DEFAULT_FILTERS,
  kpiCard: null,
  drawerId: null,
  drawerTab: 'overview',
  createOpen: false,
  confirm: null,
  toast: null,

  notify: (m) => { set({ toast: m }); window.setTimeout(() => set({ toast: null }), 2200); },
  setScenario: (s) => loadThen((p) => set(p), s),
  refresh: () => loadThen((p) => set(p), get().scenario),
  setPageTab: (t) => set({ pageTab: t }),
  setFilters: (patch) => set({ filters: { ...get().filters, ...patch } }),
  resetFilters: () => set({ filters: DEFAULT_FILTERS, kpiCard: null }),
  setKpiCard: (k) => {
    if (get().kpiCard === k || k === null) { set({ kpiCard: null, filters: DEFAULT_FILTERS, pageTab: 'list' }); return; }
    const f: ReportFilters = { ...DEFAULT_FILTERS };
    if (k === 'weekGen') f.status = 'generated';
    else if (k === 'reviewWait') f.status = 'reviewing';
    else if (k === 'deployed') f.status = 'deployed';
    else if (k === 'failed') f.status = 'failed';
    if (k === 'scheduled') { set({ kpiCard: k, pageTab: 'schedule' }); return; }
    set({ kpiCard: k, filters: f, pageTab: 'list' });
  },
  openReport: (id, tab) => set({ drawerId: id, drawerTab: tab ?? 'overview' }),
  setDrawerTab: (t) => set({ drawerTab: t }),
  closeReport: () => set({ drawerId: null }),
  openCreate: () => set({ createOpen: true }),
  closeCreate: () => set({ createOpen: false }),
  askConfirm: (c) => set({ confirm: c }),
  closeConfirm: () => set({ confirm: null }),

  updateReport: (id, patch, log) =>
    set({
      data: finalize({
        ...get().data,
        reports: get().data.reports.map((r) =>
          r.id === id ? { ...r, ...patch, logs: log ? [...r.logs, { time: log.time ?? nowClock(), label: log.label, by: log.by, level: log.level }] : r.logs } : r,
        ),
      }),
    }),

  createReport: (draft) => {
    const id = `RPT-N${get().data.reports.length + 1}`;
    const r: Report = {
      id, name: draft.name ?? '새 보고서', desc: draft.desc ?? '', type: draft.type ?? 'operation',
      domainLabel: draft.domainLabel ?? '통합 관제', plant: draft.plant ?? '구지 3공장', lines: draft.lines ?? '전체',
      period: draft.period ?? '2026년 7월', cycle: draft.cycle ?? 'monthly', method: 'manual',
      dataAsOf: nowClock(), gen: 'aggregating', review: 'none', deploy: 'none',
      author: draft.author ?? '시스템 관리자', reviewer: draft.reviewer, approver: draft.approver,
      recipientsSummary: draft.recipientsSummary ?? '미지정', formats: draft.formats ?? ['PDF'],
      createdAt: nowClock(), aiDraft: !!draft.aiDraft, provisional: false,
      sections: draft.sections ?? ['표지', 'KPI 요약', '결론'], template: draft.template ?? '표준 템플릿',
      sources: [], approvals: [{ name: '작성 완료', role: '작성자', assignee: draft.author ?? '시스템 관리자', state: 'current' }],
      recipients: [], versions: [], pages: 0,
      logs: [{ time: nowClock(), label: '수동 생성 요청', by: draft.author ?? '시스템 관리자' }],
    };
    set({ data: finalize({ ...get().data, reports: [r, ...get().data.reports] }), createOpen: false });
    get().notify('보고서 생성을 요청했습니다. 데이터 집계 중입니다.');
    // 집계 → 생성 완료 시뮬레이션
    window.setTimeout(() => {
      get().updateReport(id, { gen: 'generated', review: 'reviewPending', pages: 10, fileSize: '2.0MB' }, { label: '생성 완료 → 검토 대기', by: '생성 서버' });
    }, 1600);
  },

  retry: (id) => {
    get().updateReport(id, { gen: 'aggregating', failReason: undefined }, { label: '재시도 — 데이터 재집계 시작', by: '사용자' });
    get().notify('재시도를 요청했습니다.');
    window.setTimeout(() => {
      get().updateReport(id, { gen: 'generated', review: 'reviewPending', pages: 10, fileSize: '2.1MB' }, { label: '재생성 완료 → 검토 대기', by: '생성 서버' });
    }, 1600);
  },

  markReviewed: (id) => {
    get().updateReport(id, { review: 'approvalPending' }, { label: '실무 검토 완료 → 승인 대기', by: '검토자' });
    get().notify('검토를 완료했습니다. 승인 대기 상태입니다.');
  },
  requestChange: (id, comment) => {
    get().updateReport(id, { review: 'changeReq' }, { label: `수정 요청${comment ? ` · ${comment}` : ''}`, by: '검토자', level: 'warn' });
    get().notify('수정을 요청했습니다.');
  },
  approve: (id) => {
    get().updateReport(id, { review: 'approved' }, { label: '최종 승인 완료', by: '승인자' });
    get().notify('승인이 완료되었습니다. 배포할 수 있습니다.');
  },
  deploy: (id) => {
    const mailDown = get().data.conn.mail === 'down';
    if (mailDown) {
      get().updateReport(id, { deploy: 'deployFailed' }, { label: '메일 시스템 장애 — 발송 실패', by: '배포 엔진', level: 'error' });
      get().notify('메일 시스템 장애로 발송에 실패했습니다.');
      return;
    }
    get().updateReport(id, { deploy: 'deploying' }, { label: '배포 시작', by: '배포 엔진' });
    window.setTimeout(() => {
      set({
        data: finalize({
          ...get().data,
          reports: get().data.reports.map((r) =>
            r.id === id
              ? { ...r, deploy: 'deployed', recipients: r.recipients.map((x) => ({ ...x, state: 'sent' })), logs: [...r.logs, { time: nowClock(), label: '전 수신자 배포 완료', by: '배포 엔진' }] }
              : r,
          ),
        }),
      });
    }, 1200);
    get().notify('배포를 시작했습니다.');
  },
  redeploy: (id) => {
    set({
      data: finalize({
        ...get().data,
        reports: get().data.reports.map((r) =>
          r.id === id
            ? { ...r, deploy: 'deployed', recipients: r.recipients.map((x) => ({ ...x, state: 'sent' })), logs: [...r.logs, { time: nowClock(), label: '실패 수신자 재발송 완료', by: '배포 엔진' }] }
            : r,
        ),
      }),
    });
    get().notify('실패 수신자에게 재발송했습니다.');
  },
}));
