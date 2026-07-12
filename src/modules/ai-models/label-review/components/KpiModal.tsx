/**
 * ============================================================================
 * 파일: src/modules/ai-models/label-review/components/KpiModal.tsx
 * 목적: KPI 카드 클릭 시 열리는 상세 목록 모달
 * 설명: ①오탐 대기 ②미탐 대기 ③긴급 검토 ④담당자 미지정 ⑤동결 검증셋 후보 목록을
 *       보여준다. 각 목록의 필터 술어는 KPI 파생 술어(deriveKpi)와 1:1 동일하게 맞춰,
 *       목록 행 수 = 카드 숫자가 되도록 한다. (⑥주간 재발률은 반복 오탐 분석 모달로
 *       연결하므로 여기서 다루지 않는다.) 행을 선택하면 검토 워크스페이스가 열린다.
 * 주요 export: KpiModal
 * ============================================================================
 */
import type { ReactNode } from 'react';
import { Modal } from '@/shared/ui/Modal';
import { DataTable } from '@/shared/ui/DataTable';
import { useReviewStore, type KpiFilter } from '../store';
import { OPEN_STATUS, type ReviewItem } from '../mock';
import { queueColumnsCompact } from './ReviewQueue';

function Empty({ text }: { text: string }) {
  return <div className="py-10 text-center text-[0.88rem] text-[var(--fg-muted)]">{text}</div>;
}

const META: Record<NonNullable<KpiFilter>, { title: string; predicate: (i: ReviewItem) => boolean }> = {
  fpPending: { title: '오탐 검토 대기', predicate: (i) => OPEN_STATUS.includes(i.status) && i.kind === 'fp' },
  fnPending: { title: '미탐 검토 대기', predicate: (i) => OPEN_STATUS.includes(i.status) && i.kind === 'fn' },
  urgent: { title: '긴급 검토', predicate: (i) => OPEN_STATUS.includes(i.status) && i.priority === 'urgent' },
  unassigned: { title: '담당자 미지정', predicate: (i) => OPEN_STATUS.includes(i.status) && !i.assignee },
  freeze: { title: '동결 검증셋 후보', predicate: (i) => i.freezeCandidate },
};

export function KpiModal() {
  const kpiFilter = useReviewStore((s) => s.kpiFilter);
  const setKpiFilter = useReviewStore((s) => s.setKpiFilter);
  const items = useReviewStore((s) => s.data.items);
  const openWorkspace = useReviewStore((s) => s.openWorkspace);
  const openAssign = useReviewStore((s) => s.openAssign);
  const openRetrain = useReviewStore((s) => s.openRetrain);

  if (!kpiFilter) return null;
  const close = () => setKpiFilter(null);
  const meta = META[kpiFilter];
  const rows = items.filter(meta.predicate);
  const ids = rows.map((r) => r.id);

  const title: ReactNode = (
    <span className="flex items-center gap-2">
      {meta.title}
      <span className="tnum rounded-md bg-[var(--surface-2)] px-1.5 py-0.5 text-[0.74rem] font-semibold text-[var(--fg-muted)]">{rows.length}건</span>
    </span>
  );

  // 목록 성격에 맞는 후속 액션 (담당자 미지정 → 배정 / 동결 후보 → 검증셋 반영)
  const footer = rows.length > 0 && (kpiFilter === 'unassigned' || kpiFilter === 'freeze') ? (
    kpiFilter === 'unassigned' ? (
      <button onClick={() => { close(); openAssign(ids); }} className="rounded-lg px-3.5 py-2 text-[0.84rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>담당자 일괄 배정 ({rows.length})</button>
    ) : (
      <button onClick={() => { close(); openRetrain('freeze', ids); }} className="rounded-lg px-3.5 py-2 text-[0.84rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>동결 검증셋 반영 ({rows.length})</button>
    )
  ) : undefined;

  return (
    <Modal open onClose={close} widthClass="w-[1120px]" title={title} footer={footer}>
      {rows.length ? (
        <div className="-mx-1"><DataTable columns={queueColumnsCompact} rows={rows} align="center" onRowClick={(r) => { close(); openWorkspace(r.id); }} /></div>
      ) : (
        <Empty text="해당하는 검토 항목이 없습니다." />
      )}
      <p className="mt-2 text-[0.72rem] text-[var(--fg-subtle)]">행을 선택하면 검토 워크스페이스가 열립니다.</p>
    </Modal>
  );
}
