/**
 * ============================================================================
 * 파일: src/modules/resource/components/KpiCards.tsx
 * 목적: 자원 순환 핵심 현황 카드 6종
 * 설명: ①오늘 원료 투입량 ②자원 회수율 ③금속 회수량 ④SRF 생산량 ⑤선별 이상
 *       ⑥CO₂ 저감량. 전부 클릭 가능하며 숫자·보조 정보는 가운데 정렬.
 *       ⑤선별 이상 → 이벤트 목록 모달(KpiModal), ④SRF → SRF LOT 목록 모달,
 *       나머지는 흐름/추세 모달로 연결한다. 값 파생은 store.data.kpi(단일 진실원본
 *       파생)에서만 하여 카드 숫자 = 목록 개수/합계가 항상 일치하게 한다.
 * 주요 export: KpiCards
 * ============================================================================
 */
import type { ReactNode } from 'react';
import { Card } from '@/shared/ui/Card';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { useRcStore } from '../store';

function KpiCard({ icon, tone, title, titleHint, value, unit, valueTone, children, onClick }: {
  icon: string; tone: string; title: string; titleHint?: string; value: string; unit?: string; valueTone?: string; children: ReactNode; onClick?: () => void;
}) {
  return (
    <Card onClick={onClick} className={cn('flex flex-col p-4 transition-colors', onClick && 'cursor-pointer hover:border-[var(--border-strong)]')}>
      <div className="flex items-center gap-2">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg" style={{ background: `var(--${tone}-soft)`, color: `var(--${tone})` }}>
          <Icon name={icon} size={16} strokeWidth={2} />
        </span>
        <span className="text-[0.8rem] font-medium text-[var(--fg-muted)]" title={titleHint}>{title}</span>
      </div>
      <div className="mt-3 flex items-baseline justify-center gap-1">
        <span className="tnum text-[1.6rem] font-semibold leading-none tracking-tight" style={valueTone ? { color: `var(--${valueTone})` } : undefined}>{value}</span>
        {unit ? <span className="text-[0.82rem] font-medium text-[var(--fg-muted)]">{unit}</span> : null}
      </div>
      <div className="mt-2 text-center text-[0.74rem] text-[var(--fg-muted)]">{children}</div>
    </Card>
  );
}

function Sub({ label, value, tone }: { label: string; value: string | number; tone: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: `var(--${tone})` }} />
      {label} <span className="tnum font-semibold text-[var(--fg)]">{value}</span>
    </span>
  );
}

/** 천단위 콤마 */
function fmt(n: number): string {
  return n.toLocaleString('en-US');
}

export function KpiCards() {
  const kpi = useRcStore((s) => s.data.kpi);
  const setKpi = useRcStore((s) => s.setKpiFilter);
  const openTrend = useRcStore((s) => s.openTrend);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      {/* ① 오늘 원료 투입량 */}
      <KpiCard icon="boxes" tone="accent" title="오늘 원료 투입량" titleHint="공정에 투입된 전체 원료 중량" value={fmt(kpi.input.value)} unit="t" onClick={() => openTrend('input')}>
        <span className="flex flex-wrap justify-center gap-x-3 gap-y-0.5">
          <Sub label="목표 대비" value={`${kpi.input.targetPct}%`} tone={kpi.input.targetPct >= 95 ? 'green' : 'amber'} />
          <Sub label="전일" value={`${kpi.input.vsYesterday > 0 ? '+' : ''}${kpi.input.vsYesterday}%`} tone={kpi.input.vsYesterday >= 0 ? 'green' : 'red'} />
        </span>
      </KpiCard>

      {/* ② 자원 회수율 */}
      <KpiCard icon="recycle" tone="green" title="자원 회수율" titleHint="투입량 대비 회수 가능한 자원(금속·플라스틱·재사용 원료)의 비율" value={`${kpi.recovery.value}`} unit="%" valueTone={kpi.recovery.value >= kpi.recovery.target ? 'green' : 'amber'} onClick={() => openTrend('recovery')}>
        <span className="flex flex-wrap justify-center gap-x-3 gap-y-0.5">
          <Sub label="목표" value={`${kpi.recovery.target}%`} tone="neutral" />
          <Sub label="목표 대비" value={`${kpi.recovery.deltaP > 0 ? '+' : ''}${kpi.recovery.deltaP}%p`} tone={kpi.recovery.deltaP >= 0 ? 'green' : 'red'} />
        </span>
      </KpiCard>

      {/* ③ 금속 회수량 */}
      <KpiCard icon="magnet" tone="violet" title="금속 회수량" titleHint="자력·와전류 선별로 회수한 철·비철 금속 총중량" value={fmt(kpi.metal.value)} unit="t" onClick={() => openTrend('metal')}>
        <span className="flex flex-wrap justify-center gap-x-3 gap-y-0.5">
          <Sub label="철금속" value={`${kpi.metal.ferrous} t`} tone="blue" />
          <Sub label="비철" value={`${kpi.metal.nonferrous} t`} tone="violet" />
        </span>
      </KpiCard>

      {/* ④ SRF 생산량 */}
      <KpiCard icon="flame" tone="amber" title="SRF 생산량" titleHint="SRF: 가연성 폐기물을 가공한 고형연료제품 생산량" value={fmt(kpi.srf.value)} unit="t" onClick={() => setKpi('srf')}>
        <span className="flex flex-wrap justify-center gap-x-3 gap-y-0.5">
          <Sub label="규격 적합" value={`${fmt(kpi.srf.spec)} t`} tone="green" />
          <Sub label="검사 대기" value={`${kpi.srf.waiting} t`} tone="amber" />
        </span>
      </KpiCard>

      {/* ⑤ 선별 이상 */}
      <KpiCard icon="siren" tone="red" title="선별 이상" titleHint="확인이 필요한 미처리 선별 이상 이벤트" value={`${kpi.fault.total}`} unit="건" valueTone={kpi.fault.total > 0 ? 'red' : undefined} onClick={() => setKpi('fault')}>
        <span className="flex flex-wrap justify-center gap-x-3 gap-y-0.5">
          <Sub label="긴급" value={kpi.fault.urgent} tone="red" />
          <Sub label="확인 필요" value={kpi.fault.check} tone="amber" />
        </span>
      </KpiCard>

      {/* ⑥ CO₂ 저감량 */}
      <KpiCard icon="leaf" tone="green" title="CO₂ 저감량" titleHint="MRV: 측정·보고·검증. 자원 회수·SRF 대체·매립 회피로 감축한 온실가스" value={fmt(kpi.co2.value)} unit="tCO₂e" onClick={() => openTrend('co2')}>
        <span className="flex flex-wrap justify-center gap-x-3 gap-y-0.5">
          <span className="text-[var(--fg-subtle)]">이번 달 누적</span>
          <Sub label="목표 대비" value={`${kpi.co2.targetPct}%`} tone={kpi.co2.targetPct >= 100 ? 'green' : 'amber'} />
        </span>
      </KpiCard>
    </div>
  );
}
