/**
 * ============================================================================
 * 파일: src/modules/safety/components/KpiCards.tsx
 * 목적: 안전 관리 핵심 현황 카드 5종
 * 설명: 긴급 안전 이벤트 / PPE 위반 / 위험구역 무단 진입 / 미처리 안전 이벤트 /
 *       무사고 일수. 전부 클릭 시 관련 목록·요약 모달을 연다.
 *       숫자·보조 정보는 가운데 정렬. PPE에는 용어 툴팁을 제공한다.
 * 주요 export: KpiCards
 * ============================================================================
 */
import type { ReactNode } from 'react';
import { Card } from '@/shared/ui/Card';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { useSafetyStore, type KpiFilter } from '../store';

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
        <span className="tnum text-[1.7rem] font-semibold leading-none tracking-tight">{value}</span>
        {unit ? <span className="text-[0.85rem] font-medium text-[var(--fg-muted)]">{unit}</span> : null}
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

export function KpiCards() {
  const kpi = useSafetyStore((s) => s.data.kpi);
  const setKpi = useSafetyStore((s) => s.setKpiFilter);
  const open = (k: KpiFilter) => setKpi(k);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
      <KpiCard icon="siren" tone="red" title="긴급 안전 이벤트" value={`${kpi.urgent.total}`} unit="건" onClick={() => open('urgent')}>
        <span className="flex flex-wrap justify-center gap-x-3 gap-y-0.5">
          <Sub label="화재·열원" value={kpi.urgent.fire} tone="red" />
          <Sub label="구역 진입" value={kpi.urgent.intrusion} tone="red" />
        </span>
      </KpiCard>

      <KpiCard icon="hard-hat" tone="amber" title="PPE 위반" titleHint="PPE: 안전모·안전조끼·보안경 등 개인 보호구" value={`${kpi.ppe.total}`} unit="건" onClick={() => open('ppe')}>
        <span className="flex flex-wrap justify-center gap-x-3 gap-y-0.5">
          <Sub label="안전모" value={kpi.ppe.helmet} tone="amber" />
          <Sub label="안전조끼" value={kpi.ppe.vest} tone="amber" />
          <Sub label="기타" value={kpi.ppe.etc} tone="neutral" />
        </span>
      </KpiCard>

      <KpiCard icon="shield-alert" tone="violet" title="위험구역 무단 진입" value={`${kpi.intrusion.total}`} unit="건" onClick={() => open('intrusion')}>
        <span className="flex flex-wrap justify-center gap-x-3 gap-y-0.5">
          <Sub label="미확인" value={kpi.intrusion.unconfirmed} tone="red" />
          <Sub label="조치 중" value={kpi.intrusion.acting} tone="amber" />
          <Sub label="완료" value={kpi.intrusion.done} tone="green" />
        </span>
      </KpiCard>

      <KpiCard icon="list-checks" tone="blue" title="미처리 안전 이벤트" value={`${kpi.open.total}`} unit="건" onClick={() => open('open')}>
        <span className="flex flex-wrap justify-center gap-x-3 gap-y-0.5">
          <Sub label="긴급" value={kpi.open.urgent} tone="red" />
          <Sub label="주의" value={kpi.open.warn} tone="amber" />
          <Sub label="관찰" value={kpi.open.watch} tone="blue" />
        </span>
      </KpiCard>

      <KpiCard icon="check-circle" tone="green" title="무사고 일수" value={`${kpi.accidentFree.days}`} unit="일" onClick={() => open('accidentFree')}>
        <span className="flex flex-wrap justify-center gap-x-3 gap-y-0.5">
          <Sub label="목표" value={`${kpi.accidentFree.goal}일`} tone="green" />
          <Sub label="최장" value={`${kpi.accidentFree.best}일`} tone="neutral" />
        </span>
      </KpiCard>
    </div>
  );
}
