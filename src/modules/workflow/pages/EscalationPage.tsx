/**
 * ============================================================================
 * 파일: src/modules/workflow/pages/EscalationPage.tsx
 * 목적: 단계별 보고 정책 (조치 및 자동화 · 에스컬레이션)
 * 설명: 이벤트·작업이 정해진 시간 안에 처리되지 않을 때 보고 대상을 단계적으로
 *       확대한다. 연결 상태 → 핵심 현황 6종 → 정책 목록 → 진행 중 보고 현황·알림 채널
 *       상태(2단) → 보고 실행 이력. 정책 편집 드로어에서 단계·시간대·채널·종료 조건·
 *       테스트를 다룬다. Mock 시나리오로 단계 상향/야간/미응답/실패/빈 상태를 검증한다.
 * 주요 export: EscalationPage (default)
 * ============================================================================
 */
import { Icon } from '@/shared/ui/Icon';
import { Skeleton } from '@/shared/ui/Skeleton';
import { ErrorState } from '../shared/bits';
import { useEscStore } from '../escalation/store';
import { Toolbar } from '../escalation/components/Toolbar';
import { KpiCards, KpiModal } from '../escalation/components/KpiCards';
import { PolicyList } from '../escalation/components/PolicyList';
import { LiveBoard, ChannelStatusCard, HistoryCard } from '../escalation/components/LiveBoard';
import { PolicyEditor } from '../escalation/components/PolicyEditor';
import { ScenarioPanel } from '../escalation/components/ScenarioPanel';

export default function EscalationPage() {
  const loading = useEscStore((s) => s.loading);
  const data = useEscStore((s) => s.data);
  const openEditor = useEscStore((s) => s.openEditor);
  const refresh = useEscStore((s) => s.refresh);
  const toast = useEscStore((s) => s.toast);

  return (
    <div className="grid gap-5">
      <div className="-mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-[60ch] text-[0.85rem] text-[var(--fg-muted)] break-keep">
          이벤트와 작업이 정해진 시간 안에 처리되지 않을 경우 보고 대상을 단계적으로 확대합니다. (단계별 보고 = 미확인·미조치 상태가 지속될 때 상위 담당자에게 순차적으로 알리는 절차)
        </p>
        <button onClick={() => openEditor('new')} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[0.82rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>
          <Icon name="plus" size={15} />정책 추가
        </button>
      </div>

      {!data.ok ? <ErrorState onRetry={refresh} /> : (
        <>
          <Toolbar />
          {loading ? (
            <div className="grid gap-5">
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-[108px]" />)}</div>
              <Skeleton className="h-[300px]" />
            </div>
          ) : (
            <>
              <KpiCards />
              <PolicyList />
              {/* 진행 중 보고 현황 (전체 너비, 3열×2행 = 6건/페이지) */}
              <LiveBoard />
              {/* 알림 채널 상태(좁게 왼쪽) · 보고 실행 이력(오른쪽) */}
              <div className="grid gap-5 xl:grid-cols-[300px_minmax(0,1fr)]">
                <ChannelStatusCard />
                <HistoryCard />
              </div>
            </>
          )}
        </>
      )}

      <PolicyEditor />
      <KpiModal />
      <ScenarioPanel />
      {toast ? <div className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-lg bg-[var(--fg)] px-4 py-2.5 text-[0.84rem] font-medium text-[var(--bg)] shadow-[var(--shadow-md)]">{toast}</div> : null}
    </div>
  );
}
