/**
 * ============================================================================
 * 파일: src/modules/reports/carbon-mrv/components/MrvKpi.tsx
 * 목적: 탄소 MRV 핵심 현황 카드 6종
 * 설명: 총 CO₂ 감축량(tCO₂e)·검증 완료 감축량·데이터 완전성·산정 검토 대기·공시
 *       준비율·주요 감축원을 카드로 보여준다. 감축량은 tCO₂e로 표기하고, 완전성/공시
 *       카드는 부족·미완료 수를 함께 보여준다. 클릭 시 목록 필터 또는 상세로 연결한다.
 * 주요 export: MrvKpi
 * ============================================================================
 */
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { useMrvStore } from '../store';

export function MrvKpi() {
  const kpi = useMrvStore((s) => s.data.kpi);
  const kpiCard = useMrvStore((s) => s.kpiCard);
  const setKpiCard = useMrvStore((s) => s.setKpiCard);
  const openGap = useMrvStore((s) => s.openGap);

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
      {/* 총 감축량 */}
      <KpiBtn active={false} tone="green" icon="leaf" label="총 CO₂ 감축량" onClick={() => setKpiCard('total')}
        value={kpi.total.toLocaleString()} unit="tCO₂e"
        sub={<span className="inline-flex items-center gap-0.5"><Icon name={kpi.vsPrevPct >= 0 ? 'trending-up' : 'trending-down'} size={11} style={{ color: kpi.vsPrevPct >= 0 ? 'var(--green)' : 'var(--red)' }} />전월 대비 {kpi.vsPrevPct > 0 ? '+' : ''}{kpi.vsPrevPct}%</span>} />
      {/* 검증 완료 감축량 */}
      <KpiBtn active={kpiCard === 'verified'} tone="blue" icon="shield-check" label="검증 완료 감축량" onClick={() => setKpiCard('verified')}
        value={kpi.verified.toLocaleString()} unit="tCO₂e" sub={`검토·검증 중 ${kpi.verifying.toLocaleString()} tCO₂e`} />
      {/* 데이터 완전성 */}
      <KpiBtn active={false} tone={kpi.completenessPct >= 90 ? 'green' : 'amber'} icon="database" label="데이터 완전성" onClick={() => openGap('all')}
        value={`${kpi.completenessPct}`} unit="%" sub={`누락·추정 ${kpi.gapCount}건`} />
      {/* 산정 검토 대기 */}
      <KpiBtn active={kpiCard === 'reviewWait'} tone="amber" icon="eye" label="산정 검토 대기" onClick={() => setKpiCard('reviewWait')}
        value={`${kpi.reviewWait + kpi.approvalWait}`} unit="건" sub={`담당자 ${kpi.reviewWait} · 승인 ${kpi.approvalWait}`} />
      {/* 공시 준비율 */}
      <KpiBtn active={kpiCard === 'disclosure'} tone="violet" icon="file-bar-chart" label="공시 준비율" onClick={() => setKpiCard('disclosure')}
        value={`${kpi.disclosurePct}`} unit="%" sub={`완료 ${kpi.disclosureDone} · 보완 ${kpi.disclosureTodo}`} />
      {/* 주요 감축원 */}
      <div className="flex flex-col gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-left">
        <span className="flex items-center gap-1.5 text-[0.74rem] font-medium text-[var(--fg-muted)]">
          <span className="grid h-5 w-5 place-items-center rounded-md" style={{ background: 'var(--green-soft)', color: 'var(--green)' }}><Icon name="recycle" size={12} /></span>주요 감축원
        </span>
        <span className="truncate text-[1.02rem] font-semibold" title={kpi.topActivity}>{kpi.topActivity}</span>
        <span className="text-[0.68rem] text-[var(--fg-subtle)]">전체 기여 {kpi.topSharePct}%</span>
      </div>
    </div>
  );
}

function KpiBtn({ active, tone, icon, label, value, unit, sub, onClick }: { active: boolean; tone: string; icon: string; label: string; value: string; unit: string; sub: React.ReactNode; onClick: () => void }) {
  return (
    <button onClick={onClick} className={cn('flex flex-col gap-1 rounded-xl border p-3 text-left transition-all', active ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : 'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)]')}>
      <span className="flex items-center gap-1.5 text-[0.74rem] font-medium text-[var(--fg-muted)]">
        <span className="grid h-5 w-5 place-items-center rounded-md" style={{ background: `var(--${tone}-soft)`, color: `var(--${tone})` }}><Icon name={icon} size={12} /></span>{label}
      </span>
      <span className="tnum text-[1.4rem] font-semibold leading-none" style={{ color: `var(--${tone})` }}>{value}<span className="ml-0.5 text-[0.68rem] font-normal text-[var(--fg-muted)]">{unit}</span></span>
      <span className="truncate text-[0.68rem] text-[var(--fg-subtle)]">{sub}</span>
    </button>
  );
}
