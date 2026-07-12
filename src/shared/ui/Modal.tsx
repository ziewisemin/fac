/**
 * ============================================================================
 * 파일: src/shared/ui/Modal.tsx
 * 목적: 중앙 다이얼로그 모달 (공용)
 * 설명: 오버레이 + 중앙 카드. 판정/재검/격리/담당자 배정/작업 지시/오탐 등
 *       폼 액션에 사용한다.
 * 주요 export: Modal
 * ============================================================================
 */
import { useEffect, type ReactNode } from 'react';
import { Icon } from '@/shared/ui/Icon';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  widthClass?: string;
  /** 본문 최대 높이 (기본 64vh). 영상 모니터처럼 큰 모달에서 늘린다. */
  bodyMaxHeight?: string;
}

export function Modal({ open, onClose, title, footer, children, widthClass = 'w-[520px]', bodyMaxHeight = '64vh' }: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4">
      <div className="absolute inset-0 bg-black/45" onClick={onClose} aria-hidden />
      <div
        className={`relative flex max-h-[90vh] flex-col ${widthClass} max-w-[94vw] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--bg)] shadow-[var(--shadow-md)]`}
        role="dialog"
        aria-modal="true"
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--border)] px-5 py-3.5">
          <div className="text-[1rem] font-semibold tracking-tight">{title}</div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-8 w-8 place-items-center rounded-lg text-[var(--fg-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--fg)]"
            aria-label="닫기"
          >
            <Icon name="x" size={18} />
          </button>
        </header>
        {/* min-h-0 + flex로 헤더·푸터를 뺀 공간 안에서 본문이 줄어들며 스크롤된다(잘림 방지). */}
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4" style={{ maxHeight: bodyMaxHeight }}>{children}</div>
        {footer ? (
          <footer className="flex shrink-0 justify-end gap-2 border-t border-[var(--border)] bg-[var(--surface)] px-5 py-3">
            {footer}
          </footer>
        ) : null}
      </div>
    </div>
  );
}
