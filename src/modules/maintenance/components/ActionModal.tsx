/**
 * ============================================================================
 * 파일: src/modules/maintenance/components/ActionModal.tsx
 * 목적: 예지 보전 조치 모달 (담당 배정·작업 지시·정비 일정·관찰·오탐·현장 점검·
 *       정비 완료·메모)
 * 설명: 모달 종류(kind)에 따라 폼을 렌더링하고, 제출 시 설비 상태를 갱신한 뒤
 *       확인 메시지를 띄운다. 정비 완료에는 AI 예측 검증용 항목이 포함된다.
 *       Mock 단계에서는 CMMS/ERP 전송 없이 상태 변경 + 확인 메시지만 처리한다.
 * 주요 export: ActionModal
 * ============================================================================
 */
import { useEffect, useState } from 'react';
import { Modal } from '@/shared/ui/Modal';
import { DateField } from '@/shared/ui/DateField';
import { useMaintStore, type ModalKind } from '../store';
import type { Asset } from '../mock';

const ASSIGNEES = ['김정비', '박보전', '이설비', '정관제', '생산기술팀'];
const PRIORITY = ['긴급', '높음', '보통', '낮음'];
const WORKTYPES = ['현장 점검', '센서 점검', '윤활', '부품 교체', '밸브 점검', '모터 점검', '카메라 점검', 'AI 분석 검토'];

interface FieldDef { key: string; label: string; type: 'select' | 'input' | 'textarea' | 'date' | 'datetime'; options?: string[] }

const CONFIG: Record<ModalKind, { title: string; submit: string; msg: string; fields: FieldDef[] }> = {
  assign: { title: '담당자 배정', submit: '배정', msg: '담당자가 배정되었습니다.', fields: [
    { key: 'assignee', label: '담당자', type: 'select', options: ASSIGNEES },
    { key: 'memo', label: '전달 메모', type: 'textarea' },
  ] },
  workorder: { title: '작업 지시 생성', submit: '작업 지시 발행', msg: '작업 지시가 생성되었습니다.', fields: [
    { key: 'title', label: '작업 제목', type: 'input' },
    { key: 'type', label: '작업 유형', type: 'select', options: WORKTYPES },
    { key: 'priority', label: '우선순위', type: 'select', options: PRIORITY },
    { key: 'assignee', label: '담당자', type: 'select', options: ASSIGNEES },
    { key: 'due', label: '완료 예정일', type: 'date' },
    { key: 'items', label: '점검 항목', type: 'input' },
    { key: 'safety', label: '안전 주의사항', type: 'input' },
    { key: 'content', label: '작업 내용', type: 'textarea' },
  ] },
  schedule: { title: '정비 일정 등록', submit: '일정 등록', msg: '정비 일정이 등록되었습니다.', fields: [
    { key: 'date', label: '확정 정비일', type: 'date' },
    { key: 'type', label: '작업 유형', type: 'select', options: WORKTYPES },
    { key: 'priority', label: '우선순위', type: 'select', options: PRIORITY },
    { key: 'assignee', label: '담당자', type: 'select', options: ASSIGNEES },
  ] },
  observe: { title: '관찰 처리', submit: '관찰 등록', msg: '관찰 상태로 처리되었습니다.', fields: [
    { key: 'reason', label: '관찰 사유', type: 'input' },
    { key: 'next', label: '다음 점검 예정일', type: 'date' },
    { key: 'memo', label: '메모', type: 'textarea' },
  ] },
  falsePositive: { title: '오탐 등록', submit: '오탐 등록', msg: '오탐으로 등록되었습니다.', fields: [
    { key: 'reason', label: '오탐 사유', type: 'input' },
    { key: 'actual', label: '실제 상태', type: 'select', options: ['정상', '이상 있음'] },
    { key: 'reviewer', label: '검토자', type: 'select', options: ASSIGNEES },
    { key: 'memo', label: '메모', type: 'textarea' },
  ] },
  inspect: { title: '현장 점검 요청', submit: '점검 요청', msg: '현장 점검이 요청되었습니다.', fields: [
    { key: 'items', label: '점검 항목', type: 'input' },
    { key: 'priority', label: '우선순위', type: 'select', options: PRIORITY },
    { key: 'assignee', label: '담당자', type: 'select', options: ASSIGNEES },
    { key: 'memo', label: '요청 메모', type: 'textarea' },
  ] },
  complete: { title: '정비 완료 및 결과 기록 (AI 학습 피드백)', submit: '완료 처리', msg: '정비 완료가 기록되었습니다. 결과는 AI 학습 피드백으로 활용됩니다.', fields: [
    { key: 'time', label: '작업 완료 시각', type: 'datetime' },
    { key: 'failure', label: '실제 이상 여부', type: 'select', options: ['이상 확인 (고장 발생)', '이상 확인 (초기 단계)', '예방 정비 (이상 없음)'] },
    { key: 'failureType', label: '실제 고장 유형', type: 'input' },
    { key: 'cause', label: '발견 원인', type: 'input' },
    { key: 'action', label: '수행 조치', type: 'input' },
    { key: 'parts', label: '교체 부품', type: 'input' },
    { key: 'maintTime', label: '정비 시간(분)', type: 'input' },
    { key: 'downTime', label: '설비 정지 시간(분)', type: 'input' },
    { key: 'aiHit', label: 'AI 예측 적중 여부', type: 'select', options: ['적중', '부분 적중', '오탐', '미탐'] },
    { key: 'causeHit', label: '원인 후보 적중 여부', type: 'select', options: ['1순위 적중', '2~3순위 적중', '후보 외 원인', '해당 없음'] },
    { key: 'rulGap', label: 'RUL 예측-실제 차이(일)', type: 'input' },
    { key: 'feedback', label: '모델 학습 반영', type: 'select', options: ['반영 요청', '반영 불필요', '검토 후 결정'] },
    { key: 'worker', label: '작업자', type: 'select', options: ASSIGNEES },
    { key: 'reviewer', label: '검토자', type: 'select', options: ASSIGNEES },
    { key: 'next', label: '다음 점검 예정일', type: 'date' },
    { key: 'memo', label: '메모', type: 'textarea' },
  ] },
  memo: { title: '메모 작성', submit: '저장', msg: '메모가 저장되었습니다.', fields: [{ key: 'memo', label: '메모', type: 'textarea' }] },
};

