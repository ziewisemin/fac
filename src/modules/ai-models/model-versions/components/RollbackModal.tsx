/**
 * ============================================================================
 * 파일: src/modules/ai-models/model-versions/components/RollbackModal.tsx
 * 목적: 모델 롤백 요청 확인 모달
 * 설명: 현재 운영 버전과 롤백 대상 버전(이전 버전)을 선택하고, 성능 차이·적용 범위·
 *       롤백 사유·승인자를 입력받아 확인 후 롤백을 요청한다. 제출 시 배포 상태를
 *       '롤백'으로 갱신하고 확인 메시지를 띄운다. Mock 단계에서는 상태만 갱신한다.
 * 주요 export: RollbackModal
 * ============================================================================
 */
import { useEffect, useState } from 'react';
import { Modal } from '@/shared/ui/Modal';
import { useModelStore } from '../store';
import { fmtMetric } from '../mock';

const APPROVERS = ['이비전 (AI팀장)', '박모델 (모델 검증 책임)', '정검증 (품질 책임)', '최배포 (운영 책임)'];

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] py-2 last:border-0">
      <span className="text-[0.78rem] text-[var(--fg-muted)]">{label}</span>
      <span className="text-[0.82rem] font-medium break-keep text-right">{children}</span>
    </div>
  );
}

export function RollbackModal() {
  const id = useModelStore((s) => s.rollbackModelId);
  const models = useModelStore((s) => s.data.models);
  const close = useModelStore((s) => s.closeRollback);
  const setDeployState = useModelStore((s) => s.setDeployState);
  const notify = useModelStore((s) => s.notify);
  const [target, setTarget] = useState('');
  const [approver, setApprover] = useState('');
  const [reason, setReason] = useState('');

  const m = models.find((x) => x.id === id);
  const targetOptions = m ? m.versions.filter((v) => v.version < m.version).map((v) => v.version) : [];

  useEffect(() => { setTarget(targetOptions.length ? `v${targetOptions[0]}` : ''); setApprover(''); setReason(''); }, [id]);

  if (!id || !m) return null;

  // 대표 지표의 현재 버전 vs 롤백 대상 버전 차이
  const head = m.metrics[0];
  const targetVer = parseInt(target.replace('v', ''), 10);
  const targetSnap = m.versions.find((v) => v.version === targetVer);
  const targetHead = targetSnap?.metrics.find((x) => x.name === head?.name);
  const perfDiff = head && targetHead
    ? `${head.name} ${fmtMetric(head.val, head)} → ${fmtMetric(targetHead.val, head)}`
    : '—';

  const submit = () => {
    setDeployState(m.id, 'rolledback', 'rolledback');
    notify(`${m.label}이(가) ${target}로 롤백 요청되었습니다.`);
    close();
  };

  const input = 'h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[0.86rem] focus:border-[var(--accent)] focus:outline-none';

  return (
    <Modal
      open onClose={close} title="롤백 요청 확인" widthClass="w-[540px]"
      footer={
        <>
          <button onClick={close} className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-[0.84rem] font-medium hover:bg-[var(--surface-2)]">취소</button>
          <button onClick={submit} disabled={!target} className="rounded-lg px-3.5 py-2 text-[0.84rem] font-semibold text-[var(--accent-fg)] disabled:opacity-40" style={{ background: 'var(--accent)' }}>롤백 요청</button>
        </>
      }
    >
      <div className="grid gap-3.5">
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1">
          <Row label="현재 운영 버전"><span className="tnum">{m.fullId}</span></Row>
          <Row label="성능 차이 (대표 지표)"><span className="tnum">{perfDiff}</span></Row>
          <Row label="적용 범위">{m.deploy.scope}</Row>
        </div>
        <div className="grid gap-3.5 sm:grid-cols-2">
          <label className="grid gap-1.5">
            <span className="text-[0.78rem] font-medium text-[var(--fg-muted)]">롤백 대상 버전</span>
            <select value={target} onChange={(e) => setTarget(e.target.value)} className={input}>
              {targetOptions.length === 0 ? <option value="">이전 버전 없음</option> : null}
              {targetOptions.map((v) => <option key={v} value={`v${v}`}>v{v}</option>)}
            </select>
          </label>
          <label className="grid gap-1.5">
            <span className="text-[0.78rem] font-medium text-[var(--fg-muted)]">승인자</span>
            <select value={approver} onChange={(e) => setApprover(e.target.value)} className={input}>
              <option value="">선택</option>
              {APPROVERS.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          </label>
          <label className="grid gap-1.5 sm:col-span-2">
            <span className="text-[0.78rem] font-medium text-[var(--fg-muted)]">롤백 사유</span>
            <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2} className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[0.86rem] focus:border-[var(--accent)] focus:outline-none" />
          </label>
        </div>
      </div>
    </Modal>
  );
}
