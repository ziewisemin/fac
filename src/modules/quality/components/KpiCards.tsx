/**
 * ============================================================================
 * 파일: src/modules/quality/components/KpiCards.tsx
 * 목적: 품질 검사 핵심 현황 카드 5종
 * 설명: 오늘 검사 실적 / 양품률 / 미처리 불량 / 긴급 품질 이상 / 검사 설비 상태.
 *       미처리·긴급·설비 카드는 클릭 시 하단 불량 목록/스테이션을 필터링한다.
 * 주요 export: KpiCards
 * ============================================================================
 */
import type { ReactNode } from 'react';
import { Card } from '@/shared/ui/Card';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { useQualityStore, type KpiFilter } from '../store';

function KpiCard({
  icon,
  tone,
  title,
  value,
  unit,
  children,
  active,
  onClick,
}: {
  icon: string;
  tone: string;
  title: string;
  value: string;
  unit?: string;
  children: ReactNode;
  active?: boolean;
  onClick?: () => void;
}) {
  const clickable = !!onClick;
  return (
    <Card
      onClick={onClick}
      className={cn(
        'flex flex-col p-4 transition-colors',
        clickable && 'cursor-pointer hover:border-[var(--border-strong)]',
        active && 'border-[var(--accent)] ring-1 ring-[var(--accent)]',
      )}
    >
      <div className="flex items-center gap-2">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg" style={{ background: `var(--${tone}-soft)`, color: `var(--${tone})` }}>
          <Icon name={icon} size={16} strokeWidth={2} />
        </span>
        <span className="text-[0.8rem] font-medium text-[var(--fg-muted)]">{title}</span>
      </div>
      <div className="mt-3 flex items-baseline justify-center gap-1">
        <span className="tnum text-[1.7rem] font-semibold leading-none tracking-tight">{value}</span>
        {unit ? <span className="text-[0.85rem] font-medium text-[var(--fg-muted)]">{unit}</span> : null}
      </div>
      <div className="mt-2 text-center text-[0.74rem] text-[var(--fg-muted)]">{children}</div>
    </Card>
  );
}

/** 소분류 한 줄 (라벨 값) */
function Sub({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: `var(--${tone})` }} />
      {label} <span className="tnum font-semibold text-[var(--fg)]">{value}</span>
    </span>
  );
}

export function KpiCards() {
  const kpi = useQualityStore((s) => s.data.kpi);
  const setKpi = useQualityStore((s) => s.setKpiFilter);
  const open = (k: KpiFilter) => setKpi(k);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
      <KpiCard icon="scan-search" tone="accent" title="오늘 검사 실적" value={kpi.todayCount.toLocaleString()} unit="건">
        <span style={{ color: 'var(--green)' }} className="font-medium">
          전일 대비 {kpi.todayDeltaPct}% 증가
        </span>
      </KpiCard>

      <KpiCard icon="check-circle" tone="green" title="양품률" value={`${kpi.yieldRate}`} unit="%">
        목표 {kpi.yieldTarget}% 대비 {(kpi.yieldTarget - kpi.yieldRate).toFixed(1)}%p 낮음
      </KpiCard>

      <KpiCard
        icon="gauge" tone="amber" title="미처리 불량" value={`${kpi.pending.total}`} unit="건"
        onClick={() => open('pending')}
      >
        <span className="flex flex-wrap justify-center gap-x-3 gap-y-0.5">
          <Sub label="판정 대기" value={kpi.pending.judge} tone="amber" />
          <Sub label="재검 대기" value={kpi.pending.recheck} tone="blue" />
          <Sub label="격리 대기" value={kpi.pending.isolate} tone="violet" />
        </span>
      </KpiCard>

      <KpiCard
        icon="alert-triangle" tone="red" title="긴급 품질 이상" value={`${kpi.urgent}`} unit="건"
        onClick={() => open('urgent')}
      >
        <span style={{ color: 'var(--red)' }} className="font-medium">즉시 확인 필요</span>
      </KpiCard>

      <KpiCard
        icon="cpu" tone="blue" title="검사 설비 상태" value={`${kpi.stations.total}`} unit="대"
        onClick={() => open('stations')}
      >
        <span className="flex flex-wrap justify-center gap-x-3 gap-y-0.5">
          <Sub label="정상" value={kpi.stations.normal} tone="green" />
          <Sub label="확인 필요" value={kpi.stations.check} tone="amber" />
          <Sub label="중단" value={kpi.stations.stopped} tone="red" />
        </span>
      </KpiCard>
    </div>
  );
}
