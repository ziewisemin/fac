/**
 * ============================================================================
 * 파일: src/modules/quality/components/ActionModal.tsx
 * 목적: 품질 후속 조치 모달 (판정·재검·격리·담당자·작업지시·오탐·출하보류·메모)
 * 설명: 모달 종류(kind)에 따라 폼 필드를 렌더링하고, 제출 시 해당 불량의 상태를
 *       갱신(updateDefect)한 뒤 확인 메시지를 띄운다. Mock 단계에서는 MES/ERP로
 *       전송하지 않고 상태 변경 + 확인 메시지만 처리한다.
 * 주요 export: ActionModal
 * ============================================================================
 */
import { useEffect, useState } from 'react';
import { Modal } from '@/shared/ui/Modal';
import { DateField } from '@/shared/ui/DateField';
import { useQualityStore, type ModalKind } from '../store';
import type { Defect, DefectStatus } from '../mock';

const ASSIGNEES = ['최품질', '이보전', '정안전', '박관제', '김현장'];
const PRIORITY = ['긴급', '높음', '보통', '낮음'];

interface FieldDef {
  key: string;
  label: string;
  type: 'select' | 'input' | 'textarea' | 'date' | 'datetime';
  options?: string[];
}

const CONFIG: Record<ModalKind, { title: string; submit: string; msg: string; fields: FieldDef[] }> = {
  judge: {
    title: '판정', submit: '판정 저장', msg: '판정이 저장되었습니다.',
    fields: [
      { key: 'result', label: '판정', type: 'select', options: ['정상', '불량', '판정 보류', '재검 필요', '오탐'] },
      { key: 'reason', label: '불량 원인 / 사유', type: 'input' },
      { key: 'memo', label: '메모', type: 'textarea' },
    ],
  },
  recheck: {
    title: '재검 요청', submit: '재검 요청', msg: '재검이 요청되었습니다.',
    fields: [
      { key: 'reason', label: '재검 사유', type: 'input' },
      { key: 'station', label: '재검 스테이션', type: 'select', options: ['사각 제품 5면 검사', '분체 외관·이물 검사', '포장·라벨 OCR', '로봇 선별 검사'] },
      { key: 'priority', label: '우선순위', type: 'select', options: PRIORITY },
      { key: 'assignee', label: '담당자', type: 'select', options: ASSIGNEES },
      { key: 'memo', label: '메모', type: 'textarea' },
    ],
  },
  isolate: {
    title: '제품 격리', submit: '격리 처리', msg: '격리 처리되었습니다.',
    fields: [
      { key: 'scope', label: '격리 범위', type: 'select', options: ['단품 격리', 'LOT 전체 격리', '수량 지정 격리'] },
      { key: 'reason', label: '격리 사유', type: 'input' },
      { key: 'location', label: '격리 위치', type: 'input' },
      { key: 'assignee', label: '담당자', type: 'select', options: ASSIGNEES },
    ],
  },
  assign: {
    title: '담당자 배정', submit: '배정', msg: '담당자가 배정되었습니다.',
    fields: [
      { key: 'assignee', label: '담당자', type: 'select', options: ASSIGNEES },
      { key: 'memo', label: '전달 메모', type: 'textarea' },
    ],
  },
  workorder: {
    title: '작업 지시 생성', submit: '작업 지시 발행', msg: '작업 지시가 생성되었습니다.',
    fields: [
      { key: 'title', label: '제목', type: 'input' },
      { key: 'type', label: '작업 유형', type: 'select', options: ['재검', '설비 점검', '카메라 점검', '검사 기준 검토', '제품 격리', 'LOT 확인', 'AI 모델 검토'] },
      { key: 'priority', label: '우선순위', type: 'select', options: PRIORITY },
      { key: 'assignee', label: '담당자', type: 'select', options: ASSIGNEES },
      { key: 'due', label: '완료 예정일', type: 'date' },
      { key: 'content', label: '작업 내용', type: 'textarea' },
    ],
  },
  falsePositive: {
    title: '오탐 등록', submit: '오탐 등록', msg: '오탐으로 등록되었습니다.',
    fields: [
      { key: 'reason', label: '오탐 사유', type: 'input' },
      { key: 'actual', label: '실제 판정', type: 'select', options: ['정상', '불량'] },
      { key: 'reviewer', label: '검토자', type: 'select', options: ASSIGNEES },
      { key: 'memo', label: '메모', type: 'textarea' },
    ],
  },
  shipHold: {
    title: '출하 보류', submit: '출하 보류', msg: '출하 보류 처리되었습니다.',
    fields: [
      { key: 'reason', label: '보류 사유', type: 'input' },
      { key: 'approver', label: '해제 승인자', type: 'select', options: ASSIGNEES },
    ],
  },
  memo: {
    title: '메모 작성', submit: '저장', msg: '메모가 저장되었습니다.',
    fields: [{ key: 'memo', label: '메모', type: 'textarea' }],
  },
};

