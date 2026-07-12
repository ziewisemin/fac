/**
 * ============================================================================
 * 파일: src/shared/ui/Card.tsx
 * 목적: 공용 패널/카드 컨테이너 (Minimal Pro)
 * 설명: 좌측 컬러 보더 같은 장식을 제거하고, 얇은 보더 + 미세 라운드만 사용한다.
 *       그림자는 기본 없음(borderless-lift). 다크/라이트 모두 토큰으로 처리.
 * 주요 export: Card, CardHeader, CardBody
 * ============================================================================
 */
import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/shared/utils/cn';

/** 기본 카드 컨테이너 */
export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-sm)]',
        className,
      )}
      {...props}
    />
  );
}

/** 카드 상단 헤더 (제목 + 액션) — 얇은 구분선, 절제된 타이포 */
export function CardHeader({
  title,
  actions,
}: {
  title: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--border)] px-4">
      <h2 className="text-[0.9rem] font-semibold text-[var(--fg)]">{title}</h2>
      {actions ? <div className="flex items-center gap-1.5">{actions}</div> : null}
    </div>
  );
}

/** 카드 본문 */
export function CardBody({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('p-4', className)} {...props} />;
}
