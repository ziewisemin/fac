/**
 * ============================================================================
 * 파일: src/modules/ai-models/label-review/components/AssignModal.tsx
 * 목적: 담당자 배정 모달
 * 설명: 선택한 검토 항목에 담당자·우선순위·기한을 지정한다. 건수와 대상 요약을
 *       보여주고, 확정 시 items의 담당자·우선순위·상태(신규→담당자 배정)를 갱신한다.
 * 주요 export: AssignModal
 * ============================================================================
 */
import { useEffect, useState } from 'react';
import { Modal } from '@/shared/ui/Modal';
import { Icon } from '@/shared/ui/Icon';
import { useReviewStore } from '../store';
import { PRIORITY, type Priority } from '../mock';

const REVIEWERS = ['김검토', '이품질', '박안전', '최환경', '정라벨'];

export function AssignModal() {
  const assign = useReviewStore((s) => s.assign);
  const close = useReviewStore((s) => s.closeAssign);
  const assignItems = useReviewStore((s) => s.assignItems);
  const clearSelect = useReviewStore((s) => s.clearSelect);
  const notify = useReviewStore((s) => s.notify);

  const [reviewer, setReviewer] = useState(REVIEWERS[0]);
  const [priority, setPriority] = useState<Priority>('high');
  const [due, setDue] = useState('2026-07-12');

  useEffect(() => {
    if (assign) { setReviewer(REVIEWERS[0]); setPriority('high'); setDue('2026-07-12'); }
  }, [assign]);

  if (!assign) return null;
  const count = assign.ids.length;

  const confirm = () => {
    assignItems(assign.ids, reviewer, priority);
    notify(`${count}건을 ${reviewer}에게 배정 (${PRIORITY[priority].label}·기한 ${due})`);
    clearSelect();
    close();
  };

  const field = 'w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2 text-[0.82rem] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/40';

  return (
    <Modal
      open onClose={close} widthClass="w-[440px]"
      title={<span className="flex items-center gap-2"><Icon name="user" size={16} />담당자 배정</span>}
      footer={
        <>
          <button onClick={close} className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-[0.84rem] font-medium hover:bg-[var(--surface-2)]">취소</button>
          <button onClick={confirm} className="rounded-lg px-3.5 py-2 text-[0.84rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>배정</button>
        </>
      }
    >
      <div className="grid gap-3">
        <div className="rounded-lg bg-[var(--surface-2)] px-3 py-2 text-[0.8rem]">
          대상 <span className="tnum font-semibold text-[var(--fg)]">{count}건</span>에 담당자와 우선순위·기한을 지정합니다.
        </div>
        <div>
          <label className="mb-1 block text-[0.76rem] font-semibold">담당자</label>
          <select value={reviewer} onChange={(e) => setReviewer(e.target.value)} className={field}>
            {REVIEWERS.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-[0.76rem] font-semibold">우선순위</label>
          <select value={priority} onChange={(e) => setPriority(e.target.value as Priority)} className={field}>
            {Object.entries(PRIORITY).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-[0.76rem] font-semibold">기한</label>
          <input type="date" value={due} onChange={(e) => setDue(e.target.value)} className={field} />
        </div>
      </div>
    </Modal>
  );
}
