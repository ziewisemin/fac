/**
 * ============================================================================
 * 파일: src/modules/command-center/event-inbox/components/bits.tsx
 * 목적: 이벤트 인박스 공용 배지·소품 (도메인·위험도·상태·AI 신뢰도·SLA·경과)
 * 설명: 목록/드로어/모달에서 공유하는 표시용 원자 컴포넌트. 위험도와 처리 상태는
 *       분리된 축이므로 각각 다른 배지로 표기한다. SLA/경과는 열린 이벤트에서만
 *       의미가 있으며, 임박(soon)·초과(over)를 색으로 강조한다.
 * 주요 export: DomainBadge, RiskPill, StatusPill(재noop), ConfBar, SlaBadge, moduleOf
 * ============================================================================
 */
import { StatusPill } from '@/shared/ui/StatusPill';
import { Icon } from '@/shared/ui/Icon';
import { DOMAIN, RISK, INBOX_STATUS, slaState, OPEN_STATUS, type InboxEvent } from '../mock';

/** 도메인 배지 (아이콘 + 라벨, 톤 소프트) */
export function DomainBadge({ domain, size = 'md' }: { domain: InboxEvent['domain']; size?: 'sm' | 'md' }) {
  const m = DOMAIN[domain];
  return (
    <span
      className="inline-flex items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-0.5 font-medium"
      style={{ background: `var(--${m.tone}-soft)`, color: `var(--${m.tone})`, fontSize: size === 'sm' ? '0.68rem' : '0.72rem' }}
    >
      <Icon name={m.icon} size={size === 'sm' ? 11 : 12} />{m.label}
    </span>
  );
}

/** 위험도 pill */
export function RiskPill({ risk }: { risk: InboxEvent['risk'] }) {
  const m = RISK[risk];
  return <StatusPill tone={m.tone as never}>{m.label}</StatusPill>;
}

/** 처리 상태 pill */
export function StatusBadge({ status }: { status: InboxEvent['status'] }) {
  const m = INBOX_STATUS[status];
  return <StatusPill tone={m.tone as never}>{m.label}</StatusPill>;
}

/** AI 신뢰도 % (색상 텍스트) */
export function confText(v: number) {
  const tone = v >= 90 ? 'green' : v >= 80 ? 'amber' : 'red';
  return <span className="tnum whitespace-nowrap font-semibold" style={{ color: `var(--${tone})` }}>{v}%</span>;
}

/** AI 신뢰도 막대 */
export function ConfBar({ value }: { value: number }) {
  const tone = value >= 90 ? 'green' : value >= 80 ? 'amber' : 'red';
  return (
    <div className="flex items-center gap-1.5">
      <div className="h-1.5 w-14 overflow-hidden rounded-full bg-[var(--surface-2)]">
        <span className="block h-full rounded-full" style={{ width: `${value}%`, background: `var(--${tone})` }} />
      </div>
      <span className="tnum text-[0.74rem] font-semibold" style={{ color: `var(--${tone})` }}>{value}%</span>
    </div>
  );
}

/** SLA/경과 배지 — 열린 이벤트만 색 강조, 종결 시 '—' */
export function SlaBadge({ e }: { e: InboxEvent }) {
  if (!OPEN_STATUS.includes(e.status)) return <span className="text-[var(--fg-subtle)]">—</span>;
  const s = slaState(e);
  const tone = s === 'over' ? 'red' : s === 'soon' ? 'amber' : 'fg';
  const label = s === 'over' ? '초과' : s === 'soon' ? '임박' : '';
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap">
      <span className="tnum font-medium" style={{ color: tone === 'fg' ? 'var(--fg)' : `var(--${tone})` }}>{e.elapsedMin}분</span>
      {label ? (
        <span className="rounded px-1 py-0.5 text-[0.64rem] font-semibold" style={{ background: `var(--${tone}-soft)`, color: `var(--${tone})` }}>{label}</span>
      ) : null}
    </span>
  );
}

/** 도메인 → 연결 모듈 id */
export function moduleOf(domain: InboxEvent['domain']): string {
  return DOMAIN[domain].module;
}
