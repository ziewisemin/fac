/**
 * ============================================================================
 * 파일: src/modules/resource/components/ActionModal.tsx
 * 목적: 선별 이벤트 대응 모달 (담당자 배정·재선별 요청·라인 점검·작업 지시·조치
 *       결과 기록·오탐·종료·메모)
 * 설명: 모달 종류(kind)별 폼을 렌더링하고, 제출 시 이벤트 상태·처리 이력을 갱신한
 *       뒤 확인 메시지를 띄운다. Mock 단계에서는 실제 전송 없이 상태·이력만 기록한다.
 *       조치 결과 기록은 실제 이상 여부·수행 조치·재선별/회수/폐기 수량·AI 판정 적중
 *       여부 등을 남겨 AI 모델 개선용 라벨 데이터 구조를 준비한다. 드로어를 유지한
 *       채 겹쳐 열린다. 일시/일정 입력은 달력(DateField)을 사용한다.
 * 주요 export: ActionModal
 * ============================================================================
 */
import { useEffect, useState } from 'react';
import { Modal } from '@/shared/ui/Modal';
import { DateField } from '@/shared/ui/DateField';
import { useRcStore, type ModalKind } from '../store';
import type { RcEvent } from '../mock';

const ASSIGNEES = ['김선별 (선별운영 · 담당 2건)', '박정비 (설비보전 · 담당 2건)', '정품질 (품질검사 · 담당 1건)', '이순환 (순환관제 · 담당 0건)'];
const PRIORITY = ['긴급', '높음', '보통', '낮음'];
const WORKTYPES = ['라인 점검', 'NIR 센서 점검', '카메라 청소', '로봇 점검', '컨베이어 점검', '재선별', '원료 확인', '품질 재검', '계량기 점검', '필터·스크린 교체', '배출구 청소'];

interface FieldDef { key: string; label: string; type: 'select' | 'input' | 'textarea' | 'date' | 'datetime'; options?: string[] }

const CONFIG: Record<ModalKind, { title: string; submit: string; msg: string; fields: FieldDef[] }> = {
  assign: { title: '담당자 배정', submit: '배정', msg: '담당자가 배정되었습니다.', fields: [
    { key: 'assignee', label: '담당자 (부서 · 현재 담당)', type: 'select', options: ASSIGNEES },
    { key: 'memo', label: '전달 메모', type: 'textarea' },
  ] },
  resort: { title: '재선별 요청', submit: '재선별 요청', msg: '재선별이 요청되었습니다.', fields: [
    { key: 'assignee', label: '담당자', type: 'select', options: ASSIGNEES },
    { key: 'target', label: '재선별 대상', type: 'select', options: ['해당 라인 배출물', '관련 원료 LOT', 'SRF 생산 LOT'] },
    { key: 'priority', label: '우선순위', type: 'select', options: PRIORITY },
    { key: 'memo', label: '재선별 사유', type: 'textarea' },
  ] },
  fieldCheck: { title: '현장 확인 요청', submit: '확인 요청', msg: '현장 확인이 요청되었습니다.', fields: [
    { key: 'assignee', label: '확인 담당자', type: 'select', options: ASSIGNEES },
    { key: 'priority', label: '우선순위', type: 'select', options: PRIORITY },
    { key: 'memo', label: '확인 요청 내용', type: 'textarea' },
  ] },
  lineCheck: { title: '라인 점검 요청', submit: '점검 요청', msg: '라인 점검이 요청되었습니다.', fields: [
    { key: 'assignee', label: '점검 담당자', type: 'select', options: ASSIGNEES },
    { key: 'priority', label: '우선순위', type: 'select', options: PRIORITY },
    { key: 'target', label: '점검 대상', type: 'select', options: ['선별기', 'NIR 센서', 'Vision 카메라', '로봇 선별기', '컨베이어', '계량기'] },
    { key: 'memo', label: '점검 요청 내용', type: 'textarea' },
  ] },
  workorder: { title: '작업 지시 생성', submit: '작업 지시 발행', msg: '작업 지시가 생성되었습니다.', fields: [
    { key: 'type', label: '작업 유형', type: 'select', options: WORKTYPES },
    { key: 'title', label: '작업 제목', type: 'input' },
    { key: 'line', label: '관련 라인', type: 'select', options: ['선별 1라인', '선별 2라인', '선별 3라인', 'SRF 라인', '전처리 라인', '전체 공정'] },
    { key: 'device', label: '관련 장치', type: 'select', options: ['자력 선별기', '와전류 선별기', 'NIR 센서', 'Vision 카메라', '로봇 선별기', '컨베이어', '파쇄기', '계량기', '성형 프레스'] },
    { key: 'priority', label: '우선순위', type: 'select', options: PRIORITY },
    { key: 'assignee', label: '담당자', type: 'select', options: ASSIGNEES },
    { key: 'due', label: '완료 예정 시각', type: 'datetime' },
    { key: 'content', label: '작업 내용', type: 'textarea' },
    { key: 'safety', label: '안전 주의사항', type: 'input' },
  ] },
  actionResult: { title: '조치 결과 기록', submit: '기록 저장', msg: '조치 결과가 기록되었습니다.', fields: [
    { key: 'actual', label: '실제 이상 여부', type: 'select', options: ['실제 이상 확인', '일시적 변동 (정상)', '센서·데이터 오류', '판단 보류'] },
    { key: 'cause', label: '발견 원인', type: 'input' },
    { key: 'action', label: '수행 조치', type: 'input' },
    { key: 'resortQty', label: '재선별 수량 (t)', type: 'input' },
    { key: 'recoverQty', label: '회수 수량 (t)', type: 'input' },
    { key: 'wasteQty', label: '폐기 수량 (t)', type: 'input' },
    { key: 'downtime', label: '장비 정지 시간 (분)', type: 'input' },
    { key: 'start', label: '조치 시작', type: 'datetime' },
    { key: 'end', label: '조치 완료', type: 'datetime' },
    { key: 'consumable', label: '교체 부품', type: 'input' },
    { key: 'aiHit', label: 'AI 판정 적중 여부', type: 'select', options: ['적중 (정탐)', '오탐', '미탐', '판단 보류'] },
    { key: 'reviewer', label: '검토자', type: 'select', options: ASSIGNEES },
    { key: 'recheck', label: '추가 점검 필요 여부', type: 'select', options: ['불필요', '필요'] },
  ] },
  falsePositive: { title: '오탐 등록', submit: '오탐 등록', msg: '오탐으로 등록되었습니다.', fields: [
    { key: 'reason', label: '오탐 사유', type: 'input' },
    { key: 'realKind', label: '실제 객체 유형', type: 'select', options: ['정상 (이물 아님)', '다른 재질로 분류', '센서·영상 오류', '조명·환경 요인'] },
    { key: 'realMaterial', label: '실제 재질 (수정)', type: 'input' },
    { key: 'reviewer', label: '검토자', type: 'select', options: ASSIGNEES },
    { key: 'memo', label: '메모', type: 'textarea' },
  ] },
  close: { title: '종료 처리', submit: '종료', msg: '이벤트가 종료 처리되었습니다.', fields: [
    { key: 'result', label: '처리 결과', type: 'select', options: ['정상화 확인', '조치 완료', '기준 이내 복귀 확인', '경과 관찰 종료'] },
    { key: 'memo', label: '조치 내용', type: 'textarea' },
  ] },
  memo: { title: '메모 작성', submit: '저장', msg: '메모가 저장되었습니다.', fields: [{ key: 'memo', label: '메모', type: 'textarea' }] },
};

