/**
 * ============================================================================
 * 파일: src/modules/workflow/work-orders/components/OrderViews.tsx
 * 목적: 작업 지시 목록·칸반·캘린더 보기
 * 설명: 동일한 필터 결과를 세 가지 방식으로 보여준다. 목록은 전체 컬럼 표, 칸반은
 *       상태별 컬럼(배정 대기·작업 대기·진행 중·완료 검토·완료), 캘린더는 기한 기준
 *       주간 그리드. 행/카드 클릭 시 상세 드로어를 연다. 빈 상태를 포함한다.
 * 주요 export: ListView, KanbanView, CalendarView
 * ============================================================================
 */
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { EmptyState } from '../../shared/bits';
import { useWoStore } from '../store';
import { CLOSED_STATUSES, type WorkOrder, type WoStatus } from '../mock';
import { StatusBadge, PriorityBadge, DomainBadge, OriginBadge, SlaBadge, DueCell, ReportStageBadge } from './bits';

/* ── 목록 보기 ─────────────────────────────────────────────────────────────── */

export function ListView({ rows }: { rows: WorkOrder[] }) {
  const openOrder = useWoStore((s) => s.openOrder);
  if (!rows.length) return <EmptyState title="조건에 맞는 작업 지시가 없습니다." hint="필터를 조정하거나 새 작업 지시를 생성하세요." />;

  const columns: Column<WorkOrder>[] = [
    { header: '작업 지시', className: 'min-w-[240px]', cell: (o) => (
      <div>
        <div className="mx-auto max-w-[280px] truncate font-medium" title={o.title}>{o.title}</div>
        <div className="mt-0.5 flex items-center justify-center gap-1.5 text-[0.72rem] text-[var(--fg-subtle)]">
          <span className="tnum">{o.id}</span>
          {o.related[0] ? <span className="rounded bg-[var(--surface-2)] px-1 py-px">{o.related[0].kind} {o.related[0].label}</span> : null}
        </div>
      </div>
    ) },
    { header: '도메인', cell: (o) => <DomainBadge d={o.domain} /> },
    { header: '유형', cell: (o) => <span className="whitespace-nowrap text-[0.78rem] text-[var(--fg-muted)]">{o.type}</span> },
    { header: '우선순위', cell: (o) => <PriorityBadge p={o.priority} /> },
    { header: '상태', cell: (o) => <StatusBadge s={o.status} /> },
    { header: '담당', cell: (o) => (
      <div className="whitespace-nowrap text-[0.78rem]"><span className="text-[var(--fg-muted)]">{o.dept}</span><br /><span className={o.assignee ? '' : 'text-[var(--amber)]'}>{o.assignee ?? '미지정'}</span></div>
    ) },
    { header: '생성 경로', cell: (o) => <OriginBadge o={o.origin} /> },
    { header: '작업 기한', cell: (o) => <DueCell dueAbs={o.dueAbs} remainMin={o.dueRemainMin} done={CLOSED_STATUSES.includes(o.status)} /> },
    { header: 'SLA', cell: (o) => <SlaBadge s={o.sla} /> },
    { header: '보고', cell: (o) => <ReportStageBadge stage={o.reportStage} /> },
    { header: '', cell: () => <Icon name="chevron-right" size={15} className="text-[var(--fg-subtle)]" /> },
  ];

  return <DataTable columns={columns} rows={rows} align="center" pageSize={9} unit="건" onRowClick={(o) => openOrder(o.id)} />;
}

/* ── 칸반 보기 ─────────────────────────────────────────────────────────────── */

const KANBAN_COLS: { key: string; label: string; match: WoStatus[] }[] = [
  { key: 'assign', label: '배정 대기', match: ['배정 대기', '초안', '승인 대기'] },
  { key: 'queued', label: '작업 대기', match: ['작업 대기'] },
  { key: 'progress', label: '진행 중', match: ['진행 중', '현장 확인 중', '일시 중단'] },
  { key: 'review', label: '완료 검토', match: ['완료 검토', '재작업'] },
  { key: 'done', label: '완료', match: ['완료'] },
];

