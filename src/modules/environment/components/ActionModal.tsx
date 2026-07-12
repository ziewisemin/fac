/**
 * ============================================================================
 * 파일: src/modules/environment/components/ActionModal.tsx
 * 목적: 환경 이벤트 대응 모달 (담당자 배정·현장 점검·작업 지시·조치 결과 기록·
 *       오탐·종료·메모)
 * 설명: 모달 종류(kind)별 폼을 렌더링하고, 제출 시 이벤트 상태·처리 이력을 갱신한
 *       뒤 확인 메시지를 띄운다. Mock 단계에서는 실제 전송 없이 상태·이력만 기록한다.
 *       일정/일시 입력은 달력(DateField)을 사용한다. 드로어를 유지한 채 겹쳐 열린다.
 * 주요 export: ActionModal
 * ============================================================================
 */
import { useEffect, useState } from 'react';
import { Modal } from '@/shared/ui/Modal';
import { DateField } from '@/shared/ui/DateField';
import { useEnvStore, type ModalKind } from '../store';
import type { EnvEvent } from '../mock';

const ASSIGNEES = ['이환경 (환경팀 · 담당 2건)', '박설비 (설비보전 · 담당 1건)', '김관제 (환경관제 · 담당 3건)', '정품질 (분석실 · 담당 0건)'];
const PRIORITY = ['긴급', '높음', '보통', '낮음'];
// 작업 유형 10종
const WORKTYPES = ['집진기 점검', '필터 교체', '배기팬 점검', '센서 점검', '센서 교정', '스크러버 점검', '배관 누출 점검', '배출구 점검', '현장 청소', '원료·공정 조건 확인'];

interface FieldDef { key: string; label: string; type: 'select' | 'input' | 'textarea' | 'date' | 'datetime'; options?: string[] }

const CONFIG: Record<ModalKind, { title: string; submit: string; msg: string; fields: FieldDef[] }> = {
  assign: { title: '담당자 배정', submit: '배정', msg: '담당자가 배정되었습니다.', fields: [
    { key: 'assignee', label: '담당자 (부서 · 현재 담당)', type: 'select', options: ASSIGNEES },
    { key: 'memo', label: '전달 메모', type: 'textarea' },
  ] },
  fieldCheck: { title: '현장 점검 요청', submit: '점검 요청', msg: '현장 점검이 요청되었습니다.', fields: [
    { key: 'assignee', label: '점검 담당자', type: 'select', options: ASSIGNEES },
    { key: 'priority', label: '우선순위', type: 'select', options: PRIORITY },
    { key: 'target', label: '점검 대상', type: 'select', options: ['배출구', '방지시설', '센서·계측기', '배관·덕트', '원료·공정'] },
    { key: 'memo', label: '점검 요청 내용', type: 'textarea' },
  ] },
  workorder: { title: '작업 지시 생성', submit: '작업 지시 발행', msg: '작업 지시가 생성되었습니다.', fields: [
    { key: 'type', label: '작업 유형', type: 'select', options: WORKTYPES },
    { key: 'title', label: '제목', type: 'input' },
    { key: 'facility', label: '관련 설비', type: 'select', options: ['집진기 A', '집진기 B', '탈황설비', '탈질설비', '스크러버 1호', '백필터(건조)', '활성탄 흡착탑', '배기팬(소성)'] },
    { key: 'priority', label: '우선순위', type: 'select', options: PRIORITY },
    { key: 'assignee', label: '담당자', type: 'select', options: ASSIGNEES },
    { key: 'due', label: '완료 예정일', type: 'date' },
    { key: 'content', label: '작업 내용', type: 'textarea' },
    { key: 'safety', label: '안전 주의사항', type: 'input' },
    { key: 'memo', label: '메모', type: 'textarea' },
  ] },
  actionResult: { title: '조치 결과 기록', submit: '기록 저장', msg: '조치 결과가 기록되었습니다.', fields: [
    { key: 'actual', label: '실제 이상 여부', type: 'select', options: ['실제 이상 확인', '일시적 변동 (정상)', '센서·데이터 오류', '판단 보류'] },
    { key: 'cause', label: '발견 원인', type: 'input' },
    { key: 'action', label: '수행 조치', type: 'input' },
    { key: 'consumable', label: '교체 소모품', type: 'input' },
    { key: 'start', label: '조치 시작', type: 'datetime' },
    { key: 'end', label: '조치 완료', type: 'datetime' },
    { key: 'stopped', label: '설비 정지 여부', type: 'select', options: ['정지 없음', '부분 정지', '전체 정지'] },
    { key: 'before', label: '조치 전 측정값', type: 'input' },
    { key: 'after', label: '조치 후 측정값', type: 'input' },
    { key: 'reviewer', label: '검토자', type: 'select', options: ASSIGNEES },
    { key: 'prevent', label: '재발 방지 조치', type: 'input' },
    { key: 'report', label: '보고서 포함 여부', type: 'select', options: ['포함', '미포함'] },
  ] },
  falsePositive: { title: '오탐 등록', submit: '오탐 등록', msg: '오탐으로 등록되었습니다.', fields: [
    { key: 'reason', label: '오탐 사유', type: 'input' },
    { key: 'actual', label: '실제 상황', type: 'select', options: ['정상 변동', '센서 오류', '교정·보정 중', '환경 요인'] },
    { key: 'reviewer', label: '검토자', type: 'select', options: ASSIGNEES },
  ] },
  close: { title: '종료 처리', submit: '종료', msg: '이벤트가 종료 처리되었습니다.', fields: [
    { key: 'result', label: '처리 결과', type: 'select', options: ['정상화 확인', '조치 완료', '기준 이내 복귀 확인', '경과 관찰 종료'] },
    { key: 'memo', label: '조치 내용', type: 'textarea' },
  ] },
  memo: { title: '메모 작성', submit: '저장', msg: '메모가 저장되었습니다.', fields: [{ key: 'memo', label: '메모', type: 'textarea' }] },
};

