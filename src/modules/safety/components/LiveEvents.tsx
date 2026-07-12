/**
 * ============================================================================
 * 파일: src/modules/safety/components/LiveEvents.tsx
 * 목적: 실시간 안전 이벤트 표
 * 설명: 감지된 안전 이벤트를 최신순으로 보여준다. 카드 안에 유형/위험도/처리 상태
 *       필터를 두고(페이지 공통 필터 바 없음), 행 클릭 시 상세 드로어를 연다.
 *       열 순서는 위험도 → 처리 상태 → AI 신뢰도 → 담당자 규칙을 따른다.
 * 주요 export: LiveEvents
 * ============================================================================
 */
import { useMemo, useState } from 'react';
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { StatusPill } from '@/shared/ui/StatusPill';
import { Icon } from '@/shared/ui/Icon';
import { useSafetyStore } from '../store';
import { SEVERITY, EVENT_STATUS, EVENT_TYPE, OPEN_STATUS, type SafetyEvent, type EventType, type Severity } from '../mock';

const PAGE_SIZE = 6;

export const eventColumns: Column<SafetyEvent>[] = [
  { header: '발생 시각', cell: (r) => <span className="tnum whitespace-nowrap text-[var(--fg-muted)]">{r.time}</span> },
  {
    header: '이벤트 유형',
    cell: (r) => (
      <span className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap font-medium">
        <Icon name={EVENT_TYPE[r.type].icon} size={14} style={{ color: `var(--${EVENT_TYPE[r.type].tone})` }} />
        {r.detail}
      </span>
    ),
  },
  { header: '구역', cell: (r) => <span className="whitespace-nowrap">{r.zone}</span> },
  { header: '카메라', cell: (r) => <span className="tnum whitespace-nowrap text-[var(--fg-muted)]">{r.camera}</span> },
  { header: '위험도', cell: (r) => <StatusPill tone={SEVERITY[r.severity].tone as never}>{SEVERITY[r.severity].label}</StatusPill> },
  { header: '처리 상태', cell: (r) => <StatusPill tone={EVENT_STATUS[r.status].tone as never}>{EVENT_STATUS[r.status].label}</StatusPill> },
  { header: 'AI 신뢰도', cell: (r) => <span className="tnum whitespace-nowrap">{r.aiConfidence}%</span> },
  { header: '담당자', cell: (r) => <span className="whitespace-nowrap text-[var(--fg-muted)]">{r.assignee ?? '미지정'}</span> },
  {
    header: '경과',
    cell: (r) =>
      OPEN_STATUS.includes(r.status)
        ? <span className="tnum whitespace-nowrap font-medium" style={{ color: r.elapsedMin >= 15 ? 'var(--red)' : 'var(--fg)' }}>{r.elapsedMin}분</span>
        : <span className="whitespace-nowrap text-[var(--fg-subtle)]">—</span>,
  },
];

export function LiveEvents() {
  const events = useSafetyStore((s) => s.data.events);
  const openEvent = useSafetyStore((s) => s.openEvent);
  const openTrend = useSafetyStore((s) => s.openTrend);
  const [type, setType] = useState<'all' | EventType>('all');
  const [sev, setSev] = useState<'all' | Severity>('all');
  const [status, setStatus] = useState<'all' | 'open' | 'done'>('all');
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    let list = events;
    if (type !== 'all') list = list.filter((e) => e.type === type);
    if (sev !== 'all') list = list.filter((e) => e.severity === sev);
    if (status === 'open') list = list.filter((e) => OPEN_STATUS.includes(e.status));
    if (status === 'done') list = list.filter((e) => !OPEN_STATUS.includes(e.status));
    return list;
  }, [events, type, sev, status]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pages - 1);
  const rows = filtered.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);

  const sel = 'h-8 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 text-[0.78rem] font-medium focus:outline-none';

  return (
    <Card className="flex h-full flex-col">
      <CardHeader
        title={<span className="flex items-center gap-2">실시간 안전 이벤트<span className="tnum text-[0.78rem] font-normal text-[var(--fg-subtle)]">{filtered.length}건</span></span>}
        actions={
          <div className="flex flex-wrap items-center gap-1.5">
            <select value={type} onChange={(e) => { setType(e.target.value as never); setPage(0); }} className={sel}>
              <option value="all">전체 유형</option>
              {Object.entries(EVENT_TYPE).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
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
            <button onClick={openTrend} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border)] px-2.5 text-[0.78rem] font-medium text-[var(--fg-muted)] hover:bg-[var(--surface-2)]">
              <Icon name="activity" size={14} />안전 이벤트 추세
            </button>
          </div>
        }
      />
      <CardBody className="flex flex-1 flex-col p-1">
        {rows.length === 0 ? (
          <div className="grid flex-1 place-items-center gap-1 py-8 text-center">
            <Icon name="check-circle" size={22} className="mx-auto text-[var(--green)]" />
            <span className="text-[0.86rem] font-medium">조건에 해당하는 안전 이벤트가 없습니다.</span>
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
