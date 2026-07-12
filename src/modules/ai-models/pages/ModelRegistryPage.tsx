/**
 * ============================================================================
 * 파일: src/modules/ai-models/pages/ModelRegistryPage.tsx
 * 목적: 모델 버전 관리 페이지 (AI 모델의 버전·성능·검증·배포·롤백 통합 관리)
 * 설명:
 *   - 업무 흐름: 모델 현황 확인 → 검증·승인 → 배포 요청(확인) → 운영 모니터링 →
 *     성능 저하 감지 → 롤백/재학습. 개발/검증/배포 상태를 분리된 축으로 관리한다.
 *   - 정보 우선순위: 연결 상태 → 핵심 현황(KPI 6종) → 모델 목록 → 상세(드로어) →
 *     배포/롤백/버전 비교(모달) 순.
 *   - 전체 장애(백엔드 오프라인)는 FullError로, 부분 상태(빈 데이터 등)는 목록 empty로
 *     구분한다. 프론트는 AI Core·모델 저장소·추론 서버 통합 API로만 데이터를 받으며,
 *     배포·롤백·승인은 승인 기반 "요청"으로만 처리한다(즉시 배포 금지).
 *   - Mock 시나리오로 정상/검증·승인 대기/배포·롤백/실패/대량·빈/장애 상태를 검증한다.
 * 주요 export: ModelRegistryPage (default)
 * ============================================================================
 */
import { Card, CardBody } from '@/shared/ui/Card';
import { Icon } from '@/shared/ui/Icon';
import { Skeleton } from '@/shared/ui/Skeleton';
import { useModelStore } from '../model-versions/store';
import { FreshnessBadge } from '../model-versions/components/ModelToolbar';
import { KpiCards } from '../model-versions/components/KpiCards';
import { ModelTable } from '../model-versions/components/ModelTable';
import { KpiModal } from '../model-versions/components/KpiModal';
import { ModelDrawer } from '../model-versions/components/ModelDrawer';
import { DeployModal } from '../model-versions/components/DeployModal';
import { RollbackModal } from '../model-versions/components/RollbackModal';
import { CompareModal } from '../model-versions/components/CompareModal';
import { RegisterModelModal } from '../model-versions/components/RegisterModelModal';
import { EditModelModal } from '../model-versions/components/EditModelModal';
import { ArchiveModelModal } from '../model-versions/components/ArchiveModelModal';
import { ExportModelModal } from '../model-versions/components/ExportModelModal';
import { ScenarioPanel } from '../model-versions/components/ScenarioPanel';

/** 전체 장애 (백엔드 API 오프라인) */
function FullError() {
  const refresh = useModelStore((s) => s.refresh);
  return (
    <Card>
      <CardBody className="grid min-h-[300px] place-items-center gap-3 text-center">
        <Icon name="wifi-off" size={30} className="text-[var(--red)]" />
        <div className="text-[1.05rem] font-semibold">백엔드 연결에 실패했습니다.</div>
        <p className="text-[0.86rem] text-[var(--fg-muted)]">모델 버전·배포 데이터를 불러올 수 없습니다. 잠시 후 다시 시도해 주세요.</p>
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
      <Skeleton className="h-[420px]" />
    </div>
  );
}

export default function ModelRegistryPage() {
  const loading = useModelStore((s) => s.loading);
  const data = useModelStore((s) => s.data);
  const drawerModelId = useModelStore((s) => s.drawerModelId);
  const toast = useModelStore((s) => s.toast);

  return (
    <div className="grid gap-5">
      {/* 설명 문구 + 시스템 연결 상태 */}
      <div className="-mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[0.85rem] text-[var(--fg-muted)] break-keep">AI 모델의 버전, 성능, 검증, 배포 및 롤백 상태를 통합 관리합니다.</p>
        <FreshnessBadge />
      </div>

      {!data.ok ? (
        <FullError />
      ) : loading ? (
        <LoadingSkeleton />
      ) : (
        <>
          {/* 핵심 현황 카드 6종 */}
          <KpiCards />

          {/* 모델 목록 (전폭) */}
          <ModelTable />
        </>
      )}

      {/* 드로어 · 모달 · 시나리오 · 토스트 */}
      {drawerModelId ? <ModelDrawer /> : null}
      <KpiModal />
      <DeployModal />
      <RollbackModal />
      <CompareModal />
      <RegisterModelModal />
      <EditModelModal />
      <ArchiveModelModal />
      <ExportModelModal />
      <ScenarioPanel />

      {toast ? (
        <div className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-lg bg-[var(--fg)] px-4 py-2.5 text-[0.84rem] font-medium text-[var(--bg)] shadow-[var(--shadow-md)]">
          {toast}
        </div>
      ) : null}
    </div>
  );
}
