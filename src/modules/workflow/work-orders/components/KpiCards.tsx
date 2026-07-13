/**
 * ============================================================================
 * 파일: src/modules/workflow/work-orders/components/KpiCards.tsx
 * 목적: 작업 지시 핵심 현황 카드 6종 + 목록 모달
 * 설명: ①긴급 ②진행 중 ③대기 ④지연 ⑤오늘 완료 ⑥주간 완료율. ①~⑤는 클릭하면
 *       KPI 파생 술어와 1:1 동일한 목록 모달을 연다(카드 숫자 = 목록 개수).
 *       값은 store.data.kpi(orders 파생)에서만 읽는다.
 * 주요 export: KpiCards, KpiModal
 * ============================================================================
 */
import type { ReactNode } from 'react';
import { Card } from '@/shared/ui/Card';
import { Modal } from '@/shared/ui/Modal';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { useWoStore, type WoKpiFilter } from '../store';
import { ACTIVE_STATUSES, WAITING_STATUSES, CLOSED_STATUSES, type WorkOrder } from '../mock';
import { StatusBadge, PriorityBadge, DomainBadge, DueCell } from './bits';

function KpiCard({ icon, tone, title, value, unit, valueTone, sub, onClick }: {
  icon: string; tone: string; title: string; value: string; unit?: string; valueTone?: string; sub: ReactNode; onClick?: () => void;
}) {
  return (
    <Card onClick={onClick} className={cn('flex flex-col p-4 transition-colors', onClick && 'cursor-pointer hover:border-[var(--border-strong)]')}>
      <div className="flex items-center gap-2">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg" style={{ background: `var(--${tone}-soft)`, color: `var(--${tone})` }}>
          <Icon name={icon} size={16} strokeWidth={2} />
        </span>
        <span className="text-[0.8rem] font-medium text-[var(--fg-muted)] break-keep">{title}</span>
      </div>
      <div className="mt-3 flex items-baseline justify-center gap-1">
        <span className="tnum text-[1.7rem] font-semibold leading-none tracking-tight" style={valueTone ? { color: `var(--${valueTone})` } : undefined}>{value}</span>
        {unit ? <span className="text-[0.82rem] font-medium text-[var(--fg-muted)]">{unit}</span> : null}
      </div>
      <div className="mt-2 text-center text-[0.74rem] text-[var(--fg-muted)]">{sub}</div>
    </Card>
  );
}

function Sub({ items }: { items: { label: string; value: string | number; tone?: string }[] }) {
  return (
    <span className="flex flex-wrap justify-center gap-x-3 gap-y-0.5">
      {items.map((it) => (
        <span key={it.label} className="inline-flex items-center gap-1">
          {it.tone ? <span className="h-1.5 w-1.5 rounded-full" style={{ background: `var(--${it.tone})` }} /> : null}
          {it.label} <span className="tnum font-semibold text-[var(--fg)]">{it.value}</span>
        </span>
      ))}
    </span>
  );
}

export function KpiCards() {
  const kpi = useWoStore((s) => s.data.kpi);
  const setF = useWoStore((s) => s.setKpiFilter);

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
      <KpiCard icon="flame" tone="red" title="긴급 작업" value={`${kpi.urgent}`} unit="건" valueTone={kpi.urgent > 0 ? 'red' : undefined}
        sub={<Sub items={[{ label: '기한 임박', value: kpi.urgentDueSoon, tone: 'amber' }]} />} onClick={() => setF('urgent')} />
      <KpiCard icon="loader" tone="blue" title="진행 중" value={`${kpi.inProgress}`} unit="건"
        sub={<Sub items={[{ label: 'SLA 준수', value: `${kpi.slaOkPct}%`, tone: 'green' }]} />} onClick={() => setF('inProgress')} />
      <KpiCard icon="clock" tone="amber" title="대기" value={`${kpi.waiting}`} unit="건"
        sub={<Sub items={[{ label: '작업 시작 대기', value: kpi.waiting, tone: 'amber' }]} />} onClick={() => setF('waiting')} />
      <KpiCard icon="alert-triangle" tone="red" title="지연" value={`${kpi.delayed}`} unit="건" valueTone={kpi.delayed > 0 ? 'red' : undefined}
        sub={<Sub items={[{ label: '보고 진행', value: kpi.delayedReporting, tone: 'red' }]} />} onClick={() => setF('delayed')} />
      <KpiCard icon="check-circle" tone="green" title="오늘 완료" value={`${kpi.todayDone}`} unit="건"
        sub={<Sub items={[{ label: '재작업', value: kpi.todayRework, tone: kpi.todayRework > 0 ? 'red' : 'green' }]} />} onClick={() => setF('todayDone')} />
      <KpiCard icon="trending-up" tone="violet" title="주간 완료율" value={`${kpi.weekRatePct}`} unit="%"
        sub={<Sub items={[{ label: '평균', value: `${kpi.avgHours}h` }, { label: '전주비', value: `+${kpi.wowDelta}%`, tone: 'green' }]} />} />
    </div>
  );
}

