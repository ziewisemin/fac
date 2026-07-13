/**
 * ============================================================================
 * 파일: src/modules/reports/carbon-mrv/components/MrvTable.tsx
 * 목적: MRV 산정 목록 테이블 (필터 적용 + 3축 상태 + 완전성)
 * 설명: store 필터를 적용해 산정을 표로 보여준다. 감축 활동·공장·기간·기준 시나리오·
 *       감축량(tCO₂e)·데이터 완전성·산정/검토/검증 상태·담당자를 표기하고, 잠정값과
 *       확정값을 구분한다. 행 클릭 시 상세 드로어를 연다. 8건 단위 페이지네이션.
 * 주요 export: MrvTable, useFilteredCalcs
 * ============================================================================
 */
import { useMemo } from 'react';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { Icon } from '@/shared/ui/Icon';
import { useMrvStore } from '../store';
import { type MrvCalc } from '../mock';
import { ActivityBadge, CalcBadge, ReviewBadge, VerifyBadge, CompletenessMeter, Co2e, ValueTag } from './bits';

export function useFilteredCalcs(): MrvCalc[] {
  const calcs = useMrvStore((s) => s.data.calcs);
  const f = useMrvStore((s) => s.filters);
  return useMemo(() => {
    const q = f.query.trim().toLowerCase();
    return calcs.filter((c) => {
      if (f.plant !== 'all' && c.plant !== f.plant) return false;
      if (f.activity !== 'all' && c.activity !== f.activity) return false;
      if (f.scope !== 'all' && c.scope !== f.scope) return false;
      if (f.calc !== 'all' && c.calc !== f.calc) return false;
      if (f.verify !== 'all' && c.verify !== f.verify) return false;
      if (q && !(`${c.id} ${c.desc} ${c.period}`.toLowerCase().includes(q))) return false;
      return true;
    });
  }, [calcs, f]);
}

export function MrvTable() {
  const rows = useFilteredCalcs();
  const openCalc = useMrvStore((s) => s.openCalc);

  const columns: Column<MrvCalc>[] = [
    { header: '산정 ID', cell: (c) => <span className="tnum whitespace-nowrap font-medium">{c.id}</span> },
    { header: '감축 활동', cell: (c) => <ActivityBadge activity={c.activity} /> },
    { header: '공장', cell: (c) => <span className="whitespace-nowrap text-[0.78rem] text-[var(--fg-muted)]">{c.plant}</span> },
    { header: '대상 기간', cell: (c) => <span className="whitespace-nowrap text-[var(--fg-muted)]">{c.period}</span> },
    { header: '기준 시나리오', cell: (c) => <span className="block max-w-[150px] truncate text-[0.78rem] text-[var(--fg-muted)]" title={c.baseline}>{c.baseline}</span> },
    { header: '감축량', cell: (c) => <span className="flex items-center gap-1.5 whitespace-nowrap"><Co2e value={c.amount} /><ValueTag provisional={c.provisional} /></span> },
    { header: '완전성', className: 'w-28', cell: (c) => <CompletenessMeter pct={c.completenessPct} state={c.completeness} compact /> },
    { header: '산정', cell: (c) => <CalcBadge status={c.calc} /> },
    { header: '검토', cell: (c) => (c.review === 'none' ? <span className="text-[var(--fg-subtle)]">—</span> : <ReviewBadge status={c.review} />) },
    { header: '검증', cell: (c) => <VerifyBadge status={c.verify} /> },
    { header: '담당자', cell: (c) => <span className="whitespace-nowrap text-[0.78rem] text-[var(--fg-muted)]">{c.owner}</span> },
    { header: '', right: true, cell: (c) => <button onClick={(e) => { e.stopPropagation(); openCalc(c.id); }} className="grid h-6 w-6 place-items-center rounded-md text-[var(--fg-muted)] hover:bg-[var(--surface-2)]" aria-label="상세"><Icon name="chevron-right" size={14} /></button> },
  ];

  return <DataTable columns={columns} rows={rows} onRowClick={(c) => openCalc(c.id)} pageSize={8} />;
}
