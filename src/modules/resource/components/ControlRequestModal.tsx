/**
 * ============================================================================
 * 파일: src/modules/resource/components/ControlRequestModal.tsx
 * 목적: 장비 제어 요청 모달 (권한·승인·안전 확인 기반 요청 흐름)
 * 설명: 프론트엔드는 선별기·컨베이어·NIR·로봇 등을 직접 제어하지 않는다. 명령 선택 →
 *       대상 확인 → 현재 상태 확인 → 영향 범위 표시 → 사유 입력 → 권한/승인자 확인 →
 *       안전 확인 → 최종 확인 → 백엔드 요청 → 결과 수신 → 감사 이력 기록 흐름으로만
 *       제어를 "요청"한다. Mock 단계에서는 실제 전송 없이 요청 상태(요청 중~승인 대기)
 *       와 감사 이력 안내만 표시한다. (권한 없는 사용자에게는 상위에서 제어 진입을
 *       숨기거나 비활성화한다.)
 * 주요 export: ControlRequestModal
 * ============================================================================
 */
import { useEffect, useState } from 'react';
import { Modal } from '@/shared/ui/Modal';
import { StatusPill } from '@/shared/ui/StatusPill';
import { Icon } from '@/shared/ui/Icon';
import { useRcStore } from '../store';
import { CTRL_STATE } from '../mock';

const COMMANDS = [
  { id: 'pause', label: '일시 중지 요청', impact: '해당 라인 투입·선별이 일시 중지됩니다. 상·하류 처리량에 영향이 있을 수 있습니다.' },
  { id: 'resume', label: '재가동 요청', impact: '중지된 라인이 재가동됩니다. 안전 확인 후 순차 기동됩니다.' },
  { id: 'throughput', label: '처리량 조정 요청', impact: '컨베이어·투입 속도가 조정됩니다. 회수율·품질에 영향이 있을 수 있습니다.' },
  { id: 'robot', label: '로봇 점검 요청', impact: '로봇 선별기가 점검 모드로 전환되며 해당 구역은 수동·보조 선별로 대체됩니다.' },
  { id: 'recipe', label: '선별 기준 변경 요청', impact: 'NIR·Vision 선별 임계값이 변경됩니다. 선별 품질에 직접 영향을 줍니다.' },
];
const APPROVERS = ['이순환 (순환관제 팀장)', '박정비 (설비보전 파트장)', '공장장 (야간 당직)'];

