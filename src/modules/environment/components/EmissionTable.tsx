/**
 * ============================================================================
 * 파일: src/modules/environment/components/EmissionTable.tsx
 * 목적: 실시간 배출 현황 표 (전폭)
 * 설명: 배출구별 측정 항목의 현재값·법적/사내 기준·기준 대비 비율(막대)·추세·
 *       마지막 수신·센서 상태·현재 상태를 보여준다. 카드 안에 항목·상태 필터를
 *       두고, 행 클릭 시 관련 이벤트 드로어(있으면) 또는 해당 항목 배출 추세로
 *       연결한다. 열이 많아 핵심 열만 두고 폭을 절제한다(개요, 상세는 드로어).
 * 주요 export: EmissionTable, measurementColumns
 * ============================================================================
 */
import { useMemo, useState } from 'react';
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { StatusPill } from '@/shared/ui/StatusPill';
import { Icon } from '@/shared/ui/Icon';
import { useEnvStore } from '../store';
import { METRIC, BAND, SENSOR_STATUS, bandOf, ratioOf, type Measurement, type MetricKey, type Band } from '../mock';
import { MetricBadge, RatioBar } from './bits';

const PAGE_SIZE = 6;

// 최근 추세(스파크라인)는 상세 드로어의 "배출 추세" 탭에서 확인하므로 표에서는 생략한다.
export const measurementColumns: Column<Measurement>[] = [
  { header: '배출구', cell: (r) => <span className="whitespace-nowrap font-medium">{r.point}</span> },
  { header: '공정', cell: (r) => <span className="whitespace-nowrap text-[var(--fg-muted)]">{r.process}</span> },
  { header: '측정 항목', cell: (r) => <MetricBadge item={r.item} /> },
  {
    header: '현재값',
    cell: (r) => (
      <span className="tnum whitespace-nowrap font-semibold" style={{ color: `var(--${BAND[bandOf(r)].tone})` }}>
        {r.value}<span className="ml-0.5 text-[0.72rem] font-normal text-[var(--fg-muted)]">{METRIC[r.item].unit}</span>
      </span>
    ),
  },
  {
    header: '법적 / 사내 기준',
    cell: (r) => (
      <span className="tnum whitespace-nowrap text-[0.8rem] text-[var(--fg-muted)]">
        {r.legalLimit} / <span className="font-semibold text-[var(--fg)]">{r.inhouseLimit}</span>
        <span className="ml-1 text-[0.66rem] text-[var(--fg-subtle)]">적용: 사내</span>
      </span>
    ),
  },
  { header: '기준 대비', cell: (r) => <RatioBar ratio={ratioOf(r)} /> },
  {
    header: '마지막 수신',
    cell: (r) => {
      const bad = r.sensorState === 'down';
      const delay = r.sensorState === 'delay';
      return <span className="tnum whitespace-nowrap text-[0.8rem]" style={{ color: bad ? 'var(--red)' : delay ? 'var(--amber)' : 'var(--fg-muted)' }}>{r.lastRecv}{r.frozenValue ? ' · 최종값' : ''}</span>;
    },
  },
  { header: '센서', cell: (r) => <StatusPill tone={SENSOR_STATUS[r.sensorState].tone as never}>{SENSOR_STATUS[r.sensorState].label}</StatusPill> },
  { header: '현재 상태', cell: (r) => <StatusPill tone={BAND[bandOf(r)].tone as never}>{BAND[bandOf(r)].label}</StatusPill> },
];

export function EmissionTable() {
  const measurements = useEnvStore((s) => s.data.measurements);
  const events = useEnvStore((s) => s.data.events);
  const openEvent = useEnvStore((s) => s.openEvent);
  const openTrend = useEnvStore((s) => s.openTrend);
  const [item, setItem] = useState<'all' | MetricKey>('all');
  const [band, setBand] = useState<'all' | Band>('all');
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    let list = measurements;
    if (item !== 'all') list = list.filter((m) => m.item === item);
    if (band !== 'all') list = list.filter((m) => bandOf(m) === band);
    return list;
  }, [measurements, item, band]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pages - 1);
  const rows = filtered.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);

  // 행 클릭: 관련 미처리 이벤트가 있으면 드로어, 없으면 해당 항목 추세로 연결
  const onRow = (m: Measurement) => {
    const ev = events.find((e) => e.point === m.point && e.item === m.item);
    if (ev) openEvent(ev.id);
    else openTrend(m.item);
  };

  const sel = 'h-8 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 text-[0.78rem] font-medium focus:outline-none';

  return (
    <Card className="flex flex-col">
      <CardHeader
        title={<span className="flex items-center gap-2"><Icon name="activity" size={16} className="text-[var(--fg-muted)]" />실시간 배출 현황<span className="tnum text-[0.78rem] font-normal text-[var(--fg-subtle)]">{filtered.length}개 측정점</span></span>}
        actions={
          <div className="flex flex-wrap items-center gap-1.5">
            <select value={item} onChange={(e) => { setItem(e.target.value as never); setPage(0); }} className={sel}>
              <option value="all">전체 항목</option>
              {Object.entries(METRIC).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
            <select value={band} onChange={(e) => { setBand(e.target.value as never); setPage(0); }} className={sel}>
              <option value="all">전체 상태</option>
              {Object.entries(BAND).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          </div>
        }
      />
      <CardBody className="flex flex-col p-1">
        {filtered.length === 0 ? (
          <div className="grid place-items-center gap-1 py-10 text-center text-[0.86rem] text-[var(--fg-muted)]">
            <Icon name="database" size={22} className="text-[var(--fg-subtle)]" />
            표시할 측정 데이터가 없습니다.
          </div>
        ) : (
          <>
            <DataTable columns={measurementColumns} rows={rows} align="center" onRowClick={onRow} />
            {pages > 1 ? (
              <div className="mt-2 flex items-center justify-end gap-2 px-3 text-[0.78rem]">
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