/* ── KPI 목록 모달 ─────────────────────────────────────────────────────────── */

const cols: Column<WorkOrder>[] = [
  { header: '작업 지시', className: 'min-w-[220px]', cell: (o) => (
    <div><div className="font-medium break-keep">{o.title}</div><div className="tnum text-[0.72rem] text-[var(--fg-subtle)]">{o.id}</div></div>
  ) },
  { header: '도메인', cell: (o) => <DomainBadge d={o.domain} /> },
  { header: '우선순위', cell: (o) => <PriorityBadge p={o.priority} /> },
  { header: '상태', cell: (o) => <StatusBadge s={o.status} /> },
  { header: '담당자', cell: (o) => <span className="whitespace-nowrap text-[0.8rem]">{o.assignee ?? <span className="text-[var(--amber)]">미지정</span>}</span> },
  { header: '기한', cell: (o) => <DueCell dueAbs={o.dueAbs} remainMin={o.dueRemainMin} done={CLOSED_STATUSES.includes(o.status)} /> },
];

const FILTERS: Record<Exclude<WoKpiFilter, null>, { title: string; pred: (o: WorkOrder) => boolean }> = {
  urgent: { title: '긴급 작업', pred: (o) => o.priority === 'P1' && !CLOSED_STATUSES.includes(o.status) },
  inProgress: { title: '진행 중 작업', pred: (o) => ACTIVE_STATUSES.includes(o.status) },
  waiting: { title: '대기 작업', pred: (o) => WAITING_STATUSES.includes(o.status) },
  delayed: { title: '지연 작업', pred: (o) => o.status === '지연' || (o.dueRemainMin !== null && o.dueRemainMin < 0 && !CLOSED_STATUSES.includes(o.status)) },
  todayDone: { title: '오늘 완료', pred: (o) => !!o.doneToday },
};

export function KpiModal() {
  const kpiFilter = useWoStore((s) => s.kpiFilter);
  const orders = useWoStore((s) => s.data.orders);
  const setF = useWoStore((s) => s.setKpiFilter);
  const openOrder = useWoStore((s) => s.openOrder);

  if (!kpiFilter) return null;
  const conf = FILTERS[kpiFilter];
  const rows = orders.filter(conf.pred);

  return (
    <Modal open onClose={() => setF(null)} widthClass="w-[1040px]" title={
      <span className="flex items-center gap-2">{conf.title}
        <span className="tnum rounded-md bg-[var(--surface-2)] px-1.5 py-0.5 text-[0.74rem] font-semibold text-[var(--fg-muted)]">{rows.length}건</span>
      </span>
    }>
      <div className="-mx-1">
        {rows.length ? (
          <DataTable columns={cols} rows={rows} align="center" pageSize={8} unit="건" onRowClick={(o) => { setF(null); openOrder(o.id); }} />
        ) : (
          <div className="py-10 text-center text-[0.86rem] text-[var(--fg-muted)]">해당 작업이 없습니다.</div>
        )}
      </div>
    </Modal>
  );
}
