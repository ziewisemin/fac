/**
 * ============================================================================
 * 파일: src/modules/ai-models/datasets/components/UnfreezeModal.tsx
 * 목적: 검증셋 동결 해제 모달 (승인 기반)
 * 설명: 동결된 검증셋의 동결을 해제한다. 동결 해제는 학습·평가 재현성에 영향을 주므로
 *       해제 사유·승인자·영향 확인(재확인 체크)을 거쳐야 실행된다. 해제 시 데이터셋
 *       상태가 사용 가능으로 돌아가고 검증셋을 변경할 수 있게 된다. Mock 단계에서는
 *       실제 승인 워크플로우 없이 확인 후 상태만 변경한다.
 * 주요 export: UnfreezeModal
 * ============================================================================
 */
import { useEffect, useState } from 'react';
import { Modal } from '@/shared/ui/Modal';
import { Icon } from '@/shared/ui/Icon';
import { useDatasetStore } from '../store';

const APPROVERS = ['정품질 (품질팀 팀장)', '김비전 (AI 담당)', '시스템 관리자'];

export function UnfreezeModal() {
  const id = useDatasetStore((s) => s.unfreezeId);
  const close = useDatasetStore((s) => s.closeUnfreeze);
  const datasets = useDatasetStore((s) => s.data.datasets);
  const unfreezeDataset = useDatasetStore((s) => s.unfreezeDataset);
  const notify = useDatasetStore((s) => s.notify);
  const [reason, setReason] = useState('');
  const [approver, setApprover] = useState('');
  const [ack, setAck] = useState(false);

  const d = datasets.find((x) => x.id === id);
  useEffect(() => { setReason(''); setApprover(''); setAck(false); }, [id]);
  if (!d) return null;

  const submit = () => {
    unfreezeDataset(d.id);
    notify(`${d.name} 검증셋 동결이 해제되었습니다. (Mock)`);
    close();
  };
  const canSubmit = reason.trim().length > 0 && approver && ack;
  const input = 'h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[0.86rem] focus:border-[var(--accent)] focus:outline-none';

  return (
    <Modal
      open onClose={close} title={<span className="flex items-center gap-2"><Icon name="shield-off" size={16} />검증셋 동결 해제</span>} widthClass="w-[560px]"
      footer={
        <>
          <button onClick={close} className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-[0.84rem] font-medium hover:bg-[var(--surface-2)]">취소</button>
          <button onClick={submit} disabled={!canSubmit} className="rounded-lg px-3.5 py-2 text-[0.84rem] font-semibold text-white disabled:opacity-40" style={{ background: 'var(--amber)' }}>동결 해제</button>
        </>
      }
    >
      <div className="grid gap-3.5">
        <div className="grid grid-cols-2 gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-[0.82rem]">
          <div className="grid gap-0.5"><span className="text-[0.72rem] text-[var(--fg-subtle)]">데이터셋</span><span className="font-medium">{d.name} {d.version}</span></div>
          <div className="grid gap-0.5"><span className="text-[0.72rem] text-[var(--fg-subtle)]">동결 검증셋</span><span className="tnum font-medium">{d.freeze.version} · {d.freeze.samples.toLocaleString('en-US')} 샘플</span></div>
          <div className="grid gap-0.5"><span className="text-[0.72rem] text-[var(--fg-subtle)]">동결일 · 담당</span><span className="font-medium">{d.freeze.frozenAt} · {d.freeze.frozenBy}</span></div>
        </div>
        <div className="flex items-start gap-2 rounded-lg border border-[var(--amber)]/40 bg-[var(--amber-soft)] px-3 py-2 text-[0.78rem]">
          <Icon name="alert-triangle" size={14} className="mt-0.5 shrink-0 text-[var(--amber)]" />
          <span>동결 해제 시 검증셋이 변경될 수 있어 <b>기존 모델 평가와의 재현성·비교 가능성</b>이 깨질 수 있습니다. 사유와 승인이 필요합니다.</span>
        </div>
        <label className="grid gap-1.5">
          <span className="text-[0.78rem] font-medium text-[var(--fg-muted)]">해제 사유 <span className="text-[var(--red)]">*</span></span>
          <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2} placeholder="예: 신규 이상 샘플 추가 반영을 위한 검증셋 재구성" className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[0.86rem] focus:border-[var(--accent)] focus:outline-none" />
        </label>
        <label className="grid gap-1.5">
          <span className="text-[0.78rem] font-medium text-[var(--fg-muted)]">승인자 <span className="text-[var(--red)]">*</span></span>
          <select value={approver} onChange={(e) => setApprover(e.target.value)} className={input}>
            <option value="">승인자 선택</option>
            {APPROVERS.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        </label>
        <label className="flex items-start gap-2 rounded-lg border border-[var(--border)] px-3 py-2.5 text-[0.82rem]">
          <input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[var(--accent)]" />
          <span>검증셋 변경이 모델 평가 재현성에 미치는 영향을 확인했으며, 해제 후 재검증이 필요함을 이해합니다.</span>
        </label>
      </div>
    </Modal>
  );
}
