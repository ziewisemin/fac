/**
 * ============================================================================
 * 파일: src/modules/command-center/pages/EventInboxPage.tsx
 * 목적: 이벤트 인박스 (실시간 이벤트 트리아지)
 * 설명: 위험도 필터 + 이벤트 테이블. 이벤트 데이터는 대시보드와 동일한
 *       useEvents(API)를 공유한다.
 * 주요 export: EventInboxPage (default)
 * ============================================================================
 */
import { useState } from 'react';
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { StatusPill } from '@/shared/ui/StatusPill';
import { cn } from '@/shared/utils/cn';
import { useEvents, type FactoryEvent } from '../api';

const RISK_TONE = { high: 'red', medium: 'amber', low: 'green' } as const;
const RISK_LABEL = { high: 'High', medium: 'Medium', low: 'Low' } as const;

/** 위험도 필터 */
type Filter = 'all' | 'high' | 'medium' | 'low';
const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: '전체' },
  { id: 'high', label: 'High' },
  { id: 'medium', label: 'Medium' },
  { id: 'low', label: 'Low' },
];

const columns: Column<FactoryEvent>[] = [
  {
    header: '이벤트',
    cell: (r) => (
      <div>
        <div className="font-medium">{r.title}</div>
        <div className="tnum text-[0.74rem] text-[var(--fg-subtle)]">
          {r.id} · {r.time}
        </div>
      </div>
    ),
  },
  { header: '구역', cell: (r) => <span className="text-[var(--fg-muted)]">{r.zone}</span> },
  { header: '근거', cell: (r) => <span className="text-[var(--fg-muted)]">{r.signal}</span> },
  {
    header: '위험도',
    cell: (r) => <StatusPill tone={RISK_TONE[r.risk]}>{RISK_LABEL[r.risk]}</StatusPill>,
  },
  { header: '상태', right: true, cell: (r) => <StatusPill tone="neutral">{r.status}</StatusPill> },
];

export default function EventInboxPage() {
  const { data: events } = useEvents();
  const [filter, setFilter] = useState<Filter>('all');

  const rows = (events ?? []).filter((e) => filter === 'all' || e.risk === filter);

  return (
    <Card>
      <CardHeader
        title="이벤트"
        actions={
          <div className="flex gap-1">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={cn(
                  'rounded-md px-2.5 py-1 text-[0.78rem] font-medium transition-colors',
                  filter === f.id
                    ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'text-[var(--fg-muted)] hover:bg-[var(--surface-2)]',
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
        }
      />
      <CardBody className="p-1">
        <DataTable columns={columns} rows={rows} />
      </CardBody>
    </Card>
  );
}
