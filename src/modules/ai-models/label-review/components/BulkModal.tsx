/**
 * ============================================================================
 * 파일: src/modules/ai-models/label-review/components/BulkModal.tsx
 * 목적: 일괄 검토 모달 (동일 유형·카메라·모델·클래스 일괄 처리)
 * 설명: 선택한 검토 항목을 한 번에 처리한다. 위험한 일괄 변경이므로 대상 요약(구분·
 *       카메라·모델 버전·클래스 분포)과 처리 방식을 명시하고, 확인 체크박스를 통과해야
 *       실행된다. 확정 시 items 상태를 일괄 갱신한다.
 * 주요 export: BulkModal
 * ============================================================================
 */
import { useEffect, useMemo, useState } from 'react';
import { Modal } from '@/shared/ui/Modal';
import { Icon } from '@/shared/ui/Icon';
import { useReviewStore } from '../store';
import { CLASS, KIND, MODEL, type ReviewItem, type DetClass } from '../mock';

type BulkAction = 'confirmFp' | 'approve' | 'hold' | 'freeze';
const ACTIONS: { id: BulkAction; label: string; desc: string }[] = [
  { id: 'confirmFp', label: '오탐 일괄 확정', desc: '실제 클래스를 정상으로 확정하고 검토 완료 처리' },
  { id: 'approve', label: 'AI 판정 일괄 승인', desc: 'AI 예측 클래스를 실제 클래스로 확정하고 검토 완료' },
  { id: 'hold', label: '일괄 보류', desc: '추가 확인이 필요한 항목으로 보류 처리' },
  { id: 'freeze', label: '동결 검증셋 후보 등록', desc: '재발 차단용 고정 검증셋 후보로 표시' },
];

function dist(items: ReviewItem[], key: (i: ReviewItem) => string): [string, number][] {
  const m = new Map<string, number>();
  items.forEach((i) => m.set(key(i), (m.get(key(i)) ?? 0) + 1));
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}

export function BulkModal() {
  const bulk = useReviewStore((s) => s.bulk);
  const close = useReviewStore((s) => s.closeBulk);
  const allItems = useReviewStore((s) => s.data.items);
  const updateItem = useReviewStore((s) => s.updateItem);
  const completeReview = useReviewStore((s) => s.completeReview);
  const clearSelect = useReviewStore((s) => s.clearSelect);
  const notify = useReviewStore((s) => s.notify);

  const [action, setAction] = useState<BulkAction>('confirmFp');
  const [confirmed, setConfirmed] = useState(false);

  useEffect(() => { if (bulk) { setAction('confirmFp'); setConfirmed(false); } }, [bulk]);

  const targets = useMemo(() => (bulk ? allItems.filter((i) => bulk.ids.includes(i.id)) : []), [bulk, allItems]);
  if (!bulk) return null;
  const count = targets.length;

  const run = () => {
    targets.forEach((i) => {
      if (action === 'confirmFp') completeReview(i.id, 'normal', 'AI 오탐 일괄 확정');
      else if (action === 'approve') completeReview(i.id, i.aiVerdict, 'AI 판정 일괄 승인');
      else if (action === 'hold') updateItem(i.id, { status: 'hold' });
      else if (action === 'freeze') updateItem(i.id, { freezeCandidate: true });
    });
    notify(`${count}건 ${ACTIONS.find((a) => a.id === action)!.label} 완료`);
    clearSelect();
    close();
  };

  const kindDist = dist(targets, (i) => KIND[i.kind].label);
  const camDist = dist(targets, (i) => i.camera);
  const modelDist = dist(targets, (i) => MODEL[i.modelKey].version);
  const clsDist = dist(targets, (i) => CLASS[(i.kind === 'fn' ? i.classLabel : i.aiVerdict) as DetClass].label);

  const Chips = ({ label, data }: { label: string; data: [string, number][] }) => (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="w-20 shrink-0 text-[0.72rem] font-semibold text-[var(--fg-muted)]">{label}</span>
      {data.slice(0, 5).map(([k, n]) => (
        <span key={k} className="tnum inline-flex items-center gap-1 rounded-md bg-[var(--surface-2)] px-1.5 py-0.5 text-[0.72rem]">{k}<span className="font-semibold">{n}</span></span>
      ))}
    </div>
  );

  return (
    <Modal
      open onClose={close} widthClass="w-[560px]"
      title={<span className="flex items-center gap-2"><Icon name="list-checks" size={16} />일괄 검토</span>}
      footer={
        <>
          <button onClick={close} className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-[0.84rem] font-medium hover:bg-[var(--surface-2)]">취소</button>
          <button onClick={run} disabled={!confirmed} className="rounded-lg px-3.5 py-2 text-[0.84rem] font-semibold text-[var(--accent-fg)] disabled:opacity-40" style={{ background: 'var(--accent)' }}>일괄 실행 ({count})</button>
        </>
      }
    >
      <div className="grid gap-3">
        <div className="flex items-start gap-2 rounded-lg border border-[var(--amber)]/40 bg-[var(--amber-soft)] px-3 py-2 text-[0.8rem]">
          <Icon name="alert-triangle" size={15} className="mt-0.5 shrink-0 text-[var(--amber)]" />
          <span className="break-keep"><b className="tnum">{count}건</b>을 한 번에 변경합니다. 위험한 일괄 변경이므로 대상 분포를 확인한 뒤 아래 확인란을 체크해야 실행됩니다.</span>
        </div>

        <div className="grid gap-1.5 rounded-lg border border-[var(--border)] p-3">
          <Chips label="구분" data={kindDist} />
          <Chips label="카메라" data={camDist} />
          <Chips label="모델 버전" data={modelDist} />
          <Chips label="클래스" data={clsDist} />
        </div>

        <div>
          <label className="mb-1 block text-[0.76rem] font-semibold">처리 방식</label>
          <div className="grid gap-1.5">
            {ACTIONS.map((a) => (
              <button
                key={a.id}
                onClick={() => setAction(a.id)}
                className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-left text-[0.8rem] transition-colors ${action === a.id ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : 'border-[var(--border)] hover:bg-[var(--surface-2)]'}`}
              >
                <Icon name={action === a.id ? 'check-circle' : 'square-dashed'} size={15} className={`mt-0.5 shrink-0 ${action === a.id ? 'text-[var(--accent)]' : 'text-[var(--fg-subtle)]'}`} />
                <span><span className="font-semibold">{a.label}</span><br /><span className="text-[0.74rem] text-[var(--fg-muted)]">{a.desc}</span></span>
              </button>
            ))}
          </div>
        </div>

        <label className="flex items-center gap-2 text-[0.8rem] font-medium">
          <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} className="h-4 w-4 accent-[var(--accent)]" />
          대상 {count}건에 대한 일괄 변경을 확인했습니다.
        </label>
      </div>
    </Modal>
  );
}
