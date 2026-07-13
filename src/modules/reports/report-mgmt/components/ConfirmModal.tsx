/**
 * ============================================================================
 * 파일: src/modules/reports/report-mgmt/components/ConfirmModal.tsx
 * 목적: 위험 액션 확인 모달 (승인·배포·삭제 등)
 * 설명: store.confirm 상태가 있으면 확인 모달을 띄운다. 되돌리기 어려운 확정·배포
 *       액션은 이 확인을 거친다.
 * 주요 export: ConfirmModal
 * ============================================================================
 */
import { Modal } from '@/shared/ui/Modal';
import { Icon } from '@/shared/ui/Icon';
import { useReportStore } from '../store';

export function ConfirmModal() {
  const confirm = useReportStore((s) => s.confirm);
  const close = useReportStore((s) => s.closeConfirm);
  if (!confirm) return null;
  const tone = confirm.danger ? 'red' : 'accent';
  return (
    <Modal open onClose={close} widthClass="w-[420px]"
      title={<span className="flex items-center gap-2"><Icon name={confirm.danger ? 'alert-octagon' : 'shield-check'} size={16} style={{ color: `var(--${tone === 'accent' ? 'accent' : 'red'})` }} />{confirm.title}</span>}
      footer={<div className="flex justify-end gap-2">
        <button onClick={close} className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-[0.82rem] font-medium hover:bg-[var(--surface-2)]">취소</button>
        <button onClick={() => { confirm.onOk(); close(); }} className="rounded-lg px-3.5 py-2 text-[0.82rem] font-semibold text-[var(--accent-fg)]" style={{ background: confirm.danger ? 'var(--red)' : 'var(--accent)' }}>확인</button>
      </div>}>
      <p className="text-[0.84rem] text-[var(--fg-muted)]">{confirm.desc}</p>
    </Modal>
  );
}
