/**
 * ============================================================================
 * 파일: src/modules/workflow/shared/Select.tsx
 * 목적: 조치·자동화 공용 커스텀 드롭다운 (선택값·옵션 모두 완전 가운데 정렬)
 * 설명: 네이티브 <select>는 옵션 목록의 좌측 여백을 브라우저가 강제해 가운데 정렬이
 *       일관되지 않는다. 버튼 + 팝오버 목록으로 직접 렌더해 선택값과 옵션을 균형 있게
 *       중앙 정렬한다. 외부 클릭·ESC로 닫히고, 긴 목록은 스크롤한다.
 * 주요 export: WfSelect
 * ============================================================================
 */
import { useEffect, useRef, useState } from 'react';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';

export function WfSelect({ value, options, onChange, minWidth = '6.5rem' }: {
  value: string; options: string[]; onChange: (v: string) => void; minWidth?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('mousedown', onDown); window.removeEventListener('keydown', onKey); };
  }, [open]);

  return (
    <div ref={ref} className="relative" style={{ minWidth }}>
      <button type="button" onClick={() => setOpen((o) => !o)}
        className="flex h-8 w-full items-center justify-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] pl-3 pr-2 text-[0.78rem] font-medium outline-none hover:bg-[var(--surface-2)] focus-visible:border-[var(--border-strong)]">
        <span className="flex-1 text-center">{value}</span>
        <Icon name="chevron-down" size={13} className={cn('shrink-0 text-[var(--fg-subtle)] transition-transform', open && 'rotate-180')} />
      </button>
      {open ? (
        <div className="absolute left-0 right-0 top-[calc(100%+4px)] z-30 max-h-64 overflow-y-auto rounded-lg border border-[var(--border)] bg-[var(--surface)] p-1 shadow-[var(--shadow-md)]">
          {options.map((o) => (
            <button key={o} type="button" onClick={() => { onChange(o); setOpen(false); }}
              className={cn('block w-full rounded-md px-3 py-1.5 text-center text-[0.8rem] transition-colors',
                o === value ? 'bg-[var(--accent-soft)] font-semibold text-[var(--accent)]' : 'text-[var(--fg-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--fg)]')}>
              {o}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
