/**
 * ============================================================================
 * 파일: src/modules/command-center/event-inbox/components/ActionModals.tsx
 * 목적: 이벤트 조치 모달 (담당 배정·작업 지시·오탐 기각·조치 요청)
 * 설명: store.modal 상태에 따라 하나의 컴포넌트가 4종 모달을 렌더한다. 단건/일괄
 *       공통으로 동작하며, 대상 건수를 표기한다. 조치 요청은 설비 정지·재선별·라인
 *       점검 등 승인 기반 요청 프리셋을 제공하며 프론트가 장치를 직접 제어하지 않는다.
 * 주요 export: ActionModals
 * ============================================================================
 */
import { useState } from 'react';
import { Modal } from '@/shared/ui/Modal';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { useInboxStore } from '../store';

const WORKORDER_PRESETS = ['정비 점검', '현장 확인', '재선별', '청소·정돈', '부품 교체'];
const DISMISS_PRESETS = ['오탐(조명·그림자)', '중복 이벤트', '정상 범위', '테스트·훈련'];
const ACTION_PRESETS = ['설비 일시 정지 요청', '재선별 요청', '라인 점검 요청', '알림 재발송', '상위 보고(에스컬레이션)'];

/** 대상 건수 배지 */
function TargetInfo({ count }: { count: number }) {
  return (
    <div className="flex items-center gap-1.5 rounded-lg bg-[var(--surface-2)] px-3 py-2 text-[0.8rem] text-[var(--fg-muted)]">
      <Icon name="inbox" size={14} />대상 <span className="font-semibold text-[var(--fg)]">{count}건</span>
    </div>
  );
}

/** 프리셋 칩 목록 */
function Presets({ items, value, onPick }: { items: string[]; value: string; onPick: (v: string) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((it) => (
        <button
          key={it}
          onClick={() => onPick(it)}
          className={cn('rounded-lg border px-2.5 py-1 text-[0.78rem] font-medium transition-colors', value === it ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]' : 'border-[var(--border)] text-[var(--fg-muted)] hover:bg-[var(--surface-2)]')}
        >
          {it}
        </button>
      ))}
    </div>
  );
}

function FooterBtns({ onCancel, onConfirm, confirmLabel, accent = true }: { onCancel: () => void; onConfirm: () => void; confirmLabel: string; accent?: boolean }) {
  return (
    <div className="flex justify-end gap-2">
      <button onClick={onCancel} className="rounded-lg border border-[var(--border)] px-3 py-2 text-[0.82rem] font-medium hover:bg-[var(--surface-2)]">취소</button>
      <button
        onClick={onConfirm}
        style={accent ? { background: 'var(--accent)', color: 'var(--accent-fg)' } : { background: 'var(--fg)', color: 'var(--bg)' }}
        className="rounded-lg px-3.5 py-2 text-[0.82rem] font-semibold"
      >
        {confirmLabel}
      </button>
    </div>
  );
}

