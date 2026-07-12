/**
 * ============================================================================
 * 파일: src/modules/quality/pages/QualityPage.tsx
 * 목적: 품질 검사 운영 페이지 (AI Vision 기반 실시간 검사·불량 대응)
 * 설명:
 *   - 정보 우선순위: 핵심 현황 → 즉시 확인 필요 → 스테이션 → 실시간 영상/불량
 *     목록 → 추세/불량 유형 순으로 배치한다.
 *   - "이상 확인 → 상세 → 재검·격리·배정·작업지시"까지 화면에서 연결한다.
 *   - Mock 시나리오로 정상/경고/장애/빈 상태를 모두 확인할 수 있다.
 *   - 전체 장애(API 오프라인)와 일부 위젯 장애(카메라/AI)를 구분해 표시한다.
 * 주요 export: QualityPage (default)
 * ============================================================================
 */
import type { ReactNode } from 'react';
import { Card, CardBody } from '@/shared/ui/Card';
import { Icon } from '@/shared/ui/Icon';
import { Skeleton } from '@/shared/ui/Skeleton';
import { useQualityStore } from '../store';
import { FreshnessBadge } from '../components/QualityToolbar';
import { KpiCards } from '../components/KpiCards';
import { UrgentList } from '../components/UrgentList';
import { StationDrawer } from '../components/StationSection';
import { LiveView } from '../components/LiveView';
import { DefectSection } from '../components/DefectSection';
import { YieldTrend, TopDefects } from '../components/TrendTopDefects';
import { DefectDrawer } from '../components/DefectDrawer';
import { ActionModal } from '../components/ActionModal';
import { KpiModal } from '../components/KpiModal';
import { ScenarioPanel } from '../components/ScenarioPanel';

/** 비차단 경고 배너 (일부 위젯 장애) */
function Banner({ icon, children }: { icon: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-[var(--amber)]/40 bg-[var(--amber-soft)] px-4 py-2.5 text-[0.84rem] font-medium">
      <Icon name={icon} size={16} className="text-[var(--amber)]" />
      {children}
    </div>
  );
}

/** 전체 장애 (백엔드 API 오프라인) */
function FullError() {
  const refresh = useQualityStore((s) => s.refresh);
  return (
    <Card>
      <CardBody className="grid min-h-[300px] place-items-center gap-3 text-center">
        <Icon name="wifi-off" size={30} className="text-[var(--red)]" />
        <div className="text-[1.05rem] font-semibold">백엔드 연결에 실패했습니다.</div>
        <p className="text-[0.86rem] text-[var(--fg-muted)]">품질 검사 데이터를 불러올 수 없습니다. 잠시 후 다시 시도해 주세요.</p>
        <button onClick={refresh} className="mt-1 rounded-lg px-3.5 py-2 text-[0.84rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>
          다시 시도
        </button>
      </CardBody>
    </Card>
  );
}

/** 로딩 스켈레톤 */
function LoadingSkeleton() {
  return (
    <div className="grid gap-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-[112px]" />
        ))}
      </div>
      <Skeleton className="h-[160px]" />
      <Skeleton className="h-[220px]" />
      <div className="grid gap-5 xl:grid-cols-2">
        <Skeleton className="h-[300px]" />
        <Skeleton className="h-[300px]" />
      </div>
    </div>
  );
}

export default function QualityPage() {
  const loading = useQualityStore((s) => s.loading);
  const data = useQualityStore((s) => s.data);
  const drawerDefectId = useQualityStore((s) => s.drawerDefectId);
  const drawerStationId = useQualityStore((s) => s.drawerStationId);
  const toast = useQualityStore((s) => s.toast);

  return (
    <div className="grid gap-5">
      {/* 설명 문구 + 데이터 신선도 */}
      <div className="-mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[0.85rem] text-[var(--fg-muted)]">AI Vision 기반 실시간 품질 검사 및 불량 대응 현황</p>
        <FreshnessBadge />
      </div>

      {/* 본문 */}
      {!data.ok ? (
        <FullError />
      ) : loading ? (
        <LoadingSkeleton />
      ) : (
        <>
          {data.visionFault ? <Banner icon="cpu">Vision AI 분석이 중단되었습니다 — AI 판정 영역만 비활성화되며 검사량은 정상 표시됩니다.</Banner> : null}
          {data.cameraOffline ? <Banner icon="wifi-off">일부 카메라가 오프라인입니다 — 해당 스테이션의 영상·검사가 지연됩니다.</Banner> : null}

          <KpiCards />
          <UrgentList />

          {/* 주요 불량 유형 + 최근 불량 (최근 불량을 더 넓게, 높이는 맞춤) */}
          <div className="grid gap-5 lg:grid-cols-3">
            <TopDefects />
            <div className="lg:col-span-2">
              <DefectSection />
            </div>
          </div>

          {/* 시간대별 양품률 추세 + 실시간 검사 화면 (높이 동일) */}
          <div className="grid gap-5 lg:grid-cols-2">
            <YieldTrend />
            <LiveView />
          </div>
        </>
      )}

      {/* 드로어 · 모달 · 시나리오 · 토스트 */}
      {drawerDefectId ? <DefectDrawer /> : null}
      {drawerStationId ? <StationDrawer /> : null}
      <ActionModal />
      <KpiModal />
      <ScenarioPanel />

      {toast ? (
        <div className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-lg bg-[var(--fg)] px-4 py-2.5 text-[0.84rem] font-medium text-[var(--bg)] shadow-[var(--shadow-md)]">
          {toast}
        </div>
      ) : null}
    </div>
  );
}
