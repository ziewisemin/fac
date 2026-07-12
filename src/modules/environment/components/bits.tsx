/**
 * ============================================================================
 * 파일: src/modules/environment/components/bits.tsx
 * 목적: 환경 모듈 공용 소형 UI 조각 (측정 항목 배지·기준 대비 비율 막대·추세 화살표)
 * 설명: 여러 표·모달에서 반복 사용하는 표시 요소를 한 곳에 모아 일관성을 유지한다.
 *       색만이 아니라 아이콘+텍스트를 병행하고, 수치는 항상 단위와 함께 보여준다.
 * 주요 export: MetricBadge, RatioBar, TrendArrow, itemRatio, itemBandTone
 * ============================================================================
 */
import { Icon } from '@/shared/ui/Icon';
import { METRIC, BAND, type Band, type MetricKey } from '../mock';

/** 기준 대비 비율(%) → 밴드 */
export function bandFromRatio(r: number): Band {
  if (r >= 100) return 'exceed';
  if (r >= 90) return 'caution';
  if (r >= 70) return 'near';
  return 'normal';
}

/** 측정 항목 배지 (아이콘 + 라벨, 용어 툴팁) */
export function MetricBadge({ item, size = 14 }: { item: MetricKey; size?: number }) {
  const m = METRIC[item];
  return (
    <span className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap font-medium" title={m.hint}>
      <Icon name={m.icon} size={size} style={{ color: `var(--${m.tone})` }} />
      {m.label}
    </span>
  );
}

/** 기준 대비 비율 막대 + % (정상/근접/주의/초과 색 구분) */
export function RatioBar({ ratio }: { ratio: number }) {
  const band = bandFromRatio(ratio);
  const tone = BAND[band].tone;
  return (
    <span className="inline-flex min-w-[92px] flex-col items-center gap-0.5">
      <span className="flex items-center gap-1">
        <span className="tnum text-[0.82rem] font-semibold" style={{ color: `var(--${tone})` }}>{ratio}%</span>
        <span className="text-[0.66rem] font-medium" style={{ color: `var(--${tone})` }}>{BAND[band].label}</span>
      </span>
      <span className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-2)]">
        <span className="block h-full rounded-full" style={{ width: `${Math.min(100, ratio)}%`, background: `var(--${tone})` }} />
      </span>
    </span>
  );
}

/** 추세 화살표 (상승/유지/하강) */
export function TrendArrow({ dir }: { dir: 'up' | 'flat' | 'down' }) {
  const cfg = dir === 'up' ? { icon: 'trending-up', tone: 'red', label: '상승' }
    : dir === 'down' ? { icon: 'trending-down', tone: 'green', label: '하강' }
    : { icon: 'minus', tone: 'neutral', label: '유지' };
  const color = cfg.tone === 'neutral' ? 'var(--fg-subtle)' : `var(--${cfg.tone})`;
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap text-[0.78rem]" style={{ color }} title={`추세 ${cfg.label}`}>
      <Icon name={cfg.icon} size={13} />{cfg.label}
    </span>
  );
}
