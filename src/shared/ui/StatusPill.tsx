/**
 * ============================================================================
 * 파일: src/shared/ui/StatusPill.tsx
 * 목적: 상태 표시 pill (톤 소프트 배경 + 라벨)
 * 설명: 테이블 셀 등에서 상태(정상/주의/정지, OK/NG 등)를 색으로 구분해
 *       보여준다. Badge보다 채도가 강한(가독 높은) 상태 표기용.
 * 주요 export: StatusPill
 * ============================================================================
 */
import type { ReactNode } from 'react';

type Tone = 'red' | 'amber' | 'green' | 'violet' | 'blue' | 'neutral';

export function StatusPill({ tone, children }: { tone: Tone; children: ReactNode }) {
  const color = tone === 'neutral' ? 'var(--fg-muted)' : `var(--${tone})`;
  const soft = tone === 'neutral' ? 'var(--surface-2)' : `var(--${tone}-soft)`;
  return (
    <span
      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-0.5 text-[0.74rem] font-semibold"
      style={{ background: soft, color }}
    >
      <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: color }} />
      {children}
    </span>
  );
}
