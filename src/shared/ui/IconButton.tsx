/**
 * ============================================================================
 * 파일: src/shared/ui/IconButton.tsx
 * 목적: 고스트 스타일 아이콘 버튼 (Minimal Pro)
 * 설명: 테두리 없는 기본 상태에서 호버 시 은은한 배경이 드러나는 아이콘 버튼.
 *       헤더의 테마/언어/알림 등 아이콘 액션에 공통 사용한다.
 * 주요 export: IconButton
 * ============================================================================
 */
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/shared/utils/cn';

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** 접근성 라벨(툴팁 겸용) */
  label: string;
  /** 활성 상태 강조 */
  active?: boolean;
  children: ReactNode;
}

export function IconButton({ label, active, className, children, ...props }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        'inline-grid h-9 w-9 place-items-center rounded-lg text-[var(--fg-muted)] transition-colors',
        'hover:bg-[var(--surface-2)] hover:text-[var(--fg)]',
        active && 'bg-[var(--surface-2)] text-[var(--fg)]',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
