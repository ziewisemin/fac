/**
 * ============================================================================
 * 파일: src/shared/ui/Badge.tsx
 * 목적: 상태/위험도 표시 뱃지 (Minimal Pro)
 * 설명: 요란한 풀 컬러 대신, 작은 상태 점(dot) + 절제된 라벨을 기본으로 한다.
 *       tone은 상태색(빨강/앰버/초록/중성)을 의미한다.
 * 주요 export: Badge, type BadgeTone
 * ============================================================================
 */
import type { ReactNode } from 'react';
import { cn } from '@/shared/utils/cn';

export type BadgeTone = 'red' | 'amber' | 'green' | 'blue' | 'neutral';

/** tone → 점(dot) 배경색 */
const DOT_COLOR: Record<BadgeTone, string> = {
  red: 'var(--red)',
  amber: 'var(--amber)',
  green: 'var(--green)',
  blue: 'var(--blue)',
  neutral: 'var(--fg-subtle)',
};

/**
 * 상태 뱃지.
 * @param dot  true면 색 점 + 라벨(기본), false면 라벨만
 */
export function Badge({
  tone = 'neutral',
  dot = true,
  children,
}: {
  tone?: BadgeTone;
  dot?: boolean;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface-2)]',
        'px-2 py-0.5 text-[0.72rem] font-medium text-[var(--fg-muted)]',
      )}
    >
      {dot ? (
        <span
          className="h-1.5 w-1.5 rounded-full"
          style={{ background: DOT_COLOR[tone] }}
        />
      ) : null}
      {children}
    </span>
  );
}
