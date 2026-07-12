/**
 * ============================================================================
 * 파일: src/shared/ui/Toggle.tsx
 * 목적: 스위치 토글 (on/off)
 * 설명: flex 레이아웃으로 knob을 배치해(절대위치 미사용) 트랙 안에서 정확히
 *       이동하도록 한다. 켜짐은 액센트 색으로 표시한다.
 * 주요 export: Toggle
 * ============================================================================
 */
import { cn } from '@/shared/utils/cn';

export function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange?: (next: boolean) => void;
  label?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange?.(!checked)}
      className={cn(
        'inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full px-0.5 transition-colors duration-200',
        checked ? 'bg-[var(--accent)]' : 'bg-[var(--surface-3)]',
      )}
    >
      {/* knob: flex 자식으로 배치하고 translate로 이동 */}
      <span
        className={cn(
          'block h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200',
          checked ? 'translate-x-5' : 'translate-x-0',
        )}
      />
    </button>
  );
}
