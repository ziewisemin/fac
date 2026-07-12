/**
 * ============================================================================
 * 파일: src/modules/ai-models/assistant/components/bits.tsx
 * 목적: AI 비서 설정 모듈 공용 소형 UI 조각
 * 설명: 여러 카드·표·모달에서 반복 사용하는 표시 요소(도구 분류 배지·승인 등급
 *       배지·요청 결과 배지·설정 토글 행·섹션 소제목)를 한 곳에 모아 일관성을
 *       유지한다. 색만이 아니라 아이콘+텍스트를 병행한다.
 * 주요 export: CategoryBadge, TierPill, ResultPill, ToggleRow, SubHead
 * ============================================================================
 */
import type { ReactNode } from 'react';
import { Icon } from '@/shared/ui/Icon';
import { StatusPill } from '@/shared/ui/StatusPill';
import { Toggle } from '@/shared/ui/Toggle';
import {
  TOOL_CATEGORY, ACTION_TIER, REQ_RESULT,
  type ToolCategory, type ActionTier, type ReqResult,
} from '../mock';

/** 도구 분류 배지 */
export function CategoryBadge({ category }: { category: ToolCategory }) {
  const c = TOOL_CATEGORY[category];
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[0.72rem] font-semibold" style={{ background: `var(--${c.tone}-soft)`, color: `var(--${c.tone})` }}>
      <Icon name={c.icon} size={12} />{c.label}
    </span>
  );
}

/** 승인 등급 배지 */
export function TierPill({ tier }: { tier: ActionTier }) {
  const t = ACTION_TIER[tier];
  return <StatusPill tone={t.tone as never}>{t.label}</StatusPill>;
}

/** 요청 결과 배지 */
export function ResultPill({ result }: { result: ReqResult }) {
  const r = REQ_RESULT[result];
  return <StatusPill tone={r.tone as never}>{r.label}</StatusPill>;
}

/** 설정 토글 행 (라벨 + 보조 설명 + 잠김 표시 + 스위치) */
export function ToggleRow({ label, on, note, locked, onChange }: {
  label: string; on: boolean; note?: string; locked?: boolean; onChange: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5">
      <div className="min-w-0">
        <div className="flex items-center gap-1.5 text-[0.84rem] font-medium break-keep">
          {label}
          {locked ? <Icon name="lock" size={12} className="text-[var(--fg-subtle)]" /> : null}
        </div>
        {note ? <div className="mt-0.5 text-[0.72rem] text-[var(--fg-subtle)] break-keep">{note}</div> : null}
      </div>
      {locked ? (
        <StatusPill tone={on ? 'green' : 'neutral'}>{on ? '켬' : '끔'}</StatusPill>
      ) : (
        <Toggle checked={on} label={label} onChange={onChange} />
      )}
    </div>
  );
}

/** 섹션 소제목 */
export function SubHead({ icon, children, right }: { icon?: string; children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-2 flex items-center justify-between gap-2">
      <span className="flex items-center gap-1.5 text-[0.8rem] font-semibold text-[var(--fg-muted)]">
        {icon ? <Icon name={icon} size={14} className="text-[var(--fg-subtle)]" /> : null}
        {children}
      </span>
      {right}
    </div>
  );
}

/** 카드 헤더용 아이콘+제목 span */
export function HeadTitle({ icon, children }: { icon: string; children: ReactNode }) {
  return (
    <span className="flex items-center gap-2">
      <Icon name={icon} size={16} className="text-[var(--fg-muted)]" />
      {children}
    </span>
  );
}
