/**
 * ============================================================================
 * 파일: src/modules/safety/pages/SafetyPage.tsx
 * 목적: 안전 관리 실시간 관제 페이지 (AI Vision 기반 안전 감시·현장 대응)
 * 설명:
 *   - 업무 흐름: 감지 → 확인 → 담당자 배정 → 현장 대응 → 조치 완료 → 사고·오탐 기록.
 *   - 정보 우선순위: 긴급 배너 → 핵심 현황 → 실시간 영상+이벤트 → 구역/감시 장치 →
 *     추세·반복 위험 순으로 배치한다. (긴급이 가장 먼저 보이도록)
 *   - 전체 장애(API 오프라인)와 일부 장애(Vision AI/카메라/방송)를 구분해 표시한다.
 *   - Mock 시나리오로 정상/위반/화재/쓰러짐/장애/빈 상태를 모두 검증할 수 있다.
 * 주요 export: SafetyPage (default)
 * ============================================================================
 */
import type { ReactNode } from 'react';
import { Card, CardBody } from '@/shared/ui/Card';
import { Icon } from '@/shared/ui/Icon';
import { Skeleton } from '@/shared/ui/Skeleton';
import { useSafetyStore } from '../store';
import { FreshnessBadge } from '../components/SafetyToolbar';
import { EmergencyBanner } from '../components/EmergencyBanner';
import { KpiCards } from '../components/KpiCards';
import { VisionWall, VisionWallModal } from '../components/VisionWall';
import { LiveEvents } from '../components/LiveEvents';
import { ZoneStatus, ZoneModal } from '../components/ZoneStatus';
import { CameraStatus, CameraModal } from '../components/CameraStatus';
import { TrendModal, RepeatRisks } from '../components/TrendSection';
import { EventDrawer, EventVideoModal } from '../components/EventDrawer';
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
  const refresh = useSafetyStore((s) => s.refresh);
  return (
    <Card>
      <CardBody className="grid min-h-[300px] place-items-center gap-3 text-center">
        <Icon name="wifi-off" size={30} className="text-[var(--red)]" />
        <div className="text-[1.05rem] font-semibold">백엔드 연결에 실패했습니다.</div>
        <p className="text-[0.86rem] text-[var(--fg-muted)]">안전 관제 데이터를 불러올 수 없습니다. 잠시 후 다시 시도해 주세요.</p>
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
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-[112px]" />
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <Skeleton className="h-[420px]" />
        <Skeleton className="h-[420px]" />
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <Skeleton className="h-[280px]" />
        <Skeleton className="h-[280px]" />
      </div>
    </div>
  );
}

export default function SafetyPage() {
  const loading = useSafetyStore((s) => s.loading);
  const data = useSafetyStore((s) => s.data);
  const drawerEventId = useSafetyStore((s) => s.drawerEventId);
  const toast = useSafetyStore((s) => s.toast);

  const camBad = data.freshness.camTotal > 0 && data.freshness.camOk < data.freshness.camTotal;

  return (
    <div className="grid gap-5">
      {/* 설명 문구 + 데이터 신선도 */}
      <div className="-mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[0.85rem] text-[var(--fg-muted)]">AI Vision 기반 실시간 안전 감시 및 현장 대응</p>
        <FreshnessBadge />
      </div>

      {/* 본문 */}
      {!data.ok ? (
        <FullError />
      ) : loading ? (
        <LoadingSkeleton />
      ) : (
        <>
          {/* 긴급 상태 배너 (최상단) */}
          <EmergencyBanner />

          {/* 일부 장애 배너 */}
          {data.visionDown ? <Banner icon="cpu">Vision AI 분석이 중단되었습니다 — 영상은 표시되지만 AI 감지(박스·ROI)가 비활성화됩니다.</Banner> : null}
          {camBad ? <Banner icon="wifi-off">일부 카메라가 오프라인·지연 상태입니다 ({data.freshness.camOk}/{data.freshness.camTotal} 정상) — 해당 구역 감시가 제한됩니다.</Banner> : null}
          {data.broadcastDown ? <Banner icon="megaphone">방송 시스템 장애 — 현장 방송 기능이 비활성화되었습니다.</Banner> : null}

          {/* 핵심 현황 카드 5종 */}
          <KpiCards />

          {/* 실시간 위험 영상 (Vision AI 영상 모니터) */}
          <VisionWall />

          {/* 실시간 안전 이벤트 */}
          <LiveEvents />

          {/* 구역별 안전 현황 + 반복 위험 구역 */}
          <div className="grid gap-5 xl:grid-cols-2">
            <ZoneStatus />
            <RepeatRisks />
          </div>

          {/* 감시 장치 상태 (전폭) */}
          <CameraStatus />
        </>
      )}

      {/* 드로어 · 모달 · 시나리오 · 토스트 */}
      {drawerEventId ? <EventDrawer /> : null}
      <EventVideoModal />
      <VisionWallModal />
      <TrendModal />
      <CameraModal />
      <ActionModal />
      <KpiModal />
      <ZoneModal />
      <ScenarioPanel />

      {toast ? (
        <div className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-lg bg-[var(--fg)] px-4 py-2.5 text-[0.84rem] font-medium text-[var(--bg)] shadow-[var(--shadow-md)]">
          {toast}
        </div>
      ) : null}
    </div>
  );
}