export function ControlRequestModal() {
  const ctrl = useRcStore((s) => s.ctrl);
  const close = useRcStore((s) => s.closeCtrl);
  const devices = useRcStore((s) => s.data.devices);
  const robots = useRcStore((s) => s.data.robots);
  const notify = useRcStore((s) => s.notify);

  const [cmd, setCmd] = useState('pause');
  const [reason, setReason] = useState('');
  const [approver, setApprover] = useState('');
  const [safety, setSafety] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (ctrl) {
      setCmd(ctrl.robotId ? 'robot' : 'pause');
      setReason(''); setApprover(''); setSafety(false); setSubmitted(false);
    }
  }, [ctrl]);

  if (!ctrl) return null;

  const device = ctrl.deviceId ? devices.find((d) => d.id === ctrl.deviceId) : undefined;
  const robot = ctrl.robotId ? robots.find((r) => r.id === ctrl.robotId) : undefined;
  const targetName = device?.name ?? robot?.name ?? ctrl.line ?? '대상 미지정';
  const currentState = device ? device.state : robot ? robot.state : '—';
  const command = COMMANDS.find((c) => c.id === cmd)!;
  const canSubmit = reason.trim().length > 0 && approver && safety;

  const input = 'h-10 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[0.86rem] focus:border-[var(--accent)] focus:outline-none';

  const submit = () => {
    setSubmitted(true);
    notify('제어 요청이 백엔드로 전달되었습니다. 승인 대기 · 감사 이력에 기록됩니다. (Mock)');
  };

  return (
    <Modal
      open onClose={close} widthClass="w-[600px]"
      title={<span className="flex items-center gap-2"><Icon name="sliders-horizontal" size={16} />장비 제어 요청<span className="text-[0.8rem] font-normal text-[var(--fg-muted)]">권한·승인 기반</span></span>}
      footer={
        submitted ? (
          <button onClick={close} className="rounded-lg px-3.5 py-2 text-[0.84rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>확인</button>
        ) : (
          <>
            <button onClick={close} className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-[0.84rem] font-medium hover:bg-[var(--surface-2)]">취소</button>
            <button onClick={submit} disabled={!canSubmit} className="rounded-lg px-3.5 py-2 text-[0.84rem] font-semibold text-[var(--accent-fg)] disabled:opacity-40" style={{ background: 'var(--accent)' }}>백엔드로 요청</button>
          </>
        )
      }
    >
      {submitted ? (
        <div className="grid gap-3">
          <div className="flex items-center gap-2 rounded-xl border border-[var(--amber)]/40 bg-[var(--amber-soft)] px-4 py-3">
            <Icon name="clock" size={18} className="text-[var(--amber)]" />
            <div>
              <div className="flex items-center gap-2 text-[0.88rem] font-semibold">제어 요청 접수 <StatusPill tone={CTRL_STATE.awaitApproval.tone as never}>{CTRL_STATE.awaitApproval.label}</StatusPill></div>
              <div className="mt-0.5 text-[0.78rem] text-[var(--fg-muted)]">{targetName} · {command.label} — 승인자({approver.split(' (')[0]}) 승인 후 백엔드가 실행합니다.</div>
            </div>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5 text-[0.8rem]">
            <div className="mb-1.5 font-semibold">요청 처리 단계</div>
            <ol className="grid gap-1 text-[var(--fg-muted)]">
              <li className="flex items-center gap-1.5"><Icon name="check-circle" size={13} className="text-[var(--green)]" />명령·대상·사유 확인</li>
              <li className="flex items-center gap-1.5"><Icon name="check-circle" size={13} className="text-[var(--green)]" />권한·안전 확인</li>
              <li className="flex items-center gap-1.5"><Icon name="check-circle" size={13} className="text-[var(--green)]" />백엔드 전송 · 감사 이력 기록</li>
              <li className="flex items-center gap-1.5"><Icon name="clock" size={13} className="text-[var(--amber)]" />승인자 승인 대기</li>
              <li className="flex items-center gap-1.5 opacity-50"><Icon name="clock" size={13} />장치 실행 · 결과 수신</li>
            </ol>
          </div>
        </div>
      ) : (
        <div className="grid gap-3.5">
          <label className="grid gap-1.5">
            <span className="text-[0.78rem] font-medium text-[var(--fg-muted)]">명령 선택</span>
            <select value={cmd} onChange={(e) => setCmd(e.target.value)} className={input}>
              {COMMANDS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </label>

          <div className="grid grid-cols-2 gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
            <div className="grid gap-0.5"><span className="text-[0.72rem] text-[var(--fg-subtle)]">대상</span><span className="text-[0.84rem] font-medium">{targetName}</span></div>
            <div className="grid gap-0.5"><span className="text-[0.72rem] text-[var(--fg-subtle)]">현재 상태</span><span className="text-[0.84rem] font-medium">{currentState === '—' ? '—' : currentState}</span></div>
          </div>

          <div className="flex items-start gap-2 rounded-lg border border-[var(--amber)]/40 bg-[var(--amber-soft)] px-3 py-2 text-[0.78rem]">
            <Icon name="alert-triangle" size={14} className="mt-0.5 shrink-0 text-[var(--amber)]" />
            <span><span className="font-semibold">영향 범위:</span> {command.impact}</span>
          </div>

          <label className="grid gap-1.5">
            <span className="text-[0.78rem] font-medium text-[var(--fg-muted)]">요청 사유 <span className="text-[var(--red)]">*</span></span>
            <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2} placeholder="제어 요청 사유를 입력하세요" className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[0.86rem] focus:border-[var(--accent)] focus:outline-none" />
          </label>

          <label className="grid gap-1.5">
            <span className="text-[0.78rem] font-medium text-[var(--fg-muted)]">승인자 <span className="text-[var(--red)]">*</span></span>
            <select value={approver} onChange={(e) => setApprover(e.target.value)} className={input}>
              <option value="">승인자 선택</option>
              {APPROVERS.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </label>

          <label className="flex items-start gap-2 rounded-lg border border-[var(--border)] px-3 py-2.5 text-[0.82rem]">
            <input type="checkbox" checked={safety} onChange={(e) => setSafety(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[var(--accent)]" />
            <span>현장 안전 상태를 확인했으며, 요청 권한이 있음을 확인합니다. (요청은 감사 이력에 기록됩니다.)</span>
          </label>
        </div>
      )}
    </Modal>
  );
}