export function KanbanView({ rows }: { rows: WorkOrder[] }) {
  const openOrder = useWoStore((s) => s.openOrder);
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
      {KANBAN_COLS.map((col) => {
        const items = rows.filter((o) => col.match.includes(o.status));
        return (
          <div key={col.key} className="flex min-h-[120px] flex-col rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/40 p-2">
            <div className="mb-2 flex items-center justify-between px-1">
              <span className="text-[0.78rem] font-semibold">{col.label}</span>
              <span className="tnum rounded-md bg-[var(--surface-2)] px-1.5 text-[0.72rem] font-semibold text-[var(--fg-muted)]">{items.length}</span>
            </div>
            <div className="grid gap-2">
              {items.map((o) => (
                <button key={o.id} onClick={() => openOrder(o.id)}
                  className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2.5 text-left transition-colors hover:border-[var(--border-strong)]">
                  <div className="flex items-start justify-between gap-2">
                    <span className="line-clamp-2 text-[0.8rem] font-medium break-keep" title={o.title}>{o.title}</span>
                    <PriorityBadge p={o.priority} />
                  </div>
                  <div className="mt-1.5 flex items-center gap-1.5 text-[0.7rem] text-[var(--fg-subtle)]">
                    <span className="tnum">{o.id}</span>·<span>{o.assignee ?? '미지정'}</span>
                  </div>
                  <div className="mt-1.5 flex items-center justify-between">
                    <DomainBadge d={o.domain} />
                    <DueCell dueAbs={o.dueAbs} remainMin={o.dueRemainMin} done={CLOSED_STATUSES.includes(o.status)} />
                  </div>
                </button>
              ))}
              {!items.length ? <div className="rounded-lg border border-dashed border-[var(--border)] py-4 text-center text-[0.72rem] text-[var(--fg-subtle)]">없음</div> : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ── 캘린더 보기 (기한 기준 간이 주간) ──────────────────────────────────────── */

const DAY_BUCKETS: { key: string; label: string; test: (r: number | null, done: boolean) => boolean }[] = [
  { key: 'over', label: '기한 초과', test: (r, done) => !done && r !== null && r < 0 },
  { key: 'today', label: '오늘', test: (r, done) => !done && r !== null && r >= 0 && r <= 720 },
  { key: 'tomorrow', label: '내일', test: (r, done) => !done && r !== null && r > 720 && r <= 2160 },
  { key: 'later', label: '이후·정기', test: (r, done) => !done && (r === null || r > 2160) },
  { key: 'done', label: '완료', test: (_r, done) => done },
];

export function CalendarView({ rows }: { rows: WorkOrder[] }) {
  const openOrder = useWoStore((s) => s.openOrder);
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
      {DAY_BUCKETS.map((b) => {
        const items = rows.filter((o) => b.test(o.dueRemainMin, CLOSED_STATUSES.includes(o.status)));
        const isOver = b.key === 'over';
        return (
          <div key={b.key} className={cn('rounded-xl border p-2', isOver && items.length ? 'border-[var(--red)]/40 bg-[var(--red-soft)]/30' : 'border-[var(--border)] bg-[var(--surface)]')}>
            <div className="mb-2 flex items-center justify-between px-1">
              <span className={cn('flex items-center gap-1 text-[0.78rem] font-semibold', isOver && items.length ? 'text-[var(--red)]' : '')}>
                {isOver ? <Icon name="alert-triangle" size={13} /> : b.key === 'done' ? <Icon name="check-circle" size={13} className="text-[var(--green)]" /> : null}{b.label}
              </span>
              <span className="tnum text-[0.72rem] font-semibold text-[var(--fg-muted)]">{items.length}</span>
            </div>
            <div className="grid gap-1.5">
              {items.map((o) => (
                <button key={o.id} onClick={() => openOrder(o.id)} className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 py-1.5 text-left hover:border-[var(--border-strong)]">
                  <div className="truncate text-[0.76rem] font-medium" title={o.title}>{o.title}</div>
                  <div className="mt-0.5 flex items-center justify-between text-[0.68rem] text-[var(--fg-subtle)]">
                    <span>{o.assignee ?? '미지정'}</span>
                    <span className="tnum">{o.dueAbs}</span>
                  </div>
                </button>
              ))}
              {!items.length ? <div className="py-3 text-center text-[0.7rem] text-[var(--fg-subtle)]">없음</div> : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}
