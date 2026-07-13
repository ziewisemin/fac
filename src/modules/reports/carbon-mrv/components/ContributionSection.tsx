/**
 * ============================================================================
 * 파일: src/modules/reports/carbon-mrv/components/ContributionSection.tsx
 * 목적: 감축원별 기여도 (누적 막대 + 활동별 상세)
 * 설명: 감축 활동별 감축량·전체 기여 비율·전월 대비·검증 상태·데이터 완전성을 함께
 *       보여준다. 상단 누적 막대로 비중을, 하단 카드로 활동별 상세를 표기하고, 항목을
 *       클릭하면 해당 산정 상세로 이동한다. 감축량은 tCO₂e 단위.
 * 주요 export: ContributionSection
 * ============================================================================
 */
import { useMemo } from 'react';
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { Icon } from '@/shared/ui/Icon';
import { useMrvStore } from '../store';
import { REDUCTION, type MrvCalc } from '../mock';
import { Co2e, VerifyBadge, CompletenessMeter } from './bits';

export function ContributionSection() {
  const calcs = useMrvStore((s) => s.data.calcs);
  const openCalc = useMrvStore((s) => s.openCalc);

  const total = useMemo(() => calcs.reduce((a, c) => a + c.amount, 0) || 1, [calcs]);
  const sorted = useMemo(() => [...calcs].sort((a, b) => b.amount - a.amount), [calcs]);

  if (calcs.length === 0) {
    return (
      <Card><CardHeader title="감축원별 기여도" /><CardBody>
        <div className="grid place-items-center gap-1.5 py-8 text-center"><Icon name="recycle" size={22} className="text-[var(--fg-subtle)]" /><span className="text-[0.84rem] text-[var(--fg-muted)]">산정 결과가 없습니다.</span></div>
      </CardBody></Card>
    );
  }

  return (
    <Card>
      <CardHeader title={<span className="flex items-center gap-2"><Icon name="recycle" size={16} className="text-[var(--fg-muted)]" />감축원별 기여도<span className="text-[0.78rem] font-normal text-[var(--fg-subtle)]">총 {total.toLocaleString()} tCO₂e</span></span>} />
      <CardBody className="grid gap-4">
        {/* 누적 막대 */}
        <div className="flex h-10 w-full overflow-hidden rounded-xl border border-[var(--border)]">
          {sorted.map((c) => {
            const m = REDUCTION[c.activity];
            const w = (c.amount / total) * 100;
            return (
              <button key={c.id} onClick={() => openCalc(c.id)} title={`${m.label} · ${c.amount.toLocaleString()} tCO₂e · ${Math.round(w * 10) / 10}%`}
                style={{ width: `${w}%`, background: `color-mix(in oklab, var(--${m.tone}) 16%, var(--surface))` }}
                className="group relative flex flex-col justify-center overflow-hidden border-r border-[var(--border)] px-2 text-left transition-[filter] last:border-r-0 hover:brightness-95">
                <span className="truncate text-[0.72rem] font-semibold leading-tight" style={{ color: `var(--${m.tone})` }}>{m.label}</span>
                <span className="tnum truncate text-[0.66rem] leading-tight text-[var(--fg-muted)]">{Math.round(w)}%</span>
              </button>
            );
          })}
        </div>

        {/* 활동별 상세 */}
        <div className="grid gap-2">
          {sorted.map((c) => <Row key={c.id} c={c} total={total} onOpen={() => openCalc(c.id)} />)}
        </div>
        <p className="flex items-center gap-1.5 text-[0.72rem] text-[var(--fg-subtle)]"><Icon name="info" size={12} />항목을 클릭하면 해당 산정 상세로 이동합니다.</p>
      </CardBody>
    </Card>
  );
}

function Row({ c, total, onOpen }: { c: MrvCalc; total: number; onOpen: () => void }) {
  const m = REDUCTION[c.activity];
  const share = Math.round((c.amount / total) * 1000) / 10;
  const up = c.vsPrevPct >= 0;
  return (
    <button onClick={onOpen} className="flex items-center gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-left transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)]">
      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md" style={{ background: `var(--${m.tone}-soft)`, color: `var(--${m.tone})` }}><Icon name={m.icon} size={14} /></span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[0.84rem] font-medium">{m.label}</span>
        <span className="text-[0.72rem] text-[var(--fg-subtle)]">전체 기여 {share}%</span>
      </span>
      <span className="hidden w-24 sm:block"><CompletenessMeter pct={c.completenessPct} state={c.completeness} compact /></span>
      <span className="hidden shrink-0 md:block"><VerifyBadge status={c.verify} /></span>
      <span className="inline-flex shrink-0 items-center gap-0.5 tnum text-[0.72rem] font-semibold" style={{ color: up ? 'var(--green)' : 'var(--red)' }}>
        <Icon name={up ? 'trending-up' : 'trending-down'} size={11} />{up ? '+' : ''}{c.vsPrevPct}%
      </span>
      <span className="w-24 shrink-0 text-right"><Co2e value={c.amount} /></span>
    </button>
  );
}
