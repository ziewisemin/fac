/**
 * ============================================================================
 * 파일: src/modules/reports/report-mgmt/components/ReportTable.tsx
 * 목적: 보고서 목록 테이블 (필터 적용 + 3축 상태 + 액션)
 * 설명: store 필터를 적용해 보고서를 표로 보여준다. 생성·검토·배포 상태를 분리된
 *       열로 표기하고, 유형·대상 기간·주기·데이터 기준 시각·다음 생성 예정을 함께
 *       보여준다. 행 클릭 시 상세 드로어를 연다. 실패 건은 재시도 액션을 노출한다.
 *       긴 보고서명은 말줄임 + 툴팁. 8건 단위 페이지네이션.
 * 주요 export: ReportTable, useFilteredReports
 * ============================================================================
 */
import { useMemo } from 'react';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { Icon } from '@/shared/ui/Icon';
import { useReportStore } from '../store';
import { CYCLE, GEN_METHOD, type Report } from '../mock';
import { TypeBadge, GenBadge, ReviewBadge, DeployBadge, AiDraftTag } from './bits';

export function useFilteredReports(): Report[] {
  const reports = useReportStore((s) => s.data.reports);
  const f = useReportStore((s) => s.filters);
  return useMemo(() => {
    const q = f.query.trim().toLowerCase();
    return reports.filter((r) => {
      if (f.type !== 'all' && r.type !== f.type) return false;
      if (f.method !== 'all' && r.method !== f.method) return false;
      if (f.cycle !== 'all' && r.cycle !== f.cycle) return false;
      if (f.author !== 'all' && r.author !== f.author) return false;
      if (f.status !== 'all') {
        if (f.status === 'generated' && r.gen !== 'generated') return false;
        if (f.status === 'reviewing' && !(r.review === 'reviewPending' || r.review === 'reviewing' || r.review === 'approvalPending' || r.review === 'changeReq')) return false;
        if (f.status === 'approved' && r.review !== 'approved') return false;
        if (f.status === 'deployed' && r.deploy !== 'deployed') return false;
        if (f.status === 'failed' && !(r.gen === 'failed' || r.gen === 'dataShort')) return false;
      }
      if (q && !(`${r.name} ${r.id} ${r.domainLabel}`.toLowerCase().includes(q))) return false;
      return true;
    });
  }, [reports, f]);
}

export function ReportTable() {
  const rows = useFilteredReports();
  const openReport = useReportStore((s) => s.openReport);
  const retry = useReportStore((s) => s.retry);

  const columns: Column<Report>[] = [
    {
      header: '보고서',
      cell: (r) => (
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="max-w-[220px] truncate font-medium" title={r.name}>{r.name}</span>
            {r.aiDraft ? <AiDraftTag /> : null}
            {r.provisional ? <Icon name="alert-triangle" size={12} className="shrink-0 text-[var(--amber)]" /> : null}
          </div>
          <div className="tnum truncate text-[0.72rem] text-[var(--fg-subtle)]">{r.id} · {r.domainLabel} · {r.plant}</div>
        </div>
      ),
    },
    { header: '유형', cell: (r) => <TypeBadge type={r.type} /> },
    { header: '대상 기간', cell: (r) => <span className="whitespace-nowrap text-[var(--fg-muted)]">{r.period}</span> },
    { header: '주기', cell: (r) => <span className="whitespace-nowrap text-[0.78rem] text-[var(--fg-muted)]">{CYCLE[r.cycle]}</span> },
    { header: '생성방식', cell: (r) => <span className="whitespace-nowrap text-[0.76rem] text-[var(--fg-subtle)]">{GEN_METHOD[r.method]}</span> },
    { header: '데이터 기준', cell: (r) => <span className="tnum whitespace-nowrap text-[0.74rem] text-[var(--fg-subtle)]">{r.dataAsOf}</span> },
    { header: '생성', cell: (r) => <GenBadge status={r.gen} /> },
    { header: '검토', cell: (r) => (r.review === 'none' ? <span className="text-[var(--fg-subtle)]">—</span> : <ReviewBadge status={r.review} />) },
    { header: '배포', cell: (r) => (r.deploy === 'none' ? <span className="text-[var(--fg-subtle)]">—</span> : <DeployBadge status={r.deploy} />) },
    { header: '다음 생성', cell: (r) => <span className="tnum whitespace-nowrap text-[0.74rem] text-[var(--fg-subtle)]">{r.nextAt ?? '—'}</span> },
    {
      header: '액션', right: true,
      cell: (r) => (
        <div className="flex items-center justify-end gap-1">
          {(r.gen === 'failed' || r.gen === 'dataShort') && r.retriable ? (
            <button onClick={(e) => { e.stopPropagation(); retry(r.id); }} className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] px-2 py-1 text-[0.72rem] font-medium hover:bg-[var(--surface-2)]">
              <Icon name="refresh-cw" size={11} />재시도
            </button>
          ) : null}
          <button onClick={(e) => { e.stopPropagation(); openReport(r.id); }} className="grid h-6 w-6 place-items-center rounded-md text-[var(--fg-muted)] hover:bg-[var(--surface-2)]" aria-label="상세">
            <Icon name="chevron-right" size={14} />
          </button>
        </div>
      ),
    },
  ];

  return <DataTable columns={columns} rows={rows} onRowClick={(r) => openReport(r.id)} pageSize={8} />;
}
