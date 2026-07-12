/**
 * ============================================================================
 * 파일: src/modules/resource/components/bits.tsx
 * 목적: 자원 순환 모듈 공용 소형 UI 조각
 * 설명: 여러 표·모달에서 반복 사용하는 표시 요소(공정 단계 배지·이벤트 유형 배지·
 *       AI 신뢰도 막대·감지 물질 칩)를 한 곳에 모아 일관성을 유지한다. 색만이
 *       아니라 아이콘+텍스트를 병행하고, 수치는 항상 단위와 함께 보여준다.
 * 주요 export: StageBadge, EventKindBadge, ConfBar, DetChip
 * ============================================================================
 */
import { Icon } from '@/shared/ui/Icon';
import { STAGE, EVENT_KIND, DET_KIND, type Stage, type EventKind, type DetKind } from '../mock';

/** 공정 단계 배지 (아이콘 + 라벨) */
export function StageBadge({ stage, size = 13 }: { stage: Stage; size?: number }) {
  const s = STAGE[stage];
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap font-medium">
      <Icon name={s.icon} size={size} className="text-[var(--fg-muted)]" />
      {s.label}
    </span>
  );
}

/** 이벤트 유형 배지 */
export function EventKindBadge({ kind, size = 13 }: { kind: EventKind; size?: number }) {
  const k = EVENT_KIND[kind];
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap font-medium">
      <Icon name={k.icon} size={size} className="text-[var(--fg-muted)]" />
      {k.label}
    </span>
  );
}

/** 감지 물질 칩 (색 구분) */
export function DetChip({ kind }: { kind: DetKind }) {
  const d = DET_KIND[kind];
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[0.72rem] font-semibold" style={{ background: `var(--${d.tone}-soft)`, color: `var(--${d.tone})` }}>
      {d.label}
    </span>
  );
}

/** AI 신뢰도 막대 (%) */
export function ConfBar({ value }: { value: number }) {
  const tone = value >= 90 ? 'green' : value >= 80 ? 'amber' : 'red';
  return (
    <span className="inline-flex min-w-[76px] flex-col items-center gap-0.5">
      <span className="tnum text-[0.82rem] font-semibold" style={{ color: `var(--${tone})` }}>{value}%</span>
      <span className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-2)]">
        <span className="block h-full rounded-full" style={{ width: `${Math.min(100, value)}%`, background: `var(--${tone})` }} />
      </span>
    </span>
  );
}
