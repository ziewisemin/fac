/**
 * ============================================================================
 * 파일: src/modules/ai-models/model-versions/components/bits.tsx
 * 목적: 모델 버전 관리 모듈 공용 소형 UI 조각
 * 설명: 여러 표·드로어·모달에서 반복 사용하는 표시 요소(모델 유형 배지·도메인 칩·
 *       대표 성능 표기·지표 diff 값)를 한 곳에 모아 일관성을 유지한다. 대표 성능은
 *       항상 지표 이름과 함께 표기하고, 색만이 아니라 아이콘+텍스트를 병행한다.
 * 주요 export: TypeBadge, DomainChip, MetricValue, diffText
 * ============================================================================
 */
import { Icon } from '@/shared/ui/Icon';
import { MODEL_TYPE, DOMAIN, fmtMetric, type ModelType, type Domain } from '../mock';

/** 모델 유형 배지 (아이콘 + 라벨) */
export function TypeBadge({ type, size = 13 }: { type: ModelType; size?: number }) {
  const t = MODEL_TYPE[type];
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap font-medium">
      <Icon name={t.icon} size={size} className="text-[var(--fg-muted)]" />
      {t.label}
    </span>
  );
}

/** 도메인 칩 (색 구분) */
export function DomainChip({ domain }: { domain: Domain }) {
  const d = DOMAIN[domain];
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[0.72rem] font-semibold" style={{ background: `var(--${d.tone}-soft)`, color: `var(--${d.tone})` }}>
      {d.label}
    </span>
  );
}

/** 대표 성능 표기 (지표명 + 값) — 예: "mAP 0.912" */
export function MetricValue({ name, value }: { name: string; value: string }) {
  return (
    <span className="tnum whitespace-nowrap">
      <span className="text-[var(--fg-subtle)]">{name} </span>
      <span className="font-semibold">{value}</span>
    </span>
  );
}

/** 증감 값 텍스트 (+/- 색상). up=높을수록 좋음이면 양수=녹색, 음수=적색 */
export function diffText(delta: number, suffix: string, digits: number, up: boolean) {
  if (Math.abs(delta) < Math.pow(10, -digits) / 2) {
    return <span className="tnum text-[var(--fg-subtle)]">±0{suffix}</span>;
  }
  const good = up ? delta > 0 : delta < 0;
  const tone = good ? 'green' : 'red';
  const sign = delta > 0 ? '+' : '';
  return <span className="tnum font-semibold" style={{ color: `var(--${tone})` }}>{sign}{fmtMetric(delta, { suffix, digits })}</span>;
}
