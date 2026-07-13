/**
 * ============================================================================
 * 파일: src/modules/command-center/pages/EventInboxPage.tsx
 * 목적: 이벤트 인박스 (전 도메인 통합 실시간 트리아지)
 * 설명: 품질·안전·환경·예지보전·공정·자원 순환 도메인의 이벤트를 하나의 인박스로
 *       모아 트리아지한다. 상단 KPI 스트립(확인 대기·미배정·High·SLA·처리율, 클릭 시
 *       필터), 트리아지 툴바(검색·도메인·위험도·상태·담당자·정렬·열린 항목만), 목록
 *       테이블(선택·일괄 처리·페이지네이션), 상세 드로어(종합·근거·관련 대상·이력),
 *       조치 모달(배정·작업지시·기각·조치요청)로 구성한다. 데이터/조치는 zustand
 *       store가 관리하며, 개발 환경에서 라이브 이벤트가 주기적으로 유입된다. 프론트는
 *       백엔드 통합 API로만 데이터를 받고 장치를 직접 제어하지 않는다.
 * 주요 export: EventInboxPage (default)
 * ============================================================================
 */
import { useEffect } from 'react';
import { Card, CardBody } from '@/shared/ui/Card';
import { Icon } from '@/shared/ui/Icon';
import { Skeleton } from '@/shared/ui/Skeleton';
import { useInboxStore } from '../event-inbox/store';
import { InboxKpi } from '../event-inbox/components/InboxKpi';
import { InboxToolbar } from '../event-inbox/components/InboxToolbar';
import { InboxTable } from '../event-inbox/components/InboxTable';
import { EventDrawer } from '../event-inbox/components/EventDrawer';
import { RelatedPeek } from '../event-inbox/components/RelatedPeek';
import { ActionModals } from '../event-inbox/components/ActionModals';
import { ScenarioPanel } from '../event-inbox/components/ScenarioPanel';

/** 전체 장애 (백엔드 API 오프라인) */
function FullError() {
  const refresh = useInboxStore((s) => s.refresh);
  return (
    <Card>
      <CardBody className="grid min-h-[300px] place-items-center gap-3 text-center">
        <Icon name="wifi-off" size={30} className="text-[var(--red)]" />
        <div className="text-[1.05rem] font-semibold">백엔드 연결에 실패했습니다.</div>
        <p className="text-[0.86rem] text-[var(--fg-muted)]">이벤트 인박스 데이터를 불러올 수 없습니다. 잠시 후 다시 시도해 주세요.</p>
        <button onClick={refresh} className="mt-1 rounded-lg px-3.5 py-2 text-[0.84rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>다시 시도</button>
      </CardBody>
    </Card>
  );
}

function LoadingSkeleton() {
  return (
    <div className="grid gap-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-[92px]" />)}
      </div>
      <Skeleton className="h-[44px]" />
      <Skeleton className="h-[420px]" />
    </div>
  );
}

/** 현재 시각 'HH:MM' */
function clock(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export default function EventInboxPage() {
  const loading = useInboxStore((s) => s.loading);
  const data = useInboxStore((s) => s.data);
  const toast = useInboxStore((s) => s.toast);
  const drawerId = useInboxStore((s) => s.drawerId);
  const ingestLive = useInboxStore((s) => s.ingestLive);

  // 라이브 이벤트 유입 (개발 데모) — 25초마다 새 이벤트 1건.
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const t = window.setInterval(() => {
      const s = useInboxStore.getState();
      if (!s.loading && s.data.ok) ingestLive(clock());
    }, 25000);
    return () => window.clearInterval(t);
  }, [ingestLive]);

  return (
    <div className="grid gap-5">
      {/* 설명 + 연결 상태 */}
      <div className="-mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[0.85rem] text-[var(--fg-muted)]">전 도메인(품질·안전·환경·예지보전·공정·자원)의 AI 감지 이벤트를 한 곳에서 트리아지합니다.</p>
        <span className="flex items-center gap-1.5 text-[0.76rem] text-[var(--fg-subtle)]">
          <span className={`h-1.5 w-1.5 rounded-full ${data.freshness.backend === 'ok' ? 'bg-[var(--green)]' : 'bg-[var(--red)]'}`} />
          마지막 갱신 {data.freshness.lastRecv}
        </span>
      </div>

      {!data.ok ? (
        <FullError />
      ) : loading ? (
        <LoadingSkeleton />
      ) : (
        <>
          <InboxKpi />
          <Card>
            <CardBody className="grid gap-3">
              <InboxToolbar />
              <InboxTable />
            </CardBody>
          </Card>
        </>
      )}

      {drawerId ? <EventDrawer /> : null}
      <RelatedPeek />
      <ActionModals />
      <ScenarioPanel />

      {toast ? (
        <div className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-lg bg-[var(--fg)] px-4 py-2.5 text-[0.84rem] font-medium text-[var(--bg)] shadow-[var(--shadow-md)]">
          {toast}
        </div>
      ) : null}
    </div>
  );
}
