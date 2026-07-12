/**
 * ============================================================================
 * 파일: src/modules/ai-models/pages/LabelQueuePage.tsx
 * 목적: 오탐 검토·라벨링 페이지 (AI 판정 오류를 검토·수정해 모델 개선용 학습
 *       데이터로 관리)
 * 설명:
 *   - 업무 흐름: 검토 대기 확인 → 담당자 배정 → 이미지/영상 검토(워크스페이스) →
 *     1클릭 라벨링·라벨 수정 → 검토 완료 → 재학습 후보/동결 검증셋 반영.
 *   - 정보 우선순위: 핵심 현황(6종) → 검토 큐 → 반복 오탐 분석 순.
 *   - 전체 장애(백엔드 오프라인)와 정상/빈 데이터를 구분한다.
 *   - Mock 시나리오로 오탐 급증·미탐 대기·긴급·미지정·재발률 급등·특정 카메라/모델
 *     오탐·대량 일괄·빈 데이터·장애 상태를 검증한다.
 *   - 프론트는 백엔드 통합 API로만 데이터를 받으며, 재학습·검증셋 반영은 "학습 데이터
 *     관리"로 요청을 이관한다.
 * 주요 export: LabelQueuePage (default)
 * ============================================================================
 */
import { Card, CardBody } from '@/shared/ui/Card';
import { Icon } from '@/shared/ui/Icon';
import { Skeleton } from '@/shared/ui/Skeleton';
import { useReviewStore } from '../label-review/store';
import { FreshnessBadge } from '../label-review/components/ReviewToolbar';
import { KpiCards } from '../label-review/components/KpiCards';
import { KpiModal } from '../label-review/components/KpiModal';
import { ReviewQueue } from '../label-review/components/ReviewQueue';
import { Workspace } from '../label-review/components/Workspace';
import { AssignModal } from '../label-review/components/AssignModal';
import { BulkModal } from '../label-review/components/BulkModal';
import { RepeatAnalysis, RepeatModal } from '../label-review/components/RepeatAnalysis';
import { RetrainCandidateModal } from '../label-review/components/RetrainCandidateModal';
import { RetrainBoard } from '../label-review/components/RetrainBoard';
import { RetrainBatchModal } from '../label-review/components/RetrainBatchModal';
import { FpLearningAnalysis } from '../label-review/components/FpLearningAnalysis';
import { ModelImprovement } from '../label-review/components/ModelImprovement';
import { ScenarioPanel } from '../label-review/components/ScenarioPanel';

/** 전체 장애 (백엔드 API 오프라인) */
function FullError() {
  const refresh = useReviewStore((s) => s.refresh);
  return (
    <Card>
      <CardBody className="grid min-h-[300px] place-items-center gap-3 text-center">
        <Icon name="wifi-off" size={30} className="text-[var(--red)]" />
        <div className="text-[1.05rem] font-semibold">백엔드 연결에 실패했습니다.</div>
        <p className="text-[0.86rem] text-[var(--fg-muted)]">오탐 검토·라벨링 데이터를 불러올 수 없습니다. 잠시 후 다시 시도해 주세요.</p>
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
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-[112px]" />)}
      </div>
      <Skeleton className="h-[420px]" />
      <Skeleton className="h-[300px]" />
    </div>
  );
}

export default function LabelQueuePage() {
  const loading = useReviewStore((s) => s.loading);
  const data = useReviewStore((s) => s.data);
  const workspaceId = useReviewStore((s) => s.workspaceId);
  const toast = useReviewStore((s) => s.toast);

  return (
    <div className="grid gap-5">
      {/* 설명 문구 + 저장소 연결 상태 */}
      <div className="-mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="break-keep text-[0.85rem] text-[var(--fg-muted)]">AI 판정 오류를 검토하고 라벨을 수정해 모델 개선용 학습 데이터로 관리합니다.</p>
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

          {/* 검토 큐 (전폭) */}
          <ReviewQueue />

          {/* 재학습 기여 현황 (오탐 학습 루프 — 검토·수정 오탐 → 재학습 데이터) */}
          <RetrainBoard />

          {/* 오탐 원인·재학습 분석 + 반복 오탐 분석 (무엇을·어디를 재학습할지) */}
          <div className="grid gap-5 xl:grid-cols-2">
            <FpLearningAnalysis />
            <RepeatAnalysis />
          </div>

          {/* 오탐 학습 개선 추적 (재학습 전/후 오탐률) */}
          <ModelImprovement />
        </>
      )}

      {/* 워크스페이스 · 모달 · 시나리오 · 토스트 */}
      {workspaceId ? <Workspace /> : null}
      <KpiModal />
      <AssignModal />
      <BulkModal />
      <RepeatModal />
      <RetrainCandidateModal />
      <RetrainBatchModal />
      <ScenarioPanel />

      {toast ? (
        <div className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-lg bg-[var(--fg)] px-4 py-2.5 text-[0.84rem] font-medium text-[var(--bg)] shadow-[var(--shadow-md)]">
          {toast}
        </div>
      ) : null}
    </div>
  );
}
