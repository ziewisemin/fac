/**
 * ============================================================================
 * 파일: src/modules/reports/report-mgmt/components/ReportToolbar.tsx
 * 목적: 보고서 목록 조회 툴바 (필터·검색·생성)
 * 설명: 검색(보고서명·유형·id) + 유형·생성방식·주기·상태·작성자 필터 + "보고서 생성"
 *       버튼을 제공한다. 필터는 커스텀 드롭다운(WfSelect)으로 값·옵션을 가운데 정렬한다.
 * 주요 export: ReportToolbar
 * ============================================================================
 */
import { Icon } from '@/shared/ui/Icon';
import { WfSelect } from '@/modules/workflow/shared/Select';
import { useReportStore } from '../store';
import { REPORT_TYPE, GEN_METHOD, CYCLE, type ReportType, type GenMethod, type Cycle } from '../mock';

const TYPE_OPTS = ['전체 유형', ...Object.keys(REPORT_TYPE).map((k) => REPORT_TYPE[k as ReportType].label)];
const METHOD_OPTS = ['전체 생성방식', ...Object.keys(GEN_METHOD).map((k) => GEN_METHOD[k as GenMethod])];
const CYCLE_OPTS = ['전체 주기', ...Object.keys(CYCLE).map((k) => CYCLE[k as Cycle])];
const STATUS_OPTS = ['전체 상태', '생성 완료', '검토 중', '승인 완료', '배포 완료', '실패·부족'];
const STATUS_MAP: Record<string, string> = { '생성 완료': 'generated', '검토 중': 'reviewing', '승인 완료': 'approved', '배포 완료': 'deployed', '실패·부족': 'failed' };

function typeFrom(l: string): ReportType | 'all' { return (Object.keys(REPORT_TYPE) as ReportType[]).find((k) => REPORT_TYPE[k].label === l) ?? 'all'; }
function methodFrom(l: string): GenMethod | 'all' { return (Object.keys(GEN_METHOD) as GenMethod[]).find((k) => GEN_METHOD[k] === l) ?? 'all'; }
function cycleFrom(l: string): Cycle | 'all' { return (Object.keys(CYCLE) as Cycle[]).find((k) => CYCLE[k] === l) ?? 'all'; }

export function ReportToolbar() {
  const filters = useReportStore((s) => s.filters);
  const setFilters = useReportStore((s) => s.setFilters);
  const resetFilters = useReportStore((s) => s.resetFilters);
  const authors = useReportStore((s) => s.data.reviewers);
  const openCreate = useReportStore((s) => s.openCreate);

  const authorOpts = ['전체 작성자', ...authors];
  const dirty = filters.type !== 'all' || filters.method !== 'all' || filters.cycle !== 'all' || filters.status !== 'all' || filters.author !== 'all' || filters.query !== '';

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative min-w-[190px] flex-1">
        <Icon name="search" size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--fg-subtle)]" />
        <input value={filters.query} onChange={(e) => setFilters({ query: e.target.value })} placeholder="보고서명·유형·ID 검색"
          className="h-8 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] pl-8 pr-3 text-[0.8rem] outline-none placeholder:text-[var(--fg-subtle)] focus-visible:border-[var(--border-strong)]" />
      </div>
      <WfSelect value={filters.type === 'all' ? '전체 유형' : REPORT_TYPE[filters.type].label} options={TYPE_OPTS} onChange={(v) => setFilters({ type: typeFrom(v) })} minWidth="8.5rem" />
      <WfSelect value={filters.method === 'all' ? '전체 생성방식' : GEN_METHOD[filters.method]} options={METHOD_OPTS} onChange={(v) => setFilters({ method: methodFrom(v) })} minWidth="8rem" />
      <WfSelect value={filters.cycle === 'all' ? '전체 주기' : CYCLE[filters.cycle]} options={CYCLE_OPTS} onChange={(v) => setFilters({ cycle: cycleFrom(v) })} minWidth="6.5rem" />
      <WfSelect value={filters.status === 'all' ? '전체 상태' : STATUS_OPTS.find((o) => STATUS_MAP[o] === filters.status) ?? '전체 상태'} options={STATUS_OPTS} onChange={(v) => setFilters({ status: (STATUS_MAP[v] as never) ?? 'all' })} minWidth="7rem" />
      <WfSelect value={filters.author === 'all' ? '전체 작성자' : filters.author} options={authorOpts} onChange={(v) => setFilters({ author: v === '전체 작성자' ? 'all' : v })} minWidth="7rem" />
      {dirty ? (
        <button onClick={resetFilters} className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[0.78rem] font-medium text-[var(--fg-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--fg)]">
          <Icon name="rotate-ccw" size={13} />초기화
        </button>
      ) : null}
      <button onClick={openCreate} className="ml-auto inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[0.8rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>
        <Icon name="plus" size={14} />보고서 생성
      </button>
    </div>
  );
}
