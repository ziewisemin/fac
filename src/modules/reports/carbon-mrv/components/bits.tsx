/**
 * ============================================================================
 * 파일: src/modules/reports/carbon-mrv/components/bits.tsx
 * 목적: 탄소 MRV 공용 배지·소품 (감축활동·범위·산정/검토/검증 상태·완전성·잠정/확정)
 * 설명: 산정·검토·검증 상태는 분리된 축이므로 각각 아이콘+텍스트 배지로 표기한다
 *       (색상 단독 사용 금지). 감축량은 tCO₂e 단위로, 잠정값과 확정값을 명확히 구분한다.
 *       데이터 완전성은 퍼센트뿐 아니라 상태 라벨을 함께 보여준다.
 * 주요 export: ActivityBadge, ScopeBadge, CalcBadge, ReviewBadge, VerifyBadge,
 *              CompletenessMeter, ValueTag, Co2e
 * ============================================================================
 */
import { Icon } from '@/shared/ui/Icon';
import { REDUCTION, SCOPE, CALC_STATUS, MRV_REVIEW, VERIFY, COMPLETENESS, type MrvCalc } from '../mock';

function Chip({ label, tone, icon }: { label: string; tone: string; icon: string }) {
  const color = tone === 'neutral' ? 'var(--fg-muted)' : `var(--${tone})`;
  const bg = tone === 'neutral' ? 'var(--surface-2)' : `var(--${tone}-soft)`;
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[0.72rem] font-medium" style={{ background: bg, color }}>
      <Icon name={icon} size={11} />{label}
    </span>
  );
}

export function ActivityBadge({ activity }: { activity: MrvCalc['activity'] }) {
  const m = REDUCTION[activity];
  return <Chip label={m.label} tone={m.tone} icon={m.icon} />;
}
export function ScopeBadge({ scope }: { scope: MrvCalc['scope'] }) {
  const m = SCOPE[scope];
  return <Chip label={m.label} tone={m.tone} icon="tags" />;
}
export function CalcBadge({ status }: { status: MrvCalc['calc'] }) {
  const m = CALC_STATUS[status];
  return <Chip label={m.label} tone={m.tone} icon={m.icon} />;
}
export function ReviewBadge({ status }: { status: MrvCalc['review'] }) {
  const m = MRV_REVIEW[status];
  return <Chip label={m.label} tone={m.tone} icon={m.icon} />;
}
export function VerifyBadge({ status }: { status: MrvCalc['verify'] }) {
  const m = VERIFY[status];
  return <Chip label={m.label} tone={m.tone} icon={m.icon} />;
}

/** tCO₂e 값 (단위 강조) */
export function Co2e({ value, className }: { value: number; className?: string }) {
  return <span className={className}><span className="tnum font-semibold">{value.toLocaleString()}</span> <span className="text-[0.72rem] font-normal text-[var(--fg-muted)]">tCO₂e</span></span>;
}

/** 잠정값/확정값 마커 */
export function ValueTag({ provisional }: { provisional: boolean }) {
  return provisional ? (
    <span className="inline-flex items-center gap-1 rounded-md bg-[var(--blue-soft)] px-1.5 py-0.5 text-[0.68rem] font-semibold text-[var(--blue)]"><Icon name="eye" size={10} />잠정값</span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-md bg-[var(--green-soft)] px-1.5 py-0.5 text-[0.68rem] font-semibold text-[var(--green)]"><Icon name="shield-check" size={10} />확정값</span>
  );
}

/** 데이터 완전성 미터 (퍼센트 + 상태 라벨) */
export function CompletenessMeter({ pct, state, compact }: { pct: number; state: MrvCalc['completeness']; compact?: boolean }) {
  const m = COMPLETENESS[state];
  const tone = pct >= 90 ? 'green' : pct >= 75 ? 'amber' : 'red';
  return (
    <div className={compact ? 'flex items-center gap-1.5' : 'flex flex-col gap-1'}>
      <div className="flex items-center gap-1.5">
        <div className={compact ? 'h-1.5 w-14 overflow-hidden rounded-full bg-[var(--surface-2)]' : 'h-2 w-full overflow-hidden rounded-full bg-[var(--surface-2)]'}>
          <span className="block h-full rounded-full" style={{ width: `${pct}%`, background: `var(--${tone})` }} />
        </div>
        <span className="tnum text-[0.74rem] font-semibold" style={{ color: `var(--${tone})` }}>{pct}%</span>
      </div>
      {!compact ? <span className="text-[0.7rem] font-medium" style={{ color: `var(--${m.tone})` }}>{m.label}</span> : null}
    </div>
  );
}