/** 제출 시 이벤트 상태 패치 + 이력 라벨 */
function effectFor(kind: ModalKind, form: Record<string, string>): { patch: Partial<RcEvent> | null; history: string } {
  const short = (v?: string) => (v ? v.split(' (')[0] : undefined);
  switch (kind) {
    case 'assign': return { patch: form.assignee ? { assignee: short(form.assignee), status: 'assigned' } : null, history: `담당자 배정 (${short(form.assignee) ?? '미지정'})` };
    case 'resort': return { patch: { status: 'resorting', ...(form.assignee ? { assignee: short(form.assignee) } : {}) }, history: '재선별 요청' };
    case 'fieldCheck': return { patch: { status: 'fieldCheck', ...(form.assignee ? { assignee: short(form.assignee) } : {}) }, history: '현장 확인 요청' };
    case 'lineCheck': return { patch: { status: 'fieldCheck', ...(form.assignee ? { assignee: short(form.assignee) } : {}) }, history: '라인 점검 요청' };
    case 'workorder': return { patch: { status: 'acting' }, history: `작업 지시 발행 (${form.type ?? '점검'})` };
    case 'actionResult': return { patch: { status: 'resolved' }, history: `조치 결과 기록 (${form.actual ?? '조치 완료'})` };
    case 'falsePositive': return { patch: { status: 'falsePositive' }, history: '오탐 등록' };
    case 'close': return { patch: { status: form.result === '정상화 확인' ? 'normalized' : 'closed' }, history: `종료 처리 (${form.result ?? '조치 완료'})` };
    default: return { patch: null, history: '메모 작성' };
  }
}

export function ActionModal() {
  const modal = useRcStore((s) => s.modal);
  const close = useRcStore((s) => s.closeModal);
  const update = useRcStore((s) => s.updateEvent);
  const appendHistory = useRcStore((s) => s.appendHistory);
  const notify = useRcStore((s) => s.notify);
  const [form, setForm] = useState<Record<string, string>>({});

  useEffect(() => { setForm({}); }, [modal?.kind, modal?.eventId]);

  if (!modal) return null;
  const cfg = CONFIG[modal.kind];

  const submit = () => {
    const { patch, history } = effectFor(modal.kind, form);
    if (modal.eventId) {
      if (patch) update(modal.eventId, patch);
      appendHistory(modal.eventId, history, '순환관제');
    }
    notify(cfg.msg);
    close();
  };

  const input = 'h-10 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[0.86rem] focus:border-[var(--accent)] focus:outline-none';

  return (
    <Modal
      open onClose={close} title={cfg.title} widthClass="w-[580px]"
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
