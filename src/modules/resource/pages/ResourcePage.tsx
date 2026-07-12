/**
 * ============================================================================
 * 파일: src/modules/resource/pages/ResourcePage.tsx
 * 목적: 자원 순환 운영 페이지 (폐기물·부산물·재활용 자원의 투입→선별→회수→SRF
 *       생산→잔재물 배출까지 AI Vision·NIR·선별 데이터 기반 통합 관리)
 * 설명:
 *   - 업무 흐름: 투입 확인 → 선별 상태 확인 → 품질 이상 감지 → 조치(재선별·라인
 *     점검·제어 요청·작업 지시) → 생산·회수 실적 확인.
 *   - 정보 우선순위: 긴급 배너 → 핵심 현황 → 실시간 선별 라인 → 즉시 확인 이벤트 →
 *     AI Vision 선별 → NIR 분석 → 자원 흐름·질량수지 → 선별 품질 → SRF 생산 →
 *     장치·로봇 상태 → AI 성능·탄소 MRV 순.
 *   - 전체 장애(백엔드 오프라인)와 부분 장애(Vision AI/NIR/계량/카메라)를 구분한다.
 *   - Mock 시나리오로 정상/기준 초과/AI·장치 장애/데이터 누락/빈 상태를 검증한다.
 *   - 프론트는 백엔드 통합 API로만 데이터를 받으며 장치를 직접 제어하지 않는다.
 * 주요 export: ResourcePage (default)
 * ============================================================================
 */
import type { ReactNode } from 'react';
import { Card, CardBody } from '@/shared/ui/Card';
import { Icon } from '@/shared/ui/Icon';
import { Skeleton } from '@/shared/ui/Skeleton';
import { useRcStore } from '../store';
import { FreshnessBadge } from '../components/ResourceToolbar';
import { EmergencyBanner } from '../components/EmergencyBanner';
import { KpiCards } from '../components/KpiCards';
import { LineTable, LineModal } from '../components/LineTable';
import { RcEvents } from '../components/RcEvents';
import { VisionWall, VisionWallModal } from '../components/VisionWall';
import { NirSection } from '../components/NirSection';
import { FlowSection } from '../components/FlowSection';
import { QualityTable, QualityModal } from '../components/QualityTable';
import { SrfSection, SrfModal } from '../components/SrfSection';
import { DeviceSection, RobotSection, DeviceModal, RobotModal } from '../components/DeviceSection';
import { AiPerfSection } from '../components/AiPerfSection';
import { CarbonSection } from '../components/CarbonSection';
import { EventDrawer } from '../components/EventDrawer';
import { ActionModal } from '../components/ActionModal';
import { ControlRequestModal } from '../components/ControlRequestModal';
import { KpiModal } from '../components/KpiModal';
import { TrendModal } from '../components/TrendSection';
import { LotModal } from '../components/LotModal';
import { ScenarioPanel } from '../components/ScenarioPanel';

/** 비차단 경고 배너 (부분 장애) */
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
  const refresh = useRcStore((s) => s.refresh);
  return (
    <Card>
      <CardBody className="grid min-h-[300px] place-items-center gap-3 text-center">
        <Icon name="wifi-off" size={30} className="text-[var(--red)]" />
        <div className="text-[1.05rem] font-semibold">백엔드 연결에 실패했습니다.</div>
        <p className="text-[0.86rem] text-[var(--fg-muted)]">자원 순환 운영 데이터를 불러올 수 없습니다. 잠시 후 다시 시도해 주세요.</p>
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
        <Skeleton className="h-[300px]" />
        <Skeleton className="h-[300px]" />
      </div>
    </div>
  );
}

export default function ResourcePage() {
  const loading = useRcStore((s) => s.loading);
  const data = useRcStore((s) => s.data);
  const drawerEventId = useRcStore((s) => s.drawerEventId);
  const toast = useRcStore((s) => s.toast);

  const camOffline = data.visionFeeds.filter((f) => f.status === 'offline').length;

  return (
    <div className="grid gap-5">
      {/* 설명 문구 + 시스템 연결 상태 */}
      <div className="-mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[0.85rem] text-[var(--fg-muted)]">AI Vision과 선별 데이터를 활용한 자원 회수·재활용·SRF 생산 통합 관리</p>
        <FreshnessBadge />
      </div>

      {!data.ok ? (
        <FullError />
      ) : loading ? (
        <LoadingSkeleton />
      ) : (
        <>
          {/* 긴급 선별 이상 배너 */}
          <EmergencyBanner />

          {/* 부분 장애 배너 */}
          {data.visionDown ? <Banner icon="video">Vision AI 분석이 중단되었습니다 — 선별·계량 데이터는 정상이며 영상 감지(박스·ROI)만 비활성화됩니다.</Banner> : null}
          {data.nirDown ? <Banner icon="scan-search">NIR 분석이 중단되었습니다 — Vision 선별은 유지되고 재질 분석만 비활성화됩니다.</Banner> : null}
          {data.scaleDown ? <Banner icon="gauge">계량 데이터 수신이 중단되었습니다 — 회수율·질량수지 신뢰도에 대한 경고가 표시됩니다.</Banner> : null}
          {camOffline > 0 && !data.visionDown ? <Banner icon="video">일부 카메라가 오프라인 상태입니다 ({camOffline}대) — 해당 위치 영상 감시가 제한됩니다.</Banner> : null}

          {/* 핵심 현황 카드 6종 */}
          <KpiCards />

          {/* 실시간 선별 라인 현황 (전폭) */}
          <LineTable />

          {/* 즉시 확인 필요 이벤트 (전폭) */}
          <RcEvents />

          {/* AI Vision 선별 현황 */}
          <VisionWall />

          {/* NIR 재질 분석 현황 */}
          <NirSection />

          {/* 투입·회수·잔재물 흐름 + 질량수지 */}
          <FlowSection />

          {/* 선별 품질 현황 */}
          <QualityTable />

          {/* SRF 생산 현황 */}
          <SrfSection />

          {/* 선별 장치 상태 */}
          <DeviceSection />

          {/* 로봇 선별 상태 */}
          <RobotSection />

          {/* AI 선별 성능 + 탄소 감축 MRV */}
          <div className="grid gap-5 xl:grid-cols-2">
            <AiPerfSection />
            <CarbonSection />
          </div>
        </>
      )}

      {/* 드로어 · 모달 · 시나리오 · 토스트 */}
      {drawerEventId ? <EventDrawer /> : null}
      <LineModal />
      <KpiModal />
      <VisionWallModal />
      <TrendModal />
      <QualityModal />
      <SrfModal />
      <DeviceModal />
      <RobotModal />
      <LotModal />
      <ActionModal />
      <ControlRequestModal />
      <ScenarioPanel />

      {toast ? (
        <div className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-lg bg-[var(--fg)] px-4 py-2.5 text-[0.84rem] font-medium text-[var(--bg)] shadow-[var(--shadow-md)]">
          {toast}
        </div>
      ) : null}
    </div>
  );
}