export function ActionModals() {
  const modal = useInboxStore((s) => s.modal);
  const close = useInboxStore((s) => s.closeModal);
  const assignees = useInboxStore((s) => s.data.assignees);
  const assign = useInboxStore((s) => s.assign);
  const createWorkOrder = useInboxStore((s) => s.createWorkOrder);
  const dismiss = useInboxStore((s) => s.dismiss);
  const requestAction = useInboxStore((s) => s.requestAction);
  const notify = useInboxStore((s) => s.notify);

  const [assignee, setAssignee] = useState(assignees[0]);
  const [woNote, setWoNote] = useState(WORKORDER_PRESETS[0]);
  const [reason, setReason] = useState(DISMISS_PRESETS[0]);
  const [action, setAction] = useState(ACTION_PRESETS[0]);

  if (!modal) return null;
  const ids = modal.ids;
  const n = ids.length;

  if (modal.kind === 'assign') {
    return (
      <Modal open onClose={close} widthClass="w-[440px]" title={<span className="flex items-center gap-2"><Icon name="user" size={16} />담당자 배정</span>}
        footer={<FooterBtns onCancel={close} onConfirm={() => { assign(ids, assignee); notify(`${assignee} 담당으로 배정했습니다.`); }} confirmLabel="배정" />}>
        <div className="grid gap-3">
          <TargetInfo count={n} />
          <div className="grid gap-1.5">
            <span className="text-[0.78rem] font-medium text-[var(--fg-muted)]">담당자 선택</span>
            <div className="flex flex-wrap gap-1.5">
              {assignees.map((a) => (
                <button key={a} onClick={() => setAssignee(a)} className={cn('rounded-lg border px-2.5 py-1.5 text-[0.8rem] font-medium transition-colors', assignee === a ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]' : 'border-[var(--border)] text-[var(--fg-muted)] hover:bg-[var(--surface-2)]')}>{a}</button>
              ))}
            </div>
          </div>
        </div>
      </Modal>
    );
  }

  if (modal.kind === 'workorder') {
    return (
      <Modal open onClose={close} widthClass="w-[460px]" title={<span className="flex items-center gap-2"><Icon name="clipboard-list" size={16} />작업 지시 발행</span>}
        footer={<FooterBtns onCancel={close} onConfirm={() => { createWorkOrder(ids, woNote); notify(`작업 지시를 발행했습니다. (${n}건)`); }} confirmLabel="작업 지시 발행" />}>
        <div className="grid gap-3">
          <TargetInfo count={n} />
          <div className="grid gap-1.5">
            <span className="text-[0.78rem] font-medium text-[var(--fg-muted)]">작업 유형</span>
            <Presets items={WORKORDER_PRESETS} value={woNote} onPick={setWoNote} />
          </div>
          <input value={woNote} onChange={(e) => setWoNote(e.target.value)} placeholder="작업 내용" className="h-9 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[0.82rem] outline-none focus-visible:border-[var(--border-strong)]" />
          <p className="flex items-center gap-1.5 text-[0.72rem] text-[var(--fg-subtle)]"><Icon name="info" size={12} />작업 지시 관리 모듈로 전달되어 진행 상태가 추적됩니다.</p>
        </div>
      </Modal>
    );
  }

  if (modal.kind === 'dismiss') {
    return (
      <Modal open onClose={close} widthClass="w-[440px]" title={<span className="flex items-center gap-2"><Icon name="x-circle" size={16} />오탐·기각 처리</span>}
        footer={<FooterBtns accent={false} onCancel={close} onConfirm={() => { dismiss(ids, reason); notify(`오탐·기각 처리했습니다. (${n}건)`); }} confirmLabel="기각" />}>
        <div className="grid gap-3">
          <TargetInfo count={n} />
          <div className="grid gap-1.5">
            <span className="text-[0.78rem] font-medium text-[var(--fg-muted)]">기각 사유</span>
            <Presets items={DISMISS_PRESETS} value={reason} onPick={setReason} />
          </div>
          <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="사유" className="h-9 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[0.82rem] outline-none focus-visible:border-[var(--border-strong)]" />
          <p className="flex items-center gap-1.5 text-[0.72rem] text-[var(--fg-subtle)]"><Icon name="info" size={12} />오탐은 라벨 검토·재학습 데이터로 반영될 수 있습니다.</p>
        </div>
      </Modal>
    );
  }

  // action
  return (
    <Modal open onClose={close} widthClass="w-[460px]" title={<span className="flex items-center gap-2"><Icon name="send" size={16} />조치 요청</span>}
      footer={<FooterBtns onCancel={close} onConfirm={() => { requestAction(ids, action); notify('조치를 요청했습니다. 승인 대기 상태입니다.'); }} confirmLabel="요청 (승인 대기)" />}>
      <div className="grid gap-3">
        <TargetInfo count={n} />
        <div className="grid gap-1.5">
          <span className="text-[0.78rem] font-medium text-[var(--fg-muted)]">요청 유형</span>
          <div className="grid gap-1.5">
            {ACTION_PRESETS.map((a) => (
              <button key={a} onClick={() => setAction(a)} className={cn('flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-[0.82rem] font-medium transition-colors', action === a ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]' : 'border-[var(--border)] text-[var(--fg-muted)] hover:bg-[var(--surface-2)]')}>
                <span className={cn('grid h-4 w-4 place-items-center rounded-full border', action === a ? 'border-[var(--accent)]' : 'border-[var(--border-strong)]')}>{action === a ? <span className="h-2 w-2 rounded-full bg-[var(--accent)]" /> : null}</span>
                {a}
              </button>
            ))}
          </div>
        </div>
        <p className="flex items-center gap-1.5 text-[0.72rem] text-[var(--fg-subtle)]"><Icon name="shield" size={12} />장치 제어는 승인 기반 요청으로만 전달되며 프론트가 직접 제어하지 않습니다.</p>
      </div>
    </Modal>
  );
}