function patchFor(kind: ModalKind, form: Record<string, string>): Partial<Asset> | null {
  switch (kind) {
    case 'assign': return form.assignee ? { assignee: form.assignee } : null;
    case 'schedule': return { maintStatus: 'scheduled' };
    case 'observe': return { maintStatus: 'watch', grade: 'info' };
    case 'falsePositive': return { grade: 'normal' };
    case 'inspect': return { maintStatus: 'inProgress' };
    case 'complete': return { maintStatus: 'done', grade: 'normal' };
    default: return null;
  }
}

export function ActionModal() {
  const modal = useMaintStore((s) => s.modal);
  const close = useMaintStore((s) => s.closeModal);
  const update = useMaintStore((s) => s.updateAsset);
  const notify = useMaintStore((s) => s.notify);
  const [form, setForm] = useState<Record<string, string>>({});

  useEffect(() => { setForm({}); }, [modal?.kind, modal?.assetId, modal?.alarmId]);

  if (!modal) return null;
  const cfg = CONFIG[modal.kind];

  const submit = () => {
    const patch = patchFor(modal.kind, form);
    if (patch && modal.assetId) update(modal.assetId, patch);
    notify(cfg.msg);
    close();
  };

  return (
    <Modal
      open onClose={close} title={cfg.title}
      footer={
        <>
          <button onClick={close} className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-[0.84rem] font-medium hover:bg-[var(--surface-2)]">취소</button>
          <button onClick={submit} className="rounded-lg px-3.5 py-2 text-[0.84rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>{cfg.submit}</button>
        </>
      }
    >
      <div className="grid gap-3.5">
        {cfg.fields.map((f) => (
          <label key={f.key} className="grid gap-1.5">
            <span className="text-[0.78rem] font-medium text-[var(--fg-muted)]">{f.label}</span>
            {f.type === 'select' ? (
              <select value={form[f.key] ?? ''} onChange={(e) => setForm((p) => ({ ...p, [f.key]: e.target.value }))} className="h-10 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[0.86rem] focus:border-[var(--accent)] focus:outline-none">
                <option value="">선택</option>
                {f.options!.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
            ) : f.type === 'date' || f.type === 'datetime' ? (
              <DateField
                type={f.type === 'datetime' ? 'datetime-local' : 'date'}
                value={form[f.key] ?? ''}
                onChange={(v) => setForm((p) => ({ ...p, [f.key]: v }))}
              />
            ) : f.type === 'textarea' ? (
              <textarea value={form[f.key] ?? ''} onChange={(e) => setForm((p) => ({ ...p, [f.key]: e.target.value }))} rows={3} className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[0.86rem] focus:border-[var(--accent)] focus:outline-none" />
            ) : (
              <input value={form[f.key] ?? ''} onChange={(e) => setForm((p) => ({ ...p, [f.key]: e.target.value }))} className="h-10 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[0.86rem] focus:border-[var(--accent)] focus:outline-none" />
            )}
          </label>
        ))}
      </div>
    </Modal>
  );
}
