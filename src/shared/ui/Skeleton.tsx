/**
 * ============================================================================
 * 파일: src/shared/ui/Skeleton.tsx
 * 목적: 로딩 스켈레톤 (공용)
 * 설명: 데이터 로딩 중 콘텐츠 자리를 회색 블록으로 표시한다. 과한 애니메이션
 *       대신 은은한 pulse만 사용한다.
 * 주요 export: Skeleton
 * ============================================================================
 */
import { cn } from '@/shared/utils/cn';

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-md bg-[var(--surface-2)]', className)} />;
}
