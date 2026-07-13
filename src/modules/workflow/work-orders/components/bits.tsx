/**
 * ============================================================================
 * 파일: src/modules/workflow/work-orders/components/bits.tsx
 * 목적: 작업 지시 표시용 배지·셀 조각
 * 설명: 상태·우선순위·도메인·생성 경로·SLA·보고 단계 배지와 기한 셀(절대+상대)을
 *       테이블/칸반/드로어에서 공통으로 쓴다. 색상만이 아니라 아이콘+텍스트로 구분.
 * 주요 export: StatusBadge, PriorityBadge, DomainBadge, OriginBadge, SlaBadge, DueCell, ReportStageBadge
 * ============================================================================
 */
import { WfBadge } from '../../shared/bits';
import { fmtDue, dueUrgency } from '../../shared/util';
import { Icon } from '@/shared/ui/Icon';
import { WO_STATUS, WO_PRIORITY, WO_DOMAIN, WO_ORIGIN, SLA_TONE, type WoStatus, type WoPriority, type WoDomain, type WoOrigin, type SlaState } from '../mock';

export function StatusBadge({ s }: { s: WoStatus }) {
  const m = WO_STATUS[s];
  return <WfBadge tone={m.tone} icon={m.icon}>{s}</WfBadge>;
}

export function PriorityBadge({ p }: { p: WoPriority }) {
  const m = WO_PRIORITY[p];
  return <WfBadge tone={m.tone} icon={m.icon}>{m.label}</WfBadge>;
}

export function DomainBadge({ d }: { d: WoDomain }) {
  const m = WO_DOMAIN[d];
  return <WfBadge tone={m.tone} icon={m.icon}>{d}</WfBadge>;
}

export function OriginBadge({ o }: { o: WoOrigin }) {
  const m = WO_ORIGIN[o];
  return <WfBadge tone={m.tone} icon={m.icon}>{o}</WfBadge>;
}

export function SlaBadge({ s }: { s: SlaState }) {
  if (s === '해당 없음') return <span className="text-[0.76rem] text-[var(--fg-subtle)]">—</span>;
  return <WfBadge tone={SLA_TONE[s]} icon={s === '초과' ? 'alert-triangle' : s === '임박' ? 'timer' : 'check'}>{`SLA ${s}`}</WfBadge>;
}

export function DueCell({ dueAbs, remainMin, done }: { dueAbs: string; remainMin: number | null; done?: boolean }) {
  const tone = dueUrgency(remainMin, done);
  const color = tone === 'neutral' ? 'var(--fg-muted)' : `var(--${tone})`;
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap text-[0.78rem] font-medium" style={{ color }}>
      {tone === 'red' ? <Icon name="alert-triangle" size={12} /> : tone === 'amber' ? <Icon name="timer" size={12} /> : null}
      {fmtDue(dueAbs, remainMin, done)}
    </span>
  );
}

export function ReportStageBadge({ stage }: { stage: number }) {
  if (!stage) return <span className="text-[0.76rem] text-[var(--fg-subtle)]">—</span>;
  return <WfBadge tone="red" icon="siren">{`${stage}단계 보고`}</WfBadge>;
}
