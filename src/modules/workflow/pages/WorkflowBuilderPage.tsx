/**
 * ============================================================================
 * 파일: src/modules/workflow/pages/WorkflowBuilderPage.tsx
 * 목적: 업무 진행 설정 (조치 및 자동화 · 자동화 규칙 관리)
 * 설명: 이벤트 발생 조건에 따라 알림·담당자 배정·작업 지시 생성·승인 요청을 자동화하는
 *       규칙을 관리한다. 연결 상태 → 핵심 현황 6종 → 규칙 목록(충돌 경고 포함) →
 *       규칙 편집 드로어(트리거·조건·액션·승인·예외/중복·테스트·이력)로 이어진다.
 *       고위험 액션은 자동 실행하지 않고 승인 요청만 생성한다.
 * 주요 export: WorkflowBuilderPage (default)
 * ============================================================================
 */
import { Icon } from '@/shared/ui/Icon';
import { Skeleton } from '@/shared/ui/Skeleton';
import { ErrorState } from '../shared/bits';
import { useRulesStore } from '../rules/store';
import { Toolbar } from '../rules/components/Toolbar';
import { KpiCards, KpiModal } from '../rules/components/KpiCards';
import { RuleList } from '../rules/components/RuleList';
import { RuleEditor } from '../rules/components/RuleEditor';
import { ScenarioPanel } from '../rules/components/ScenarioPanel';

export default function WorkflowBuilderPage() {
  const loading = useRulesStore((s) => s.loading);
  const data = useRulesStore((s) => s.data);
  const openEditor = useRulesStore((s) => s.openEditor);
  const refresh = useRulesStore((s) => s.refresh);
  const toast = useRulesStore((s) => s.toast);

  return (
    <div className="grid gap-5">
      <div className="-mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-[60ch] text-[0.85rem] text-[var(--fg-muted)] break-keep">
          이벤트 발생 조건에 따라 알림, 담당자 배정, 작업 지시 생성 및 승인 요청을 자동화합니다. 고위험 액션은 자동 실행하지 않고 승인 요청으로 생성됩니다.
        </p>
        <button onClick={() => openEditor('new')} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[0.82rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>
          <Icon name="plus" size={15} />규칙 추가
        </button>
      </div>

      {!data.ok ? <ErrorState onRetry={refresh} /> : (
        <>
          <Toolbar />
          {loading ? (
            <div className="grid gap-5">
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-[108px]" />)}</div>
              <Skeleton className="h-[360px]" />
            </div>
          ) : (
            <>
              <KpiCards />
              <RuleList />
            </>
          )}
        </>
      )}

      <RuleEditor />
      <KpiModal />
      <ScenarioPanel />
      {toast ? <div className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-lg bg-[var(--fg)] px-4 py-2.5 text-[0.84rem] font-medium text-[var(--bg)] shadow-[var(--shadow-md)]">{toast}</div> : null}
    </div>
  );
}
