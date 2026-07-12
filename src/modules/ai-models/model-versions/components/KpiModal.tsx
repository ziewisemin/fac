/**
 * ============================================================================
 * 파일: src/modules/ai-models/model-versions/components/KpiModal.tsx
 * 목적: KPI 카드 클릭 시 열리는 모델 목록 모달
 * 설명: 6개 KPI(운영/검증 대기/승인 대기/배포 진행/성능 저하/최근 롤백)별로 해당
 *       모델 목록을 보여준다. 각 목록의 필터 술어는 KPI 파생 술어(KPI_PREDICATE)와
 *       1:1 동일하게 맞춰 목록 행 수 = 카드 숫자가 되도록 한다. 행을 선택하면 모델
 *       상세 드로어가 열린다.
 * 주요 export: KpiModal
 * ============================================================================
 */
import { Modal } from '@/shared/ui/Modal';
import { DataTable } from '@/shared/ui/DataTable';
import { useModelStore } from '../store';
import { KPI_PREDICATE, type KpiKey } from '../mock';
import { modelColumnsCompact } from './ModelTable';

const TITLE: Record<KpiKey, string> = {
  operating: '운영 모델',
  validationPending: '검증 대기 모델',
  approvalPending: '승인 대기 모델',
  deploying: '배포 진행 모델',
  drift: '성능 저하 모델 (드리프트)',
  rollback: '최근 롤백 모델',
};

export function KpiModal() {
  const kpiFilter = useModelStore((s) => s.kpiFilter);
  const models = useModelStore((s) => s.data.models);
  const setKpiFilter = useModelStore((s) => s.setKpiFilter);
  const openModel = useModelStore((s) => s.openModel);

  if (!kpiFilter) return null;
  const close = () => setKpiFilter(null);
  const rows = models.filter(KPI_PREDICATE[kpiFilter]);

  return (
    <Modal open onClose={close} widthClass="w-[1080px]" title={
      <span className="flex items-center gap-2">
        {TITLE[kpiFilter]}
        <span className="tnum rounded-md bg-[var(--surface-2)] px-1.5 py-0.5 text-[0.74rem] font-semibold text-[var(--fg-muted)]">{rows.length}개</span>
      </span>
    }>
      {rows.length ? (
        <div className="-mx-1"><DataTable columns={modelColumnsCompact} rows={rows} align="center" onRowClick={(m) => { close(); openModel(m.id); }} /></div>
      ) : (
        <div className="py-10 text-center text-[0.88rem] text-[var(--fg-muted)]">해당하는 모델이 없습니다.</div>
      )}
      <p className="mt-2 text-[0.72rem] text-[var(--fg-subtle)]">행을 선택하면 모델 상세가 열립니다.</p>
    </Modal>
  );
}
