/**
 * ============================================================================
 * 파일: src/modules/ai-models/pages/DatasetsPage.tsx
 * 목적: 학습 데이터 관리 (AI 학습 데이터셋·클래스·품질·버전·학습 작업 통합 관리)
 * 설명:
 *   - 업무 흐름: 데이터 수집·업로드(반입) → 검수 대기 → 데이터셋 배정 → 구성·클래스
 *     분포·품질 점검 → 부족·불균형 클래스 보강(라벨링) → 검증셋 동결 → 학습 작업
 *     생성·모니터링 → 사용 모델 연계.
 *   - 정보 우선순위: 핵심 현황(KPI) → 데이터 수집·업로드 현황 → 데이터셋 목록 →
 *     데이터 부족·불균형 클래스 → 학습 작업 순. 페이지 전역 필터 바 없이 각 카드
 *     헤더의 <select>로 필터한다.
 *   - 전체 장애(백엔드 오프라인)와 정상/수집·검수·품질·학습·GPU 시나리오를 구분한다.
 *   - 프론트는 백엔드 통합 API로만 데이터를 받으며, 학습 진행/로그는 Mock 시뮬레이션이다.
 * 주요 export: DatasetsPage (default)
 * ============================================================================
 */
import { Card, CardBody } from '@/shared/ui/Card';
import { Icon } from '@/shared/ui/Icon';
import { Skeleton } from '@/shared/ui/Skeleton';
import { useDatasetStore } from '../datasets/store';
import { FreshnessBadge } from '../datasets/components/DatasetToolbar';
import { KpiCards } from '../datasets/components/KpiCards';
import { KpiModal } from '../datasets/components/KpiModal';
import { IngestionSection } from '../datasets/components/IngestionSection';
import { DatasetTable } from '../datasets/components/DatasetTable';
import { DatasetDrawer } from '../datasets/components/DatasetDrawer';
import { ClassDistribution } from '../datasets/components/ClassDistribution';
import { TrainingJobs } from '../datasets/components/TrainingJobs';
import { CreateDatasetModal } from '../datasets/components/CreateDatasetModal';
import { UploadModal } from '../datasets/components/UploadModal';
import { CollectModal } from '../datasets/components/CollectModal';
import { AssignIngestModal } from '../datasets/components/AssignIngestModal';
import { TrainingJobModal } from '../datasets/components/TrainingJobModal';
import { FreezeModal } from '../datasets/components/FreezeModal';
import { UnfreezeModal } from '../datasets/components/UnfreezeModal';
import { AugmentModal } from '../datasets/components/AugmentModal';
import { ExportModal } from '../datasets/components/ExportModal';
import { ScenarioPanel } from '../datasets/components/ScenarioPanel';

/** 비차단 경고 배너 */
function Banner({ icon, children }: { icon: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-[var(--amber)]/40 bg-[var(--amber-soft)] px-4 py-2.5 text-[0.84rem] font-medium">
      <Icon name={icon} size={16} className="text-[var(--amber)]" />
      {children}
    </div>
  );
}

/** 전체 장애 (백엔드 API 오프라인) */
function FullError() {
  const refresh = useDatasetStore((s) => s.refresh);
  return (
    <Card>
      <CardBody className="grid min-h-[300px] place-items-center gap-3 text-center">
        <Icon name="wifi-off" size={30} className="text-[var(--red)]" />
        <div className="text-[1.05rem] font-semibold">백엔드 연결에 실패했습니다.</div>
        <p className="text-[0.86rem] text-[var(--fg-muted)]">학습 데이터 관리 데이터를 불러올 수 없습니다. 잠시 후 다시 시도해 주세요.</p>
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
      <Skeleton className="h-[360px]" />
      <div className="grid gap-5 xl:grid-cols-2">
        <Skeleton className="h-[300px]" />
        <Skeleton className="h-[300px]" />
      </div>
    </div>
  );
}

export default function DatasetsPage() {
  const loading = useDatasetStore((s) => s.loading);
  const data = useDatasetStore((s) => s.data);
  const drawerId = useDatasetStore((s) => s.drawerId);
  const toast = useDatasetStore((s) => s.toast);

  const failedJobs = data.trainingJobs.filter((j) => j.status === 'failed').length;
  const gpuHigh = data.gpu.usedPct >= 95;

  return (
    <div className="grid gap-5">
      {/* 설명 문구 + 시스템 연결 상태 */}
      <div className="-mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="break-keep text-[0.85rem] text-[var(--fg-muted)]">AI 학습에 사용되는 데이터셋, 클래스, 품질, 버전 및 학습 작업을 관리합니다.</p>
        <FreshnessBadge />
      </div>

      {!data.ok ? (
        <FullError />
      ) : loading ? (
        <LoadingSkeleton />
      ) : (
        <>
          {/* 부분 경고 배너 */}
          {failedJobs > 0 ? <Banner icon="alert-triangle">학습 작업 {failedJobs}건이 실패했습니다 — 학습 작업 목록에서 원인(로그)을 확인하고 재시작하세요.</Banner> : null}
          {gpuHigh ? <Banner icon="cpu">GPU 자원이 포화 상태입니다 ({data.gpu.usedPct}%) — 신규 학습 작업이 대기열에 쌓일 수 있습니다.</Banner> : null}

          {/* 핵심 현황 카드 6종 */}
          <KpiCards />

          {/* 데이터 수집·업로드 현황 (반입 진입점 — 업로드/수집 → 검수 대기 → 배정) */}
          <IngestionSection />

          {/* 데이터셋 목록 (전폭) */}
          <DatasetTable />

          {/* 데이터 부족·불균형 클래스 */}
          <ClassDistribution />

          {/* 학습 작업 현황 (전폭) */}
          <TrainingJobs />
        </>
      )}

      {/* 드로어 · 모달 · 시나리오 · 토스트 */}
      {drawerId ? <DatasetDrawer /> : null}
      <KpiModal />
      <CreateDatasetModal />
      <UploadModal />
      <CollectModal />
      <AssignIngestModal />
      <TrainingJobModal />
      <FreezeModal />
      <UnfreezeModal />
      <AugmentModal />
      <ExportModal />
      <ScenarioPanel />

      {toast ? (
        <div className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-lg bg-[var(--fg)] px-4 py-2.5 text-[0.84rem] font-medium text-[var(--bg)] shadow-[var(--shadow-md)]">
          {toast}
        </div>
      ) : null}
    </div>
  );
}
