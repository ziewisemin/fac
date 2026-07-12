/**
 * ============================================================================
 * 파일: src/shared/ui/DateField.tsx
 * 목적: 날짜/일시 선택 입력 (공용)
 * 설명: 일정·예정일 등 날짜 입력란에서 직접 타이핑 대신 달력을 띄워 선택한다.
 *       필드를 클릭하면 네이티브 달력(showPicker)이 열리며, 다크/라이트 테마에
 *       맞춰 color-scheme를 적용한다. type="datetime-local"로 일시도 지원한다.
 * 주요 export: DateField
 * ============================================================================
 */
import { cn } from '@/shared/utils/cn';

interface DateFieldProps {
  value: string;
  onChange: (v: string) => void;
  type?: 'date' | 'datetime-local';
  min?: string;
  className?: string;
}

export function DateField({ value, onChange, type = 'date', min, className }: DateFieldProps) {
  return (
    <input
      type={type}
      value={value}
      min={min}
      onChange={(e) => onChange(e.target.value)}
      // 필드 아무 곳이나 클릭하면 달력이 바로 열리도록 한다(지원 브라우저 한정).
      onClick={(e) => { (e.currentTarget as HTMLInputElement & { showPicker?: () => void }).showPicker?.(); }}
      onFocus={(e) => { (e.currentTarget as HTMLInputElement & { showPicker?: () => void }).showPicker?.(); }}
      className={cn(
        'h-10 w-full cursor-pointer rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[0.86rem]',
        'focus:border-[var(--accent)] focus:outline-none',
        '[color-scheme:light] dark:[color-scheme:dark]',
        className,
      )}
    />
  );
}
