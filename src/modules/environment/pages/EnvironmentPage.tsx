/**
 * ============================================================================
 * 파일: src/modules/environment/pages/EnvironmentPage.tsx
 * 목적: 환경 관리 실시간 감시 페이지 (배출 농도·방지시설·Vision AI 기반 초과 예방)
 * 설명:
 *   - 업무 흐름: 실시간 감시 → 기준 근접·초과 확인 → 원인 추정 → 현장 점검 →
 *     조치 기록 → 정상화 확인.
 *   - 정보 우선순위: 긴급 배너 → 핵심 현황 → 실시간 배출/이벤트 → 추세 →
 *     방지시설 → Vision → 센서 품질 → 원인·반복 배출구 → 보고 요약 순.
 *   - 전체 장애(API 오프라인)와 일부 장애(TMS/Vision AI/카메라)를 구분해 표시한다.
 *   - Mock 시나리오로 정상/근접/초과/설비·센서 이상/장애/빈 상태를 검증할 수 있다.
 *   - 프론트는 백엔드 통합 API로만 데이터를 받는다(직접 센서/CEMS/Vision 연결 안 함).
 * 주요 export: EnvironmentPage (default)
 * ============================================================================
 */
import type { ReactNode } from 'react';
import { Card, CardBody } from '@/shared/ui/Card';
import { Icon } from '@/shared/ui/Icon';
import { Skeleton } from '@/shared/ui/Skeleton';
import { useEnvStore } from '../store';
import { FreshnessBadge } from '../components/EnvironmentToolbar';
import { EmergencyBanner } from '../components/EmergencyBanner';
import { KpiCards } from '../components/KpiCards';
import { EmissionTable } from '../components/EmissionTable';
import { EnvEvents } from '../components/EnvEvents';
import { TrendModal, RepeatPoints, CauseRanks, EventFocusModal } from '../components/TrendSection';
import { Facilities, FacilityModal } from '../components/Facilities';
import { VisionWall, VisionWallModal } from '../components/VisionWall';
import { SensorTable, SensorModal } from '../components/SensorTable';
import { ReportSummary, ReportModal } from '../components/ReportSummary';
import { EventDrawer } from '../components/EventDrawer';
import { ActionModal } from '../components/ActionModal';
import { KpiModal } from '../components/KpiModal';
import { ScenarioPanel } from '../components/ScenarioPanel';

/** 비차단 경고 배너 (일부 장애) */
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
  const refresh = useEnvStore((s) => s.refresh);
  return (
    <Card>
      <CardBody className="grid min-h-[300px] place-items-center gap-3 text-center">
        <Icon name="wifi-off" size={30} className="text-[var(--red)]" />
        <div className="text-[1.05rem] font-semibold">백엔드 연결에 실패했습니다.</div>
        <p className="text-[0.86rem] text-[var(--fg-muted)]">환경 감시 데이터를 불러올 수 없습니다. 잠시 후 다시 시도해 주세요.</p>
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
      <Skeleton className="h-[52px]" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-[112px]" />)}
      </div>
      <Skeleton className="h-[320px]" />
      <div className="grid gap-5 xl:grid-cols-2">
        <Skeleton className="h-[360px]" />
        <Skeleton className="h-[360px]" />
      </div>
    </div>
  );
}

export default function EnvironmentPage() {
  const loading = useEnvStore((s) => s.loading);
  const data = useEnvStore((s) => s.data);
  const drawerEventId = useEnvStore((s) => s.drawerEventId);
  const toast = useEnvStore((s) => s.toast);

  const camBad = data.freshness.camTotal > 0 && data.freshness.camOk < data.freshness.camTotal;

  return (
    <div className="grid gap-5">
      {/* 설명 문구 + 데이터 신선도 */}
      <div className="-mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[0.85rem] text-[var(--fg-muted)]">배출 농도·방지시설·Vision AI를 활용한 실시간 환경 감시 및 초과 예방</p>
        <FreshnessBadge />
      </div>

      {!data.ok ? (
        <FullError />
      ) : loading ? (
        <LoadingSkeleton />
      ) : (
        <>
          {/* 긴급 상태 배너 */}
          <EmergencyBanner />

          {/* 일부 장애 배너 */}
          {data.tmsDown ? <Banner icon="database">TMS(굴뚝 자동측정) 연결이 끊겼습니다 — 해당 측정 항목은 마지막 정상값과 수신 중단 상태로 표시됩니다.</Banner> : null}
          {data.visionDown ? <Banner icon="cpu">Vision AI 분석이 중단되었습니다 — 센서 측정값은 정상이며 영상 감지(박스·ROI)만 비활성화됩니다.</Banner> : null}
          {camBad ? <Banner icon="video">일부 카메라가 오프라인 상태입니다 ({data.freshness.camOk}/{data.freshness.camTotal}) — 해당 위치 영상 감시가 제한됩니다.</Banner> : null}

          {/* 핵심 현황 카드 6종 */}
          <KpiCards />

          {/* 즉시 확인 필요 환경 이벤트 (실시간 배출 현황 위) */}
          <EnvEvents />

          {/* 실시간 배출 현황 (전폭) */}
          <EmissionTable />

          {/* 대기오염 방지시설 상태 (한 라인 전폭) */}
          <Facilities />

          {/* Vision AI 환경 감시 */}
          <VisionWall />

          {/* 센서·데이터 품질 */}
          <SensorTable />

          {/* 주요 이상 원인 + 반복 주의 배출구 */}
          <div className="grid gap-5 xl:grid-cols-2">
            <CauseRanks />
            <RepeatPoints />
          </div>

          {/* 환경 보고 요약 */}
          <ReportSummary />
        </>
      )}

      {/* 드로어 · 모달 · 시나리오 · 토스트 */}
      {drawerEventId ? <EventDrawer /> : null}
      <TrendModal />
      <FacilityModal />
      <SensorModal />
      <EventFocusModal />
      <ReportModal />
      <VisionWallModal />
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
