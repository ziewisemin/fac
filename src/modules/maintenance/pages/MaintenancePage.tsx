/**
 * ============================================================================
 * 파일: src/modules/maintenance/pages/MaintenancePage.tsx
 * 목적: 예지 보전 운영 페이지 (비침습 감시 · 설명 가능한 AI · 정비 의사결정 지원)
 * 설명:
 *   - DCS 시계열 + Vision AI 기반 이상 예측. Read-Only 수집이며 AI는 권고만 한다.
 *   - 알람 등급은 CRITICAL/WATCH/INFO, RUL은 일 단위/위험 구간/부족을 구분한다.
 *   - 배치: 시스템 상태 → 핵심 현황 6카드 → 즉시 확인 → Health·이상점수·RUL 현황 →
 *     [위험 분포|최근 알람] → 정비 우선순위 → [이상 원인|정비 일정].
 *   - 전체 장애(API)와 일부 장애(AI Core/Vision/DCS)를 구분하고, 신뢰 구축 모드
 *     운영 상태를 배너로 표시한다.
 * 주요 export: MaintenancePage (default)
 * ============================================================================
 */
import type { ReactNode } from 'react';
import { Card, CardBody } from '@/shared/ui/Card';
import { Icon } from '@/shared/ui/Icon';
import { Skeleton } from '@/shared/ui/Skeleton';
import { useMaintStore } from '../store';
import { FreshnessBadge, ReadOnlyNotice } from '../components/MaintToolbar';
import { KpiCards } from '../components/KpiCards';
import { UrgentAssets } from '../components/UrgentAssets';
import { AssetTable, AssetDrawer } from '../components/AssetSection';
import { AssetTrendModal } from '../components/AssetTrend';
import { AlarmsSection, PrioritySection, Schedule } from '../components/EventsSchedule';
import { TopCauses, RiskDistribution } from '../components/AnalysisSection';
import { VisionModal } from '../components/VisionSection';
import { VisionGrid, VisionWallModal } from '../components/VisionWall';
import { ActionModal } from '../components/ActionModal';
import { KpiModal } from '../components/KpiModal';
import { AnalysisModal } from '../components/AnalysisModal';
import { SectionModal } from '../components/SectionModal';
import { ScenarioPanel } from '../components/ScenarioPanel';

/** 비차단 경고 배너 (일부 장애) */
function Banner({ icon, tone = 'amber', children }: { icon: string; tone?: string; children: ReactNode }) {
  return (
    <div className={`flex items-center gap-2.5 rounded-xl border px-4 py-2.5 text-[0.84rem] font-medium`} style={{ borderColor: `color-mix(in oklab, var(--${tone}) 40%, transparent)`, background: `var(--${tone}-soft)` }}>
      <Icon name={icon} size={16} style={{ color: `var(--${tone})` }} />
      {children}
    </div>
  );
}

/** 전체 장애 (백엔드 API 오프라인) */
function FullError() {
  const refresh = useMaintStore((s) => s.refresh);
  return (
    <Card>
      <CardBody className="grid min-h-[300px] place-items-center gap-3 text-center">
        <Icon name="wifi-off" size={30} className="text-[var(--red)]" />
        <div className="text-[1.05rem] font-semibold">백엔드 연결에 실패했습니다.</div>
        <p className="text-[0.86rem] text-[var(--fg-muted)]">예지 보전 데이터를 불러올 수 없습니다. 잠시 후 다시 시도해 주세요.</p>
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
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-[112px]" />
        ))}
      </div>
      <Skeleton className="h-[170px]" />
      <Skeleton className="h-[260px]" />
      <div className="grid gap-5 xl:grid-cols-2">
        <Skeleton className="h-[320px]" />
        <Skeleton className="h-[320px]" />
      </div>
    </div>
  );
}

