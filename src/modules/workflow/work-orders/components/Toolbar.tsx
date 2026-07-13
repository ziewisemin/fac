/**
 * ============================================================================
 * 파일: src/modules/workflow/work-orders/components/Toolbar.tsx
 * 목적: 작업 지시 관리 상단 연결 상태 · 동기화 신선도 표시
 * 설명: 작업 지시 API·외부 작업 시스템 연동 상태, 마지막 동기화 시각, 실시간 갱신
 *       여부를 배지로 보여준다. 오래된 데이터를 실시간처럼 보이지 않게 한다.
 * 주요 export: Toolbar
 * ============================================================================
 */
import { Icon } from '@/shared/ui/Icon';
import { ConnPill } from '../../shared/bits';
import { useWoStore } from '../store';

export function Toolbar() {
  const status = useWoStore((s) => s.data.status);
  const loading = useWoStore((s) => s.loading);
  const refresh = useWoStore((s) => s.refresh);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="tnum text-[0.78rem] text-[var(--fg-muted)]">마지막 동기화 {status.lastSync}</span>
      <ConnPill icon="clipboard-list" label="작업 지시 API" state={status.woApi} />
      <ConnPill icon="network" label="외부 작업 시스템" state={status.extSystem} />
      <span className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[0.72rem] font-semibold" style={{ background: status.live ? 'var(--green-soft)' : 'var(--surface-2)', color: status.live ? 'var(--green)' : 'var(--fg-muted)' }}>
        <Icon name={status.live ? 'radio' : 'pause'} size={12} />{status.live ? '실시간 갱신' : '수동 갱신'}
      </span>
      <button onClick={refresh} className="grid h-8 w-8 place-items-center rounded-lg border border-[var(--border)] text-[var(--fg-muted)] hover:bg-[var(--surface-2)]" aria-label="새로고침">
        <Icon name="refresh-cw" size={15} className={loading ? 'animate-spin' : ''} />
      </button>
    </div>
  );
}
