/**
 * ============================================================================
 * 파일: src/modules/safety/components/ActionModal.tsx
 * 목적: 안전 이벤트 대응 모달 (배정·현장 확인·방송·비상 연락·작업 지시·
 *       에스컬레이션·오탐·종료·사고 기록·메모)
 * 설명: 모달 종류(kind)별 폼을 렌더링하고, 제출 시 이벤트 상태·처리 이력을 갱신한
 *       뒤 확인 메시지를 띄운다. Mock 단계에서는 방송·알림·연락을 실제 전송하지
 *       않고 실행 상태와 이력만 기록한다. 일정 입력은 달력(DateField)을 사용한다.
 * 주요 export: ActionModal
 * ============================================================================
 */
import { useEffect, useState } from 'react';
import { Modal } from '@/shared/ui/Modal';
import { DateField } from '@/shared/ui/DateField';
import { useSafetyStore, type ModalKind } from '../store';
import type { SafetyEvent } from '../mock';

const ASSIGNEES = ['김안전 (안전팀 · 담당 2건)', '이현장 (현장반장 · 담당 1건)', '박관제 (관제실 · 담당 3건)', '정보건 (보건관리 · 담당 0건)'];
const PRIORITY = ['긴급', '높음', '보통', '낮음'];
const WORKTYPES = ['현장 안전 확인', '작업자 PPE 교육', '위험구역 차단', '카메라 점검', '센서 점검', '표지판 보완', '안전 시설물 점검', '화재 설비 점검', '동선 개선'];
const BROADCAST_TARGET = ['이벤트 발생 구역', '카메라 주변 스피커', '전체 공장', '선택 스피커 그룹'];
const BROADCAST_TEMPLATE = [
  '안전모를 착용해 주십시오',
  '위험구역에서 즉시 이탈해 주십시오',
  '화재 위험이 감지되었습니다',
  '지게차 접근 중입니다',
  '현장 안전관리자의 안내에 따라 주십시오',
];
const ESCALATE_TO = ['안전관리자', '현장 반장', '공장장', '비상 대응팀'];
const CONTACTS = ['안전관리자 김안전 (010-****-1122)', '현장 반장 이현장 (010-****-3344)', '공장장 (010-****-5566)', '비상 대응팀 (내선 119)'];

interface FieldDef { key: string; label: string; type: 'select' | 'input' | 'textarea' | 'date' | 'datetime'; options?: string[] }

const CONFIG: Record<ModalKind, { title: string; submit: string; msg: string; fields: FieldDef[] }> = {
  assign: { title: '담당자 배정', submit: '배정', msg: '담당자가 배정되었습니다.', fields: [
    { key: 'assignee', label: '담당자 (부서 · 현재 담당)', type: 'select', options: ASSIGNEES },
    { key: 'memo', label: '전달 메모', type: 'textarea' },
  ] },
  fieldCheck: { title: '현장 확인 요청', submit: '확인 요청', msg: '현장 확인이 요청되었습니다.', fields: [
    { key: 'assignee', label: '확인 담당자', type: 'select', options: ASSIGNEES },
    { key: 'priority', label: '우선순위', type: 'select', options: PRIORITY },
    { key: 'memo', label: '요청 내용', type: 'textarea' },
  ] },
  broadcast: { title: '현장 방송', submit: '방송 실행', msg: '현장 방송이 실행되었습니다. (Mock)', fields: [
    { key: 'target', label: '방송 대상', type: 'select', options: BROADCAST_TARGET },
    { key: 'template', label: '방송 문안 (사전 등록)', type: 'select', options: BROADCAST_TEMPLATE },
    { key: 'mode', label: '방송 방식', type: 'select', options: ['사전 등록 음성', '텍스트 음성 변환', '긴급 경고음', '반복 방송 (3회)'] },
    { key: 'memo', label: '직접 입력 문안 (TTS)', type: 'textarea' },
  ] },
  workorder: { title: '작업 지시 생성', submit: '작업 지시 발행', msg: '작업 지시가 생성되었습니다.', fields: [
    { key: 'title', label: '작업 제목', type: 'input' },
    { key: 'type', label: '작업 유형', type: 'select', options: WORKTYPES },
    { key: 'priority', label: '우선순위', type: 'select', options: PRIORITY },
    { key: 'assignee', label: '담당자', type: 'select', options: ASSIGNEES },
    { key: 'due', label: '완료 예정 시각', type: 'datetime' },
    { key: 'safety', label: '안전 주의사항', type: 'input' },
    { key: 'content', label: '작업 내용', type: 'textarea' },
  ] },
  escalate: { title: '에스컬레이션 (단계별 보고)', submit: '보고 실행', msg: '에스컬레이션이 실행되었습니다. (Mock)', fields: [
    { key: 'to', label: '보고 대상', type: 'select', options: ESCALATE_TO },
    { key: 'reason', label: '사유', type: 'select', options: ['긴급 이벤트 미확인', '현장 확인 지연', '담당자 응답 없음', '동일 구역 반복 발생', '기타'] },
    { key: 'memo', label: '전달 내용', type: 'textarea' },
  ] },
  falsePositive: { title: '오탐 등록', submit: '오탐 등록', msg: '오탐으로 등록되었습니다.', fields: [
    { key: 'reason', label: '오탐 사유', type: 'input' },
    { key: 'actual', label: '실제 상황', type: 'select', options: ['정상 작업', '승인된 작업', '감지 오류', '환경 요인 (조명·반사 등)'] },
    { key: 'reviewer', label: '검토자', type: 'select', options: ASSIGNEES },
  ] },
  close: { title: '종료 처리', submit: '종료', msg: '이벤트가 종료 처리되었습니다.', fields: [
    { key: 'result', label: '조치 결과', type: 'select', options: ['현장 조치 완료', '작업자 이탈 확인', '설비 이상 없음 확인', '교육 실시'] },
    { key: 'memo', label: '조치 내용', type: 'textarea' },
  ] },
  memo: { title: '메모 작성', submit: '저장', msg: '메모가 저장되었습니다.', fields: [{ key: 'memo', label: '메모', type: 'textarea' }] },
  incident: { title: '사고·Near Miss 기록', submit: '기록 저장', msg: '사고·Near Miss 기록이 저장되었습니다.', fields: [
    { key: 'kind', label: '기록 유형 (Near Miss: 사고로 이어지지 않은 위험 상황)', type: 'select', options: ['Near Miss', '경미 사고', '중대 사고', '오탐'] },
    { key: 'time', label: '발생 시각', type: 'datetime' },
    { key: 'worker', label: '관련 작업자', type: 'input' },
    { key: 'damage', label: '피해 여부', type: 'select', options: ['피해 없음', '경상', '중상', '설비 피해'] },
    { key: 'cause', label: '원인', type: 'input' },
    { key: 'action', label: '즉시 조치', type: 'input' },
    { key: 'prevent', label: '재발 방지 조치', type: 'input' },
    { key: 'reviewer', label: '검토자', type: 'select', options: ASSIGNEES },
    { key: 'memo', label: '상세 내용', type: 'textarea' },
  ] },
  emergencyCall: { title: '비상 연락', submit: '연락 실행', msg: '비상 연락이 실행되었습니다. (Mock)', fields: [
    { key: 'contact', label: '연락 대상', type: 'select', options: CONTACTS },
    { key: 'memo', label: '전달 내용', type: 'textarea' },
  ] },
};

