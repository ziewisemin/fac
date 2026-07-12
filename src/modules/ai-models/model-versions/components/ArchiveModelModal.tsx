/**
 * ============================================================================
 * 파일: src/modules/ai-models/model-versions/components/ArchiveModelModal.tsx
 * 목적: 모델 제거(보관·폐기) 모달 (승인 기반)
 * 설명: 모델 버전을 레지스트리에서 제거한다. 보관(아티팩트·이력 보존 후 목록 제외)과
 *       폐기(완전 제거)를 선택하고, 사유·승인자·재확인을 거쳐야 실행된다. 현재 운영 중
 *       (배포 완료)인 모델은 롤백·대체 후 제거하도록 경고한다. Mock 단계에서는 목록에서
 *       제거하고 토스트로 안내한다.
 * 주요 export: ArchiveModelModal
 * ============================================================================
 */
import { useEffect, useState } from 'react';
import { Modal } from '@/shared/ui/Modal';
import { Icon } from '@/shared/ui/Icon';
import { useModelStore } from '../store';
import { isOperating } from '../mock';

const APPROVERS = ['정품질 (품질팀 팀장)', '김비전 (AI 담당)', '시스템 관리자'];

export function ArchiveModelModal() {
  const id = useModelStore((s) => s.archiveModelId);
  const close = useModelStore((s) => s.closeArchive);
  const models = useModelStore((s) => s.data.models);
  const removeModel = useModelStore((s) => s.removeModel);
  const notify = useModelStore((s) => s.notify);
  const [mode, setMode] = useState<'archive' | 'discard'>('archive');
  const [reason, setReason] = useState('');
  const [approver, setApprover] = useState('');
  const [ack, setAck] = useState(false);

  const m = models.find((x) => x.id === id);
  useEffect(() => { setMode('archive'); setReason(''); setApprover(''); setAck(false); }, [id]);
  if (!m) return null;
  const operating = isOperating(m);

  const submit = () => {
    removeModel(m.id);
    notify(`${m.label} v${m.version}을(를) ${mode === 'archive' ? '보관' : '폐기'} 처리했습니다. (Mock)`);
    close();
  };
  const canSubmit = reason.trim().length > 0 && approver && ack && !operating;
  const input = 'h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[0.86rem] focus:border-[var(--accent)] focus:outline-none';

  return (
    <Modal
      open onClose={close} title={<span className="flex items-center gap-2"><Icon name="trash-2" size={16} />모델 제거</span>} widthClass="w-[560px]"
      footer={
        <>
          <button onClick={close} className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-[0.84rem] font-medium hover:bg-[var(--surface-2)]">취소</button>
          <button onClick={submit} disabled={!canSubmit} className="rounded-lg px-3.5 py-2 text-[0.84rem] font-semibold text-white disabled:opacity-40" style={{ background: 'var(--red)' }}>{mode === 'archive' ? '보관' : '폐기'}</button>
        </>
      }
    >
      <div className="grid gap-3.5">
        <div className="grid grid-cols-2 gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-[0.82rem]">
          <div className="grid gap-0.5"><span className="text-[0.72rem] text-[var(--fg-subtle)]">모델</span><span className="font-medium">{m.label} v{m.version}</span></div>
          <div className="grid gap-0.5"><span className="text-[0.72rem] text-[var(--fg-subtle)]">전체 ID</span><span className="tnum font-medium">{m.fullId}</span></div>
        </div>

        {operating ? (
          <div className="flex items-start gap-2 rounded-lg border border-[var(--red)]/40 bg-[var(--red-soft)] px-3 py-2 text-[0.78rem] text-[var(--red)]">
            <Icon name="alert-triangle" size={14} className="mt-0.5 shrink-0" />
            <span><b>현재 운영 중(배포 완료)</b>인 모델입니다. 롤백하거나 다른 버전으로 대체한 뒤 제거하세요.</span>
          </div>
        ) : null}

        <div className="grid gap-1.5">
          <span className="text-[0.78rem] font-medium text-[var(--fg-muted)]">제거 방식</span>
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => setMode('archive')} className={`grid gap-0.5 rounded-lg border px-3 py-2 text-left transition-colors ${mode === 'archive' ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : 'border-[var(--border)] hover:bg-[var(--surface-2)]'}`}>
              <span className="text-[0.82rem] font-semibold" style={{ color: mode === 'archive' ? 'var(--accent)' : undefined }}>보관</span>
              <span className="text-[0.7rem] text-[var(--fg-muted)]">아티팩트·이력 보존, 목록에서 제외</span>
            </button>
            <button onClick={() => setMode('discard')} className={`grid gap-0.5 rounded-lg border px-3 py-2 text-left transition-colors ${mode === 'discard' ? 'border-[var(--red)] bg-[var(--red-soft)]' : 'border-[var(--border)] hover:bg-[var(--surface-2)]'}`}>
              <span className="text-[0.82rem] font-semibold" style={{ color: mode === 'discard' ? 'var(--red)' : undefined }}>폐기</span>
              <span className="text-[0.7rem] text-[var(--fg-muted)]">아티팩트까지 완전 제거</span>
            </button>
          </div>
        </div>

        <label className="grid gap-1.5">
          <span className="text-[0.78rem] font-medium text-[var(--fg-muted)]">제거 사유 <span className="text-[var(--red)]">*</span></span>
          <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2} placeholder="예: 신규 버전으로 대체되어 미사용" className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[0.86rem] focus:border-[var(--accent)] focus:outline-none" />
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
          <span>이 버전을 레지스트리에서 제거하며, {mode === 'discard' ? '아티팩트까지 복구할 수 없음' : '보관 후 목록에서 제외됨'}을 확인합니다.</span>
        </label>
      </div>
    </Modal>
  );
}
