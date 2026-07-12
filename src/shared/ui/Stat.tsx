/**
 * ============================================================================
 * 파일: src/shared/ui/Stat.tsx
 * 목적: 페이지 상단 요약 지표 타일 (대시보드 KPI보다 간결한 버전)
 * 설명: 라벨 + 값(+단위) + 선택적 증감/캡션을 보여준다. 여러 페이지의 상단
 *       KPI 행에서 공통 사용한다.
 * 주요 export: Stat
 * ============================================================================
 */
import { Icon } from '@/shared/ui/Icon';
import { Card } from '@/shared/ui/Card';

type Tone = 'red' | 'amber' | 'green' | 'violet' | 'blue' | 'accent';

export function Stat({
  label,
  value,
  unit,
  caption,
  icon,
  tone = 'accent',
}: {
  label: string;
  value: string | number;
  unit?: string;
  caption?: string;
  icon?: string;
  tone?: Tone;
}) {
  const color = tone === 'accent' ? 'var(--accent)' : `var(--${tone})`;
  const soft = tone === 'accent' ? 'var(--accent-soft)' : `var(--${tone}-soft)`;

  return (
    <Card className="p-4">
      <div className="flex items-center gap-2.5">
        {icon ? (
          <span
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg"
            style={{ background: soft, color }}
          >
            <Icon name={icon} size={16} strokeWidth={2} />
          </span>
        ) : null}
        <span className="truncate text-[0.8rem] font-medium text-[var(--fg-muted)]">{label}</span>
      </div>
      <div className="mt-3 flex items-baseline gap-1">
        <span className="tnum text-[1.7rem] font-semibold leading-none tracking-tight">{value}</span>
        {unit ? (
          <span className="text-[0.85rem] font-medium text-[var(--fg-muted)]">{unit}</span>
        ) : null}
      </div>
      {caption ? (
        <div className="mt-1.5 text-[0.74rem] text-[var(--fg-subtle)]">{caption}</div>
      ) : null}
    </Card>
  );
}
