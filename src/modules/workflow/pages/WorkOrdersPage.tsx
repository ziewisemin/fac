/**
 * ============================================================================
 * 파일: src/modules/workflow/pages/WorkOrdersPage.tsx
 * 목적: 작업 지시 관리 (조치 및 자동화)
 * 설명: AI 이벤트·현장 요청에서 생성된 작업 지시를 배정하고 처리 결과를 관리한다.
 *       연결 상태·동기화 신선도 → 핵심 현황 6종 → 필터 → 목록/칸반/캘린더 보기 →
 *       상세 드로어(업무 수행)로 이어지는 흐름. 담당자 배정·시작·중단·완료 요청·완료
 *       승인·재작업·취소까지 실제 업무 수행을 지원한다. Mock 시나리오로 정상/긴급/
 *       지연/미지정/장애/빈 상태를 검증한다.
 * 주요 export: WorkOrdersPage (default)
 * ============================================================================
 */
import { useMemo } from 'react';
import { Icon } from '@/shared/ui/Icon';
import { Skeleton } from '@/shared/ui/Skeleton';
import { cn } from '@/shared/utils/cn';
import { ErrorState } from '../shared/bits';
import { useWoStore, type WoView } from '../work-orders/store';
import { Toolbar } from '../work-orders/components/Toolbar';
import { KpiCards, KpiModal } from '../work-orders/components/KpiCards';
import { Filters, filterOrders } from '../work-orders/components/Filters';
import { ListView, KanbanView, CalendarView } from '../work-orders/components/OrderViews';
import { OrderDrawer } from '../work-orders/components/OrderDrawer';
import { CreateOrderModal } from '../work-orders/components/CreateOrderModal';
import { AssignModal } from '../work-orders/components/AssignModal';
import { ScenarioPanel } from '../work-orders/components/ScenarioPanel';

const VIEWS: { id: WoView; label: string; icon: string }[] = [
  { id: 'list', label: '목록', icon: 'list' },
  { id: 'kanban', label: '칸반', icon: 'columns-3' },
  { id: 'calendar', label: '캘린더', icon: 'calendar' },
];

export default function WorkOrdersPage() {
  const loading = useWoStore((s) => s.loading);
  const data = useWoStore((s) => s.data);
  const view = useWoStore((s) => s.view);
  const setView = useWoStore((s) => s.setView);
  const filters = useWoStore((s) => s.filters);
  const openCreate = useWoStore((s) => s.openCreate);
  const refresh = useWoStore((s) => s.refresh);
  const toast = useWoStore((s) => s.toast);

  const rows = useMemo(() => filterOrders(data.orders, filters), [data.orders, filters]);

  return (
    <div className="grid gap-5">
      {/* 설명 + 액션 + 연결 상태 */}
      <div className="-mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-[56ch] text-[0.85rem] text-[var(--fg-muted)] break-keep">
          AI 이벤트와 현장 요청에서 생성된 작업 지시를 배정하고 처리 결과를 관리합니다.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <button onClick={openCreate} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[0.82rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>
            <Icon name="plus" size={15} />작업 지시 생성
          </button>
        </div>
      </div>

      {!data.ok ? (
        <ErrorState onRetry={refresh} />
      ) : (
        <>
          <Toolbar />

          {loading ? (
            <div className="grid gap-5">
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-[108px]" />)}</div>
              <Skeleton className="h-[52px]" /><Skeleton className="h-[360px]" />
            </div>
          ) : (
            <>
              <KpiCards />
              <Filters />

              {/* 보기 전환 + 건수 */}
              <div className="flex items-center justify-between">
                <span className="text-[0.8rem] text-[var(--fg-muted)]">총 <span className="tnum font-semibold text-[var(--fg)]">{rows.length}</span>건</span>
                <div className="flex rounded-lg bg-[var(--surface-2)] p-0.5">
                  {VIEWS.map((v) => (
                    <button key={v.id} onClick={() => setView(v.id)}
                      className={cn('inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[0.8rem] font-medium transition-colors',
                        view === v.id ? 'bg-[var(--surface)] text-[var(--fg)] shadow-[var(--shadow-sm)]' : 'text-[var(--fg-muted)] hover:text-[var(--fg)]')}>
                      <Icon name={v.icon} size={14} />{v.label}
                    </button>
                  ))}
                </div>
              </div>

              {view === 'list' ? <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]"><ListView rows={rows} /></div> : null}
              {view === 'kanban' ? <KanbanView rows={rows} /> : null}
              {view === 'calendar' ? <CalendarView rows={rows} /> : null}
            </>
          )}
        </>
      )}

      <OrderDrawer />
      <CreateOrderModal />
      <AssignModal />
      <KpiModal />
      <ScenarioPanel />

      {toast ? (
        <div className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-lg bg-[var(--fg)] px-4 py-2.5 text-[0.84rem] font-medium text-[var(--bg)] shadow-[var(--shadow-md)]">{toast}</div>
      ) : null}
    </div>
  );
}
