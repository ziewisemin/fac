/**
 * ============================================================================
 * 파일: src/modules/maintenance/components/KpiCards.tsx
 * 목적: 예지 보전 핵심 현황 카드 6종
 * 설명: 긴급 알람 / 30일 이내 정비 대상 / RUL 관리 설비(일 단위·위험 구간 구분) /
 *       Health 저하 설비 / Vision 이상 감지 / 데이터 품질 상태.
 *       전부 클릭 시 관련 목록 모달을 연다. 숫자·보조 정보는 가운데 정렬.
 * 주요 export: KpiCards
 * ============================================================================
 */
import type { ReactNode } from 'react';
import { Card } from '@/shared/ui/Card';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { useMaintStore, type KpiFilter } from '../store';

function KpiCard({ icon, tone, title, titleHint, value, unit, children, onClick }: {
  icon: string; tone: string; title: string; titleHint?: string; value: string; unit?: string; children: ReactNode; onClick?: () => void;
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
        <span className="tnum text-[1.6rem] font-semibold leading-none tracking-tight">{value}</span>
        {unit ? <span className="text-[0.85rem] font-medium text-[var(--fg-muted)]">{unit}</span> : null}
      </div>
      <div className="mt-2 text-center text-[0.72rem] text-[var(--fg-muted)]">{children}</div>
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

export function KpiCards() {
  const kpi = useMaintStore((s) => s.data.kpi);
  const setKpi = useMaintStore((s) => s.setKpiFilter);
  const open = (k: KpiFilter) => setKpi(k);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      <KpiCard icon="siren" tone="red" title="긴급 알람" titleHint="CRITICAL: 즉시 확인이 필요한 알람" value={`${kpi.criticalAlarms.total}`} unit="건" onClick={() => open('critical')}>
        <span className="flex flex-wrap justify-center gap-x-2.5 gap-y-0.5">
          <Sub label="퓨전" value={kpi.criticalAlarms.fusion} tone="violet" />
          <Sub label="단일 고신뢰" value={kpi.criticalAlarms.single} tone="red" />
        </span>
      </KpiCard>

      <KpiCard icon="alert-triangle" tone="amber" title="30일 이내 정비 대상" value={`${kpi.maint30.total}`} unit="대" onClick={() => open('maint30')}>
        <span className="flex flex-wrap justify-center gap-x-2.5 gap-y-0.5">
          <Sub label="7일 이내" value={kpi.maint30.d7} tone="red" />
          <Sub label="8~30일" value={kpi.maint30.d30} tone="amber" />
        </span>
      </KpiCard>

      <KpiCard icon="gauge" tone="blue" title="RUL 관리 설비" titleHint="RUL: 예상 잔여 수명 — 일 단위 산출은 데이터가 충분한 설비군에만 제공" value={`${kpi.rulManaged.total}`} unit="대" onClick={() => open('rulManaged')}>
        <span className="flex flex-wrap justify-center gap-x-2.5 gap-y-0.5">
          <Sub label="일 단위" value={kpi.rulManaged.daily} tone="blue" />
          <Sub label="위험 구간" value={kpi.rulManaged.banded} tone="amber" />
        </span>
      </KpiCard>

      <KpiCard icon="trending-down" tone="violet" title="Health 저하 설비" titleHint="Health: 설비 현재 상태 0~100 (낮을수록 위험)" value={`${kpi.healthLow.total}`} unit="대" onClick={() => open('healthLow')}>
        <span className="flex flex-wrap justify-center gap-x-2.5 gap-y-0.5">
          <Sub label="40 미만" value={kpi.healthLow.under40} tone="red" />
          <Sub label="40~59" value={kpi.healthLow.band4059} tone="amber" />
        </span>
      </KpiCard>

      <KpiCard icon="camera" tone="green" title="Vision 이상 감지" value={`${kpi.visionDetect.total}`} unit="건" onClick={() => open('visionDetect')}>
        <span className="flex flex-wrap justify-center gap-x-2.5 gap-y-0.5">
          <Sub label="누출·미스트" value={kpi.visionDetect.leak} tone="red" />
          <Sub label="부식·변색" value={kpi.visionDetect.corrosion} tone="amber" />
        </span>
      </KpiCard>

      <KpiCard icon="database" tone="blue" title="데이터 품질 상태" value={kpi.dataTags.total.toLocaleString()} unit="TAG" onClick={() => open('dataTags')}>
        <span className="flex flex-wrap justify-center gap-x-2.5 gap-y-0.5">
          <Sub label="정상" value={kpi.dataTags.normal.toLocaleString()} tone="green" />
          <Sub label="지연" value={kpi.dataTags.delay} tone="amber" />
          <Sub label="중단" value={kpi.dataTags.stopped} tone="red" />
        </span>
      </KpiCard>
    </div>
  );
}
