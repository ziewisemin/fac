/**
 * ============================================================================
 * 파일: src/modules/ai-models/label-review/components/bits.tsx
 * 목적: 오탐 검토 모듈 공용 소형 UI 조각
 * 설명: 여러 표·모달·워크스페이스에서 반복 사용하는 표시 요소(구분 배지·클래스 칩·
 *       AI 신뢰도 텍스트·썸네일 블록)를 한 곳에 모아 일관성을 유지한다.
 * 주요 export: KindChip, ClassChip, ConfText, Thumb
 * ============================================================================
 */
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { KIND, CLASS, type Kind, type DetClass, type Box } from '../mock';

/** 구분 배지 (아이콘 + 라벨) */
export function KindChip({ kind }: { kind: Kind }) {
  const k = KIND[kind];
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[0.72rem] font-semibold" style={{ background: `var(--${k.tone}-soft)`, color: `var(--${k.tone})` }}>
      <Icon name={k.icon} size={12} />{k.label}
    </span>
  );
}

/** 검출 클래스 칩 (색 구분) */
export function ClassChip({ cls, muted }: { cls: DetClass; muted?: boolean }) {
  const c = CLASS[cls];
  if (muted) {
    return <span className="inline-flex items-center gap-1 whitespace-nowrap text-[0.8rem] font-medium text-[var(--fg-muted)]"><span className="h-1.5 w-1.5 rounded-full" style={{ background: `var(--${c.tone})` }} />{c.label}</span>;
  }
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[0.72rem] font-semibold" style={{ background: `var(--${c.tone}-soft)`, color: `var(--${c.tone})` }}>
      {c.label}
    </span>
  );
}

/** AI 신뢰도 % (색상 텍스트) */
export function ConfText({ value }: { value: number }) {
  const tone = value >= 90 ? 'green' : value >= 70 ? 'amber' : 'red';
  return <span className="tnum whitespace-nowrap font-semibold" style={{ color: `var(--${tone})` }}>{value}%</span>;
}

/** 썸네일 그라데이션 블록 (선택적 미니 박스) */
export function Thumb({ tone, box, className, media }: { tone: string; box?: Box; className?: string; media?: 'image' | 'video' }) {
  return (
    <span className={cn('relative block overflow-hidden rounded-md border border-[var(--border)]', className)} style={{ background: `linear-gradient(135deg, var(--${tone}-soft), var(--surface-3))` }}>
      {box ? (
        <span className="absolute rounded-[2px]" style={{ left: `${box.x}%`, top: `${box.y}%`, width: `${box.w}%`, height: `${box.h}%`, boxShadow: `inset 0 0 0 1.5px var(--${CLASS[box.cls].tone})`, background: `color-mix(in oklab, var(--${CLASS[box.cls].tone}) 22%, transparent)` }} />
      ) : null}
      {media === 'video' ? <Icon name="play" size={11} className="absolute bottom-0.5 right-0.5 text-white/90" /> : null}
    </span>
  );
}