export default function MaintenancePage() {
  const loading = useMaintStore((s) => s.loading);
  const data = useMaintStore((s) => s.data);
  const drawerAssetId = useMaintStore((s) => s.drawerAssetId);
  const toast = useMaintStore((s) => s.toast);

  return (
    <div className="grid gap-5">
      {/* 설명 문구 + Read-Only 안내 + 시스템 상태 */}
      <div className="-mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="flex flex-wrap items-center gap-2 text-[0.85rem] text-[var(--fg-muted)]">
          DCS 시계열 데이터와 Vision AI를 활용한 설비 이상 예측 및 정비 의사결정 지원
          <ReadOnlyNotice />
        </p>
        <FreshnessBadge />
      </div>

      {/* 본문 */}
      {!data.ok ? (
        <FullError />
      ) : loading ? (
        <LoadingSkeleton />
      ) : (
        <>
          {/* 신뢰 구축 모드 (도입 초기 운영) */}
          {data.trust.on ? (
            <Banner icon="shield-alert" tone="blue">
              신뢰 구축 모드 운영 중 (적용 {data.trust.since}~) — 임계값 보수 설정{data.trust.conservative ? ' ON' : ' OFF'} ·
              작업자 확인 필요 알람 {data.trust.needConfirm}건 · AI-현장 판정 일치율 {data.trust.agreement}% ·
              오탐률 {data.trust.falseRate}% · 미탐 등록 {data.trust.missCount}건 · 최근 임계값 조정 {data.trust.lastThresholdChange}
              <span className="ml-1 text-[0.74rem] text-[var(--fg-subtle)]">(자동 조치·자동 제어 없음)</span>
            </Banner>
          ) : null}

          {/* 일부 장애 배너 */}
          {data.aiCoreDown ? <Banner icon="cpu">AI Core 분석이 중단되었습니다 — Health·이상 점수·RUL 예측이 갱신되지 않으며 마지막 분석값을 표시합니다.</Banner> : null}
          {data.visionAiDown ? <Banner icon="camera">Vision AI 장애 — Vision 판정이 제외되고 시계열 단독 판정 규칙으로 전환되었습니다.</Banner> : null}
          {data.freshness.dcs !== 'ok' ? <Banner icon="wifi-off">DCS/OPC 데이터 수집이 지연·중단되었습니다 — 데이터 품질이 낮은 설비의 분석 신뢰도가 함께 낮아집니다.</Banner> : null}

          {/* 핵심 현황 6카드 */}
          <KpiCards />

          {/* 즉시 확인 필요 설비 */}
          <UrgentAssets />

          {/* 설비 Health·이상 점수·RUL 현황 */}
          <AssetTable />

          {/* Vision AI 실시간 영상 (6분할 + 전체 보기 영상 모니터) */}
          <VisionGrid />

          {/* 설비 위험 분포(좁게) + 최근 알람(넓게) — 표에 폭을 더 준다 */}
          <div className="grid gap-5 lg:grid-cols-6">
            <div className="lg:col-span-2"><RiskDistribution /></div>
            <div className="lg:col-span-4"><AlarmsSection /></div>
          </div>

          {/* 정비 우선순위 (종합 산정) */}
          <PrioritySection />

          {/* 주요 이상 원인(좁게) + 정비 일정(넓게) */}
          <div className="grid gap-5 lg:grid-cols-6">
            <div className="lg:col-span-2"><TopCauses /></div>
            <div className="lg:col-span-4"><Schedule /></div>
          </div>
        </>
      )}

      {/* 드로어 · 모달 · 시나리오 · 토스트 */}
      {drawerAssetId ? <AssetDrawer /> : null}
      <AssetTrendModal />
      <VisionModal />
      <VisionWallModal />
      <ActionModal />
      <KpiModal />
      <AnalysisModal />
      <SectionModal />
      <ScenarioPanel />

      {toast ? (
        <div className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-lg bg-[var(--fg)] px-4 py-2.5 text-[0.84rem] font-medium text-[var(--bg)] shadow-[var(--shadow-md)]">
          {toast}
        </div>
      ) : null}
    </div>
  );
}
