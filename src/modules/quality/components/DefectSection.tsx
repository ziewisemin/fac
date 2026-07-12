/**
 * ============================================================================
 * 파일: src/modules/quality/components/DefectSection.tsx
 * 목적: 최근 불량 목록 (검색·필터·정렬·페이지네이션)
 * 설명: 최근 불량을 표로 보여준다. KPI 카드(미처리/긴급)·주요 불량 유형 클릭 필터와
 *       로컬 검색/상태 필터를 함께 적용한다. 행 클릭 시 상세 드로어를 연다.
 * 주요 export: DefectSection
 * ============================================================================
 */
import { useMemo, useState } from 'react';
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { StatusPill } from '@/shared/ui/StatusPill';
import { Icon } from '@/shared/ui/Icon';
import { useQualityStore } from '../store';
import { SEVERITY, DEFECT_STATUS, type Defect } from '../mock';

// 페이지당 행 수는 컴포넌트에서 '주요 불량 유형' 항목 수에 맞춰 동적으로 정한다.

const columns: Column<Defect>[] = [
  { header: '시각', cell: (r) => <span className="tnum whitespace-nowrap text-[var(--fg-muted)]">{r.time}</span> },
  {
    header: '제품 / LOT',
    cell: (r) => (
      <div className="whitespace-nowrap">
        <div className="font-medium">{r.productCode}</div>
        <div className="tnum text-[0.72rem] text-[var(--fg-subtle)]">LOT {r.lot}</div>
      </div>
    ),
  },
  { header: '검사 설비', cell: (r) => <span className="whitespace-nowrap text-[var(--fg-muted)]">{r.station}</span> },
  { header: '불량 유형', cell: (r) => <span className="whitespace-nowrap font-medium">{r.type}</span> },
  { header: '위험도', cell: (r) => <StatusPill tone={SEVERITY[r.severity].tone as never}>{SEVERITY[r.severity].label}</StatusPill> },
  { header: '처리 상태', cell: (r) => <StatusPill tone={DEFECT_STATUS[r.status].tone as never}>{DEFECT_STATUS[r.status].label}</StatusPill> },
  { header: 'AI 신뢰도', cell: (r) => <span className="tnum whitespace-nowrap">{r.aiConfidence}%</span> },
  { header: '담당자', cell: (r) => <span className="whitespace-nowrap text-[var(--fg-muted)]">{r.assignee ?? '미지정'}</span> },
];

export function DefectSection() {
  const defects = useQualityStore((s) => s.data.defects);
  const typeFilter = useQualityStore((s) => s.typeFilter);
  const setTypeFilter = useQualityStore((s) => s.setTypeFilter);
  const openDefect = useQualityStore((s) => s.openDefect);
  // 페이지당 행 수 = 주요 불량 유형 항목 수 (옆 카드와 높이 맞춤)
  const topCount = useQualityStore((s) => s.data.topDefects.length);
  const pageSize = Math.max(1, topCount);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('전체');
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    let list = defects;
    if (typeFilter) list = list.filter((d) => d.type === typeFilter);
    if (status !== '전체') list = list.filter((d) => DEFECT_STATUS[d.status].label === status);
    if (q.trim()) {
      const s = q.trim();
      list = list.filter((d) => `${d.product} ${d.productCode} ${d.lot} ${d.type}`.includes(s));
    }
    return list;
  }, [defects, typeFilter, status, q]);

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, pages - 1);
  const rows = filtered.slice(safePage * pageSize, safePage * pageSize + pageSize);

  return (
    <Card className="flex h-full flex-col">
      <CardHeader
        title={
          <span className="flex items-center gap-2">
            최근 불량
            <span className="tnum text-[0.78rem] font-normal text-[var(--fg-subtle)]">{filtered.length}건</span>
            {typeFilter ? (
              <button onClick={() => setTypeFilter(null)} className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[0.72rem] font-medium text-[var(--accent)]">
                {typeFilter} <Icon name="x" size={11} />
              </button>
            ) : null}
          </span>
        }
        actions={
          <div className="flex items-center gap-1.5">
            <div className="flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border)] px-2 text-[var(--fg-muted)]">
              <Icon name="search" size={14} />
              <input value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} placeholder="제품·LOT·유형" className="w-28 bg-transparent text-[0.78rem] text-[var(--fg)] placeholder:text-[var(--fg-subtle)] focus:outline-none" />
            </div>
            <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(0); }} className="h-8 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 text-[0.78rem] font-medium focus:outline-none">
              <option value="전체">전체 상태</option>
              {Object.values(DEFECT_STATUS).map((s) => (
                <option key={s.label} value={s.label}>{s.label}</option>
              ))}
            </select>
          </div>
        }
      />
      <CardBody className="flex flex-1 flex-col p-1">
        {rows.length === 0 ? (
          <div className="grid flex-1 place-items-center text-[0.86rem] text-[var(--fg-muted)]">조건에 해당하는 불량이 없습니다.</div>
        ) : (
          <>
            <DataTable columns={columns} rows={rows} align="center" onRowClick={(r) => openDefect(r.id)} />
            {/* 페이지네이션은 카드 하단에 고정(빈 공간은 위로 채워짐) */}
            <div className="mt-auto flex items-center justify-end gap-2 px-3 pt-2 text-[0.78rem]">
              <button onClick={() => setPage(Math.max(0, safePage - 1))} disabled={safePage === 0} className="rounded-md border border-[var(--border)] px-2 py-1 disabled:opacity-40">이전</button>
              <span className="tnum text-[var(--fg-muted)]">{safePage + 1} / {pages}</span>
              <button onClick={() => setPage(Math.min(pages - 1, safePage + 1))} disabled={safePage >= pages - 1} className="rounded-md border border-[var(--border)] px-2 py-1 disabled:opacity-40">다음</button>
            </div>
          </>
        )}
      </CardBody>
    </Card>
  );
}
