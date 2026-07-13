/**
 * ============================================================================
 * 파일: src/modules/workflow/escalation/components/Toolbar.tsx
 * 목적: 단계별 보고 정책 상단 연결 상태 · 신선도
 * 주요 export: Toolbar
 * ============================================================================
 */
import { Icon } from '@/shared/ui/Icon';
import { ConnPill } from '../../shared/bits';
import { useEscStore } from '../store';

export function Toolbar() {
  const status = useEscStore((s) => s.data.status);
  const loading = useEscStore((s) => s.loading);
  const refresh = useEscStore((s) => s.refresh);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="tnum text-[0.78rem] text-[var(--fg-muted)]">마지막 보고 실행 {status.lastRun}</span>
      <ConnPill icon="siren" label="보고 정책 엔진" state={status.engine} />
      <ConnPill icon="bell" label="알림 채널" state={status.channels} />
      <ConnPill icon="user-check" label="당직 정보" state={status.duty} />
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--green-soft)] px-2 py-0.5 text-[0.72rem] font-semibold text-[var(--green)]"><Icon name="play-circle" size={12} />활성 정책 {status.activePolicies}</span>
      <button onClick={refresh} className="grid h-8 w-8 place-items-center rounded-lg border border-[var(--border)] text-[var(--fg-muted)] hover:bg-[var(--surface-2)]" aria-label="새로고침">
        <Icon name="refresh-cw" size={15} className={loading ? 'animate-spin' : ''} />
      </button>
    </div>
  );
}
