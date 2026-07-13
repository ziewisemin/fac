/**
 * ============================================================================
 * 파일: src/modules/workflow/rules/components/Toolbar.tsx
 * 목적: 업무 진행 설정 상단 연결 상태 · 신선도
 * 설명: 자동화 엔진·알림 시스템·작업 지시 시스템 상태, 마지막 규칙 실행 시각, 활성
 *       규칙 수를 배지로 보여준다.
 * 주요 export: Toolbar
 * ============================================================================
 */
import { Icon } from '@/shared/ui/Icon';
import { ConnPill } from '../../shared/bits';
import { useRulesStore } from '../store';

export function Toolbar() {
  const status = useRulesStore((s) => s.data.status);
  const loading = useRulesStore((s) => s.loading);
  const refresh = useRulesStore((s) => s.refresh);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="tnum text-[0.78rem] text-[var(--fg-muted)]">마지막 규칙 실행 {status.lastRun}</span>
      <ConnPill icon="workflow" label="자동화 엔진" state={status.engine} />
      <ConnPill icon="bell" label="알림 시스템" state={status.notify} />
      <ConnPill icon="clipboard-list" label="작업 지시" state={status.woSystem} />
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--green-soft)] px-2 py-0.5 text-[0.72rem] font-semibold text-[var(--green)]"><Icon name="play-circle" size={12} />활성 규칙 {status.activeRules}</span>
      <button onClick={refresh} className="grid h-8 w-8 place-items-center rounded-lg border border-[var(--border)] text-[var(--fg-muted)] hover:bg-[var(--surface-2)]" aria-label="새로고침">
        <Icon name="refresh-cw" size={15} className={loading ? 'animate-spin' : ''} />
      </button>
    </div>
  );
}
