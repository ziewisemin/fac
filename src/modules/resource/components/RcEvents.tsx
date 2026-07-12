/**
 * ============================================================================
 * 파일: src/modules/resource/components/RcEvents.tsx
 * 목적: 즉시 확인 필요 이벤트 표
 * 설명: PVC 초과·배터리 감지·금속 회수율 저하·이물 증가·로봇 미선별·SRF 규격 등
 *       확인이 필요한 선별 이벤트를 최신순으로 보여준다. 카드 안에 라인/위험도/처리
 *       상태 필터를 두고 6건 단위로 페이지네이션한다. 위험도(긴급/주의/관찰/정보)와
 *       처리 상태(신규~종료)는 분리된 축이다. 행 클릭 시 상세 드로어를 연다.
 * 주요 export: RcEvents, eventColumns, eventColumnsCompact
 * ============================================================================
 */
import { useMemo, useState } from 'react';
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { StatusPill } from '@/shared/ui/StatusPill';
import { Icon } from '@/shared/ui/Icon';
import { useRcStore } from '../store';
import { SEVERITY, EVENT_STATUS, STAGE, OPEN_STATUS, type RcEvent, type Severity } from '../mock';
import { StageBadge, EventKindBadge, ConfBar, DetChip } from './bits';

const PAGE_SIZE = 6;

export const eventColumns: Column<RcEvent>[] = [
  { header: '발생 시각', cell: (r) => <span className="tnum whitespace-nowrap text-[var(--fg-muted)]">{r.time}</span> },
  { header: '라인', cell: (r) => <span className="whitespace-nowrap font-medium">{r.line}</span> },
  { header: '공정 단계', cell: (r) => <StageBadge stage={r.stage} /> },
  { header: '이벤트 유형', cell: (r) => <EventKindBadge kind={r.kind} /> },
  { header: '감지 물질', cell: (r) => (r.material ? <DetChip kind={r.material} /> : <span className="text-[var(--fg-subtle)]">—</span>) },
  {
    header: '현재값 / 기준',
    cell: (r) => (
      <span className="tnum whitespace-nowrap text-[0.82rem]">
        <span className="font-semibold">{r.value}</span>
        <span className="text-[var(--fg-subtle)]"> / {r.limit}</span>
      </span>
    ),
  },
  { header: 'AI 신뢰도', cell: (r) => <ConfBar value={r.aiConf} /> },
  { header: '위험도', cell: (r) => <StatusPill tone={SEVERITY[r.severity].tone as never}>{SEVERITY[r.severity].label}</StatusPill> },
  { header: '처리 상태', cell: (r) => <StatusPill tone={EVENT_STATUS[r.status].tone as never}>{EVENT_STATUS[r.status].label}</StatusPill> },
  { header: '담당자', cell: (r) => <span className="whitespace-nowrap text-[var(--fg-muted)]">{r.assignee ?? '미지정'}</span> },
  {
    header: '경과',
    cell: (r) =>
      OPEN_STATUS.includes(r.status)
        ? <span className="tnum whitespace-nowrap font-medium" style={{ color: r.elapsedMin >= 20 ? 'var(--red)' : 'var(--fg)' }}>{r.elapsedMin}분</span>
        : <span className="whitespace-nowrap text-[var(--fg-subtle)]">—</span>,
  },
];

/** AI 신뢰도 % (막대 없이 색상 텍스트) — 컴팩트 목록용 */
function confText(v: number) {
  const tone = v >= 90 ? 'green' : v >= 80 ? 'amber' : 'red';
  return <span className="tnum whitespace-nowrap font-semibold" style={{ color: `var(--${tone})` }}>{v}%</span>;
}

/**
 * 컴팩트 이벤트 열 (KPI 선별 이상 모달용) — 열 수를 8개로 줄여 가로 스크롤 없이
 * 모달에서 전부 보이게 한다. 공정 단계는 라인 아래 보조 표기, 감지 물질·경과는
 * 상세 드로어에서 확인한다.
 */
export const eventColumnsCompact: Column<RcEvent>[] = [
  { header: '발생 시각', cell: (r) => <span className="tnum whitespace-nowrap text-[var(--fg-muted)]">{r.time}</span> },
  {
    header: '라인 · 공정',
    cell: (r) => (
      <span className="inline-flex flex-col items-center leading-tight">
        <span className="whitespace-nowrap font-medium">{r.line}</span>
        <span className="whitespace-nowrap text-[0.68rem] text-[var(--fg-subtle)]">{STAGE[r.stage].label}</span>
      </span>
    ),
  },
  { header: '이벤트 유형', cell: (r) => <EventKindBadge kind={r.kind} /> },
  {
    header: '현재값 / 기준',
    cell: (r) => (
      <span className="tnum whitespace-nowrap text-[0.82rem]">
        <span className="font-semibold">{r.value}</span>
        <span className="text-[var(--fg-subtle)]"> / {r.limit}</span>
      </span>
    ),
  },
  { header: 'AI 신뢰도', cell: (r) => confText(r.aiConf) },
  { header: '위험도', cell: (r) => <StatusPill tone={SEVERITY[r.severity].tone as never}>{SEVERITY[r.severity].label}</StatusPill> },
  { header: '처리 상태', cell: (r) => <StatusPill tone={EVENT_STATUS[r.status].tone as never}>{EVENT_STATUS[r.status].label}</StatusPill> },
  { header: '담당자', cell: (r) => <span className="whitespace-nowrap text-[var(--fg-muted)]">{r.assignee ?? '미지정'}</span> },
];

export function RcEvents() {
  const events = useRcStore((s) => s.data.events);
  const openEvent = useRcStore((s) => s.openEvent);
  const [line, setLine] = useState('all');
  const [sev, setSev] = useState<'all' | Severity>('all');
  const [status, setStatus] = useState<'all' | 'open' | 'done'>('all');
  const [page, setPage] = useState(0);

  const lines = useMemo(() => [...new Set(events.map((e) => e.line))], [events]);
  const filtered = useMemo(() => {
    let list = events;
    if (line !== 'all') list = list.filter((e) => e.line === line);
    if (sev !== 'all') list = list.filter((e) => e.severity === sev);
    if (status === 'open') list = list.filter((e) => OPEN_STATUS.includes(e.status));
    if (status === 'done') list = list.filter((e) => !OPEN_STATUS.includes(e.status));
    return list;
  }, [events, line, sev, status]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pages - 1);
  const rows = filtered.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);
  const sel = 'h-8 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 text-[0.78rem] font-medium focus:outline-none';

  return (
    <Card className="flex flex-col">
      <CardHeader
        title={<span className="flex items-center gap-2">즉시 확인 필요 이벤트<span className="tnum text-[0.78rem] font-normal text-[var(--fg-subtle)]">{filtered.length}건</span></span>}
        actions={
          <div className="flex flex-wrap items-center gap-1.5">
            <select value={line} onChange={(e) => { setLine(e.target.value); setPage(0); }} className={sel}>
              <option value="all">전체 라인</option>
              {lines.map((l) => <option key={l} value={l}>{l}</option>)}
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
      <CardBody className="flex flex-col p-1">
        {rows.length === 0 ? (
          <div className="grid place-items-center gap-1 py-8 text-center">
            <Icon name="check-circle" size={22} className="mx-auto text-[var(--green)]" />
            <span className="text-[0.86rem] font-medium">조건에 해당하는 선별 이벤트가 없습니다.</span>
          </div>
        ) : (
          <>
            <DataTable columns={eventColumns} rows={rows} align="center" onRowClick={(r) => openEvent(r.id)} />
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