const JUDGE_STATUS: Record<string, DefectStatus> = {
  정상: 'normalRejudged',
  불량: 'confirmed',
  '판정 보류': 'judgePending',
  '재검 필요': 'recheckPending',
  오탐: 'falsePositive',
};

/** 조치 결과를 불량 상태 패치로 변환 */
function patchFor(kind: ModalKind, form: Record<string, string>): Partial<Defect> | null {
  switch (kind) {
    case 'judge':
      return { status: JUDGE_STATUS[form.result] ?? 'judgePending' };
    case 'recheck':
      return { status: 'recheckPending', ...(form.assignee ? { assignee: form.assignee } : {}) };
    case 'isolate':
      return { status: 'isolated' };
    case 'assign':
      return form.assignee ? { assignee: form.assignee } : null;
    case 'falsePositive':
      return { status: 'falsePositive' };
    case 'shipHold':
      return { status: 'shipHold' };
    default:
      return null; // workorder, memo — 상태 변경 없음
  }
}

export function ActionModal() {
  const modal = useQualityStore((s) => s.modal);
  const close = useQualityStore((s) => s.closeModal);
  const update = useQualityStore((s) => s.updateDefect);
  const notify = useQualityStore((s) => s.notify);
  const [form, setForm] = useState<Record<string, string>>({});

  // 모달이 열릴 때마다 폼 초기화
  useEffect(() => {
    setForm({});
  }, [modal?.kind, modal?.defectId]);

  if (!modal) return null;
  const cfg = CONFIG[modal.kind];

  const submit = () => {
    const patch = patchFor(modal.kind, form);
    if (patch && modal.defectId) update(modal.defectId, patch);
    notify(cfg.msg);
    close();
  };

  return (
    <Modal
      open
      onClose={close}
      title={cfg.title}
      footer={
        <>
          <button
            onClick={close}
            className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-[0.84rem] font-medium hover:bg-[var(--surface-2)]"
          >
            취소
          </button>
          <button
            onClick={submit}
            className="rounded-lg px-3.5 py-2 text-[0.84rem] font-semibold text-[var(--accent-fg)]"
            style={{ background: 'var(--accent)' }}
          >
            {cfg.submit}
          </button>
        </>
      }
    >
      <div className="grid gap-3.5">
        {cfg.fields.map((f) => (
          <label key={f.key} className="grid gap-1.5">
            <span className="text-[0.78rem] font-medium text-[var(--fg-muted)]">{f.label}</span>
            {f.type === 'select' ? (
              <select
                value={form[f.key] ?? ''}
                onChange={(e) => setForm((p) => ({ ...p, [f.key]: e.target.value }))}
                className="h-10 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[0.86rem] focus:border-[var(--accent)] focus:outline-none"
              >
                <option value="">선택</option>
                {f.options!.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            ) : f.type === 'date' || f.type === 'datetime' ? (
              <DateField
                type={f.type === 'datetime' ? 'datetime-local' : 'date'}
                value={form[f.key] ?? ''}
                onChange={(v) => setForm((p) => ({ ...p, [f.key]: v }))}
              />
            ) : f.type === 'textarea' ? (
              <textarea
                value={form[f.key] ?? ''}
                onChange={(e) => setForm((p) => ({ ...p, [f.key]: e.target.value }))}
                rows={3}
                className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[0.86rem] focus:border-[var(--accent)] focus:outline-none"
              />
            ) : (
              <input
                value={form[f.key] ?? ''}
                onChange={(e) => setForm((p) => ({ ...p, [f.key]: e.target.value }))}
                className="h-10 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[0.86rem] focus:border-[var(--accent)] focus:outline-none"
              />
            )}
          </label>
        ))}
      </div>
    </Modal>
  );
}
