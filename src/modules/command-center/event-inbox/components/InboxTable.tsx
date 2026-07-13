/**
 * ============================================================================
 * 파일: src/modules/command-center/event-inbox/components/InboxTable.tsx
 * 목적: 이벤트 인박스 목록 테이블 (필터·정렬·선택·페이지네이션)
 * 설명: store의 필터/정렬을 적용해 이벤트를 표로 보여준다. 좌측 체크박스로 일괄
 *       선택하고, 행 클릭 시 상세 드로어를 연다. 위험도와 처리 상태는 분리된 열로
 *       표기하고, 담당자·경과/SLA·AI 신뢰도를 함께 보여준다. 8건 단위 페이지네이션.
 * 주요 export: InboxTable, useFilteredEvents
 * ============================================================================
 */
import { useMemo } from 'react';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { useInboxStore } from '../store';
import { OPEN_STATUS, type InboxEvent } from '../mock';
import { DomainBadge, RiskPill, StatusBadge, SlaBadge, confText } from './bits';

const RISK_ORDER: Record<InboxEvent['risk'], number> = { high: 0, medium: 1, low: 2 };

/** store 필터/정렬을 적용한 이벤트 목록을 파생한다. */
export function useFilteredEvents(): InboxEvent[] {
  const events = useInboxStore((s) => s.data.events);
  const f = useInboxStore((s) => s.filters);
  return useMemo(() => {
    const q = f.query.trim().toLowerCase();
    let list = events.filter((e) => {
      if (f.domain !== 'all' && e.domain !== f.domain) return false;
      if (f.risk !== 'all' && e.risk !== f.risk) return false;
      if (f.status !== 'all' && e.status !== f.status) return false;
      if (f.assignee !== 'all') {
        if (f.assignee === '미지정') { if (e.assignee) return false; }
        else if (e.assignee !== f.assignee) return false;
      }
      if (f.onlyOpen && !OPEN_STATUS.includes(e.status)) return false;
      if (q && !(`${e.title} ${e.zone} ${e.id}`.toLowerCase().includes(q))) return false;
      return true;
    });
    list = [...list].sort((a, b) => {
      if (f.sort === 'risk') return RISK_ORDER[a.risk] - RISK_ORDER[b.risk] || b.occurredAt.localeCompare(a.occurredAt);
      if (f.sort === 'elapsed') {
        const ao = OPEN_STATUS.includes(a.status) ? 1 : 0;
        const bo = OPEN_STATUS.includes(b.status) ? 1 : 0;
        if (ao !== bo) return bo - ao; // 열린 항목 먼저
        return b.elapsedMin - a.elapsedMin;
      }
      return b.occurredAt.localeCompare(a.occurredAt); // latest
    });
    return list;
  }, [events, f]);
}

export function InboxTable() {
  const rows = useFilteredEvents();
  const selected = useInboxStore((s) => s.selected);
  const toggleSelect = useInboxStore((s) => s.toggleSelect);
  const setSelected = useInboxStore((s) => s.setSelected);
  const openEvent = useInboxStore((s) => s.openEvent);

  const allSelected = rows.length > 0 && rows.every((r) => selected.includes(r.id));
  const someSelected = rows.some((r) => selected.includes(r.id));
  const toggleAll = () => setSelected(allSelected ? [] : rows.map((r) => r.id));

  const columns: Column<InboxEvent>[] = [
    {
      header: '',
      className: 'w-9',
      cell: (r) => (
        <button
          onClick={(ev) => { ev.stopPropagation(); toggleSelect(r.id); }}
          className={cn('grid h-4 w-4 place-items-center rounded border transition-colors', selected.includes(r.id) ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]' : 'border-[var(--border-strong)] hover:border-[var(--accent)]')}
          aria-label="선택"
        >
          {selected.includes(r.id) ? <Icon name="check" size={11} /> : null}
        </button>
      ),
    },
    { header: '발생', cell: (r) => <span className="tnum whitespace-nowrap text-[var(--fg-muted)]">{r.occurredAt}</span> },
    { header: '도메인', cell: (r) => <DomainBadge domain={r.domain} /> },
    {
      header: '이벤트',
      cell: (r) => (
        <div className="min-w-0">
          <div className="truncate font-medium">{r.title}</div>
          <div className="tnum truncate text-[0.72rem] text-[var(--fg-subtle)]">{r.id} · {r.plant} · {r.zone}</div>
        </div>
      ),
    },
    { header: '근거', className: 'max-w-[180px]', cell: (r) => <span className="block truncate text-[0.78rem] text-[var(--fg-muted)]" title={r.signal}>{r.signal}</span> },
    { header: 'AI', cell: (r) => confText(r.aiConf) },
    { header: '위험도', cell: (r) => <RiskPill risk={r.risk} /> },
    { header: '상태', cell: (r) => <StatusBadge status={r.status} /> },
    { header: '담당자', cell: (r) => <span className="whitespace-nowrap text-[var(--fg-muted)]">{r.assignee ?? <span className="text-[var(--fg-subtle)]">미지정</span>}</span> },
    { header: '경과', cell: (r) => <SlaBadge e={r} /> },
  ];

  // 헤더 체크박스(전체 선택) — DataTable 헤더는 문자열이므로 첫 열 헤더에 넣지 않고 별도 표기 대신 라벨을 비움.
  return (
    <div>
      {rows.length > 0 ? (
        <div className="mb-1.5 flex items-center gap-2 px-1">
          <button
            onClick={toggleAll}
            className={cn('grid h-4 w-4 place-items-center rounded border transition-colors', allSelected ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]' : someSelected ? 'border-[var(--accent)] text-[var(--accent)]' : 'border-[var(--border-strong)] hover:border-[var(--accent)]')}
            aria-label="전체 선택"
          >
            {allSelected ? <Icon name="check" size={11} /> : someSelected ? <Icon name="minus" size={11} /> : null}
          </button>
          <span className="text-[0.74rem] text-[var(--fg-subtle)]">{rows.length}건 · 행을 클릭하면 상세가 열립니다</span>
        </div>
      ) : null}
      <DataTable columns={columns} rows={rows} onRowClick={(r) => openEvent(r.id)} pageSize={8} />
    </div>
  );
}
