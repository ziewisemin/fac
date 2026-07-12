/**
 * ============================================================================
 * 파일: src/modules/environment/components/EnvEvents.tsx
 * 목적: 즉시 확인 필요 환경 이벤트 표
 * 설명: 기준 근접·초과·데이터 이상 등 확인이 필요한 환경 이벤트를 최신순으로
 *       보여준다. 카드 안에 항목/위험도/처리 상태 필터를 두고(페이지 공통 필터 없음),
 *       주요 원인·반복 배출구에서 넘어온 교차 필터(eventFocus)를 칩으로 표시한다.
 *       위험도(긴급/주의/관찰/정보)와 처리 상태(신규~종료)는 분리된 축이다.
 * 주요 export: EnvEvents, eventColumns, DataQualityPill
 * ============================================================================
 */
import { useMemo, useState } from 'react';
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { StatusPill } from '@/shared/ui/StatusPill';
import { Icon } from '@/shared/ui/Icon';
import { useEnvStore } from '../store';
import { SEVERITY, EVENT_STATUS, METRIC, OPEN_STATUS, type EnvEvent, type MetricKey, type Severity } from '../mock';
import { MetricBadge, RatioBar, TrendArrow } from './bits';

const PAGE_SIZE = 6;

const DQ = { good: { label: '양호', tone: 'green' }, suspect: { label: '주의', tone: 'amber' }, bad: { label: '낮음', tone: 'red' } } as const;

/** 데이터 신뢰도 배지 */
export function DataQualityPill({ q }: { q: EnvEvent['dataQuality'] }) {
  return <StatusPill tone={DQ[q].tone as never}>{DQ[q].label}</StatusPill>;
}

export const eventColumns: Column<EnvEvent>[] = [
  { header: '발생 시각', cell: (r) => <span className="tnum whitespace-nowrap text-[var(--fg-muted)]">{r.time}</span> },
  { header: '배출구·설비', cell: (r) => <span className="whitespace-nowrap font-medium">{r.point}</span> },
  { header: '측정 항목', cell: (r) => <MetricBadge item={r.item} /> },
  {
    header: '현재값 / 기준',
    cell: (r) => (
      <span className="tnum whitespace-nowrap">
        <span className="font-semibold">{r.value}</span>
        <span className="text-[var(--fg-subtle)]"> / {r.inhouseLimit}{METRIC[r.item].unit}</span>
      </span>
    ),
  },
  { header: '기준 대비', cell: (r) => <RatioBar ratio={r.ratio} /> },
  { header: '추세', cell: (r) => <TrendArrow dir={r.trendDir} /> },
  { header: '위험도', cell: (r) => <StatusPill tone={SEVERITY[r.severity].tone as never}>{SEVERITY[r.severity].label}</StatusPill> },
  { header: '데이터 신뢰도', cell: (r) => <DataQualityPill q={r.dataQuality} /> },
  { header: '처리 상태', cell: (r) => <StatusPill tone={EVENT_STATUS[r.status].tone as never}>{EVENT_STATUS[r.status].label}</StatusPill> },
  { header: '담당자', cell: (r) => <span className="whitespace-nowrap text-[var(--fg-muted)]">{r.assignee ?? '미지정'}</span> },
  {
    header: '경과',
    cell: (r) =>
      OPEN_STATUS.includes(r.status)
        ? <span className="tnum whitespace-nowrap font-medium" style={{ color: r.elapsedMin >= 15 ? 'var(--red)' : 'var(--fg)' }}>{r.elapsedMin}분</span>
        : <span className="whitespace-nowrap text-[var(--fg-subtle)]">—</span>,
  },
];

export function EnvEvents() {
  const events = useEnvStore((s) => s.data.events);
  const openEvent = useEnvStore((s) => s.openEvent);
  const [item, setItem] = useState<'all' | MetricKey>('all');
  const [sev, setSev] = useState<'all' | Severity>('all');
  const [status, setStatus] = useState<'all' | 'open' | 'done'>('all');
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    let list = events;
    if (item !== 'all') list = list.filter((e) => e.item === item);
    if (sev !== 'all') list = list.filter((e) => e.severity === sev);
    if (status === 'open') list = list.filter((e) => OPEN_STATUS.includes(e.status));
    if (status === 'done') list = list.filter((e) => !OPEN_STATUS.includes(e.status));
    return list;
  }, [events, item, sev, status]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pages - 1);
  const rows = filtered.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);

  const sel = 'h-8 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 text-[0.78rem] font-medium focus:outline-none';

  return (
    <Card className="flex h-full flex-col">
      <CardHeader
        title={<span className="flex items-center gap-2">즉시 확인 필요 환경 이벤트<span className="tnum text-[0.78rem] font-normal text-[var(--fg-subtle)]">{filtered.length}건</span></span>}
        actions={
          <div className="flex flex-wrap items-center gap-1.5">
            <select value={item} onChange={(e) => { setItem(e.target.value as never); setPage(0); }} className={sel}>
              <option value="all">전체 항목</option>
              {Object.entries(METRIC).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
            <select value={sev} onChange={(e) => { setSev(e.target.value as never); setPage(0); }} className={sel}>
              <option value="all">전체 위험도</option>
              {Object.entries(SEVERITY).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
            <select value={status} onChange={(e) => { setStatus(e.target.value as never); setPage(0); }} className={sel}>
              <option value="all">전체 상태</option>
              <option value="open">미처리</option>
              <option value="done">처리 완료</option>
            </select>
          </div>
        }
      />
      <CardBody className="flex flex-1 flex-col p-1">
        {rows.length === 0 ? (
          <div className="grid flex-1 place-items-center gap-1 py-8 text-center">
            <Icon name="check-circle" size={22} className="mx-auto text-[var(--green)]" />
            <span className="text-[0.86rem] font-medium">조건에 해당하는 환경 이벤트가 없습니다.</span>
          </div>
        ) : (
          <>
            <DataTable columns={eventColumns} rows={rows} align="center" onRowClick={(r) => openEvent(r.id)} />
            {pages > 1 ? (
              <div className="mt-auto flex items-center justify-end gap-2 px-3 pt-2 text-[0.78rem]">
                <button onClick={() => setPage(Math.max(0, safePage - 1))} disabled={safePage === 0} className="rounded-md border border-[var(--border)] px-2 py-1 disabled:opacity-40">이전</button>
                <span className="tnum text-[var(--fg-muted)]">{safePage + 1} / {pages}</span>
                <button onClick={() => setPage(Math.min(pages - 1, safePage + 1))} disabled={safePage >= pages - 1} className="rounded-md border border-[var(--border)] px-2 py-1 disabled:opacity-40">다음</button>
              </div>
            ) : null}
          </>
        )}
      </CardBody>
    </Card>
  );
}