/** 제출 시 이벤트 상태 패치 + 이력 라벨 */
function effectFor(kind: ModalKind, form: Record<string, string>): { patch: Partial<SafetyEvent> | null; history: string } {
  const short = (v?: string) => (v ? v.split(' (')[0] : undefined);
  switch (kind) {
    case 'assign': return { patch: form.assignee ? { assignee: short(form.assignee), status: 'assigned' } : null, history: `담당자 배정 (${short(form.assignee) ?? '미지정'})` };
    case 'fieldCheck': return { patch: { status: 'fieldCheck', ...(form.assignee ? { assignee: short(form.assignee) } : {}) }, history: '현장 확인 요청' };
    case 'broadcast': return { patch: null, history: `현장 방송 실행 (${form.target ?? '구역'})` };
    case 'workorder': return { patch: { status: 'acting' }, history: '작업 지시 발행' };
    case 'escalate': return { patch: { status: 'escalated' }, history: `에스컬레이션 (${form.to ?? '안전관리자'})` };
    case 'falsePositive': return { patch: { status: 'falsePositive' }, history: '오탐 등록' };
    case 'close': return { patch: { status: 'closed' }, history: '종료 처리' };
    case 'incident': return { patch: null, history: `사고·Near Miss 기록 (${form.kind ?? 'Near Miss'})` };
    case 'emergencyCall': return { patch: null, history: `비상 연락 (${short(form.contact) ?? '안전관리자'})` };
    default: return { patch: null, history: '메모 작성' };
  }
}

export function ActionModal() {
  const modal = useSafetyStore((s) => s.modal);
  const close = useSafetyStore((s) => s.closeModal);
  const update = useSafetyStore((s) => s.updateEvent);
  const appendHistory = useSafetyStore((s) => s.appendHistory);
  const notify = useSafetyStore((s) => s.notify);
  const [form, setForm] = useState<Record<string, string>>({});

  useEffect(() => { setForm({}); }, [modal?.kind, modal?.eventId]);

  if (!modal) return null;
  const cfg = CONFIG[modal.kind];

  const submit = () => {
    const { patch, history } = effectFor(modal.kind, form);
    if (modal.eventId) {
      if (patch) update(modal.eventId, patch);
      appendHistory(modal.eventId, history, '관제');
    }
    notify(cfg.msg);
    close();
  };

  const input = 'h-10 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[0.86rem] focus:border-[var(--accent)] focus:outline-none';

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
              <select value={form[f.key] ?? ''} onChange={(e) => setForm((p) => ({ ...p, [f.key]: e.target.value }))} className={input}>
                <option value="">선택</option>
                {f.options!.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
            ) : f.type === 'date' || f.type === 'datetime' ? (
              <DateField type={f.type === 'datetime' ? 'datetime-local' : 'date'} value={form[f.key] ?? ''} onChange={(v) => setForm((p) => ({ ...p, [f.key]: v }))} />
            ) : f.type === 'textarea' ? (
              <textarea value={form[f.key] ?? ''} onChange={(e) => setForm((p) => ({ ...p, [f.key]: e.target.value }))} rows={3} className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[0.86rem] focus:border-[var(--accent)] focus:outline-none" />
            ) : (
              <input value={form[f.key] ?? ''} onChange={(e) => setForm((p) => ({ ...p, [f.key]: e.target.value }))} className={input} />
            )}
          </label>
        ))}
      </div>
    </Modal>
  );
}