/** 제출 시 이벤트 상태 패치 + 이력 라벨 */
function effectFor(kind: ModalKind, form: Record<string, string>): { patch: Partial<EnvEvent> | null; history: string } {
  const short = (v?: string) => (v ? v.split(' (')[0] : undefined);
  switch (kind) {
    case 'assign': return { patch: form.assignee ? { assignee: short(form.assignee), status: 'assigned' } : null, history: `담당자 배정 (${short(form.assignee) ?? '미지정'})` };
    case 'fieldCheck': return { patch: { status: 'fieldCheck', ...(form.assignee ? { assignee: short(form.assignee) } : {}) }, history: '현장 점검 요청' };
    case 'workorder': return { patch: { status: 'acting' }, history: `작업 지시 발행 (${form.type ?? '점검'})` };
    case 'actionResult': return { patch: { status: 'resolved' }, history: `조치 결과 기록 (${form.actual ?? '조치 완료'})` };
    case 'falsePositive': return { patch: { status: 'falsePositive' }, history: '오탐 등록' };
    case 'close': return { patch: { status: form.result === '정상화 확인' ? 'normalized' : 'closed' }, history: `종료 처리 (${form.result ?? '조치 완료'})` };
    default: return { patch: null, history: '메모 작성' };
  }
}

export function ActionModal() {
  const modal = useEnvStore((s) => s.modal);
  const close = useEnvStore((s) => s.closeModal);
  const update = useEnvStore((s) => s.updateEvent);
  const appendHistory = useEnvStore((s) => s.appendHistory);
  const notify = useEnvStore((s) => s.notify);
  const [form, setForm] = useState<Record<string, string>>({});

  useEffect(() => { setForm({}); }, [modal?.kind, modal?.eventId]);

  if (!modal) return null;
  const cfg = CONFIG[modal.kind];

  const submit = () => {
    const { patch, history } = effectFor(modal.kind, form);
    if (modal.eventId) {
      if (patch) update(modal.eventId, patch);
      appendHistory(modal.eventId, history, '환경관제');
    }
    notify(cfg.msg);
    close();
  };

  const input = 'h-10 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[0.86rem] focus:border-[var(--accent)] focus:outline-none';

  return (
    <Modal
      open onClose={close} title={cfg.title} widthClass="w-[560px]"
      footer={
        <>
          <button onClick={close} className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-[0.84rem] font-medium hover:bg-[var(--surface-2)]">취소</button>
          <button onClick={submit} className="rounded-lg px-3.5 py-2 text-[0.84rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>{cfg.submit}</button>
        </>
      }
    >
      <div className="grid gap-3.5 sm:grid-cols-2">
        {cfg.fields.map((f) => (
          <label key={f.key} className={f.type === 'textarea' ? 'grid gap-1.5 sm:col-span-2' : 'grid gap-1.5'}>
            <span className="text-[0.78rem] font-medium text-[var(--fg-muted)]">{f.label}</span>
            {f.type === 'select' ? (
              <select value={form[f.key] ?? ''} onChange={(e) => setForm((p) => ({ ...p, [f.key]: e.target.value }))} className={input}>
                <option value="">선택</option>
                {f.options!.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
            ) : f.type === 'date' || f.type === 'datetime' ? (
              <DateField type={f.type === 'datetime' ? 'datetime-local' : 'date'} value={form[f.key] ?? ''} onChange={(v) => setForm((p) => ({ ...p, [f.key]: v }))} />
            ) : f.type === 'textarea' ? (
              <textarea value={form[f.key] ?? ''} onChange={(e) => setForm((p) => ({ ...p, [f.key]: e.target.value }))} rows={2} className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[0.86rem] focus:border-[var(--accent)] focus:outline-none" />
            ) : (
              <input value={form[f.key] ?? ''} onChange={(e) => setForm((p) => ({ ...p, [f.key]: e.target.value }))} className={input} />
            )}
          </label>
        ))}
      </div>
    </Modal>
  );
}
