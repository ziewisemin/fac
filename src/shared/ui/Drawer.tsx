/**
 * ============================================================================
 * 파일: src/shared/ui/Drawer.tsx
 * 목적: 우측 슬라이드 상세 드로어 (공용)
 * 설명: 오버레이 + 우측 패널. 헤더/본문/푸터 슬롯을 제공한다. 불량 상세,
 *       스테이션 상세 등 "목록 → 상세 확인" 흐름에 사용한다.
 * 주요 export: Drawer
 * ============================================================================
 */
import { useEffect, type ReactNode } from 'react';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  subtitle?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  /** 패널 폭 (Tailwind 클래스) */
  widthClass?: string;
}

export function Drawer({ open, onClose, title, subtitle, footer, children, widthClass = 'w-[460px]' }: DrawerProps) {
  // ESC로 닫기
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      {/* 오버레이 */}
      <div className="absolute inset-0 bg-black/40" onClick={onClose} aria-hidden />
      {/* 패널 */}
      <aside
        className={cn(
          'relative flex h-full max-w-[92vw] flex-col border-l border-[var(--border)] bg-[var(--bg)] shadow-[var(--shadow-md)]',
          widthClass,
        )}
        role="dialog"
        aria-modal="true"
      >
        <header className="flex items-start justify-between gap-3 border-b border-[var(--border)] px-5 py-4">
          <div className="min-w-0">
            <div className="text-[1.05rem] font-semibold tracking-tight">{title}</div>
            {subtitle ? <div className="mt-0.5 text-[0.8rem] text-[var(--fg-muted)]">{subtitle}</div> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-[var(--fg-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--fg)]"
            aria-label="닫기"
          >
            <Icon name="x" size={18} />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>

        {footer ? (
          <footer className="border-t border-[var(--border)] bg-[var(--surface)] px-5 py-3">{footer}</footer>
        ) : null}
      </aside>
    </div>
  );
}
