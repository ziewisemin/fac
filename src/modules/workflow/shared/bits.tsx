/**
 * ============================================================================
 * 파일: src/modules/workflow/shared/bits.tsx
 * 목적: 조치·자동화 3개 모듈(작업 지시 관리·업무 진행 설정·단계별 보고 정책) 공용 UI 조각
 * 설명: 상태/우선순위/보고단계 배지는 색상만이 아니라 아이콘+텍스트를 함께 써서
 *       구분한다(색맹 접근성). 연결 상태 pill, 섹션 헤더, 카드 헤더 타이틀,
 *       빈/오류 상태 블록 등 3개 모듈이 공통으로 쓰는 조각을 모아둔다.
 * 주요 export: WfBadge, ConnPill, SubHead, HeadTitle, EmptyState, ErrorState, LINK_TONE
 * ============================================================================
 */
import type { ReactNode } from 'react';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';

export type Tone = 'red' | 'amber' | 'green' | 'blue' | 'violet' | 'neutral';

/** 상태/우선순위/단계 등 공용 배지 — 아이콘 + 라벨 + 톤(색상만으로 표현하지 않음). */
export function WfBadge({ tone, icon, children, className }: { tone: Tone; icon?: string; children: ReactNode; className?: string }) {
  const color = tone === 'neutral' ? 'var(--fg-muted)' : `var(--${tone})`;
  const soft = tone === 'neutral' ? 'var(--surface-2)' : `var(--${tone}-soft)`;
  return (
    <span className={cn('inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-0.5 text-[0.74rem] font-semibold', className)} style={{ background: soft, color }}>
      {icon ? <Icon name={icon} size={12} strokeWidth={2.2} /> : <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />}
      {children}
    </span>
  );
}

/** 연결 상태 문자열 → 톤 (백엔드/외부 시스템 링크 상태) */
export const LINK_TONE: Record<string, Tone> = {
  정상: 'green', 연결: 'green', 활성: 'green',
  지연: 'amber', 대기: 'amber', 점검: 'amber',
  오류: 'red', 실패: 'red', 끊김: 'red',
  미연결: 'neutral', 미설정: 'neutral', 없음: 'neutral',
};

/** 상단 연결 상태 pill (툴바용) */
export function ConnPill({ label, state, icon }: { label: string; state: string; icon: string }) {
  const tone = LINK_TONE[state] ?? 'neutral';
  const color = tone === 'neutral' ? 'var(--fg-muted)' : `var(--${tone})`;
  const soft = tone === 'neutral' ? 'var(--surface-2)' : `var(--${tone}-soft)`;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[0.72rem] font-semibold" style={{ background: soft, color }}>
      <Icon name={icon} size={12} />{label} {state}
    </span>
  );
}

/** 카드 헤더 타이틀 (아이콘 + 제목) */
export function HeadTitle({ icon, children }: { icon: string; children: ReactNode }) {
  return <span className="flex items-center gap-2 text-[0.95rem] font-semibold"><Icon name={icon} size={16} className="text-[var(--fg-muted)]" />{children}</span>;
}

/** 섹션 소제목 */
export function SubHead({ icon, children, right }: { icon?: string; children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-2 flex items-center justify-between">
      <span className="flex items-center gap-1.5 text-[0.78rem] font-semibold text-[var(--fg-muted)]">{icon ? <Icon name={icon} size={13} /> : null}{children}</span>
      {right}
    </div>
  );
}

/** 빈 상태 */
export function EmptyState({ icon = 'inbox', title, hint }: { icon?: string; title: string; hint?: string }) {
  return (
    <div className="grid place-items-center gap-2 px-4 py-12 text-center">
      <Icon name={icon} size={26} className="text-[var(--fg-subtle)]" />
      <div className="text-[0.9rem] font-medium text-[var(--fg-muted)]">{title}</div>
      {hint ? <p className="max-w-[42ch] text-[0.78rem] text-[var(--fg-subtle)] break-keep">{hint}</p> : null}
    </div>
  );
}

/** 오류 상태 (전체 로드 실패) */
export function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="grid min-h-[280px] place-items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center">
      <Icon name="wifi-off" size={28} className="text-[var(--red)]" />
      <div className="text-[1.02rem] font-semibold">백엔드 연결에 실패했습니다.</div>
      <p className="text-[0.85rem] text-[var(--fg-muted)] break-keep">데이터를 불러올 수 없습니다. 잠시 후 다시 시도해 주세요.</p>
      <button onClick={onRetry} className="mt-1 rounded-lg px-3.5 py-2 text-[0.84rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>다시 시도</button>
    </div>
  );
}
