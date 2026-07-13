/**
 * ============================================================================
 * 파일: src/modules/reports/report-mgmt/components/CreateReportModal.tsx
 * 목적: 보고서 생성 모달
 * 설명: 유형·템플릿·대상 공장/라인·기간·포함 섹션·수신자·검토/승인자를 선택해 보고서
 *       생성을 요청한다. 생성 요청 후 store가 데이터 집계 → 생성 완료 → 검토 대기까지
 *       상태를 시뮬레이션한다. AI 초안 포함 옵션을 제공하며, AI 작성 문구는 "AI 초안"
 *       으로 표기된다. 초기 구현은 미리 정의된 섹션 선택 방식(드래그앤드롭 빌더 제외).
 * 주요 export: CreateReportModal
 * ============================================================================
 */
import { useState } from 'react';
import { Modal } from '@/shared/ui/Modal';
import { Icon } from '@/shared/ui/Icon';
import { Toggle } from '@/shared/ui/Toggle';
import { cn } from '@/shared/utils/cn';
import { WfSelect } from '@/modules/workflow/shared/Select';
import { useReportStore } from '../store';
import { REPORT_TYPE, CYCLE, type ReportType, type Cycle } from '../mock';

const SECTION_POOL = ['표지', 'KPI 요약', '이벤트 추세', '도메인별 현황', '조치 이력', '감축량 요약', '검증 상태', '공시 준비', '결론', '승인란'];
const FORMATS = ['PDF', 'Excel', 'CSV'];

export function CreateReportModal() {
  const open = useReportStore((s) => s.createOpen);
  const close = useReportStore((s) => s.closeCreate);
  const templates = useReportStore((s) => s.data.templates);
  const reviewers = useReportStore((s) => s.data.reviewers);
  const approvers = useReportStore((s) => s.data.approvers);
  const createReport = useReportStore((s) => s.createReport);

  const [name, setName] = useState('');
  const [type, setType] = useState<ReportType>('operation');
  const [template, setTemplate] = useState(templates[0]?.name ?? '표준 템플릿');
  const [plant, setPlant] = useState('구지 3공장');
  const [period, setPeriod] = useState('2026년 7월');
  const [cycle, setCycle] = useState<Cycle>('monthly');
  const [sections, setSections] = useState<string[]>(['표지', 'KPI 요약', '결론']);
  const [formats, setFormats] = useState<string[]>(['PDF']);
  const [reviewer, setReviewer] = useState(reviewers[0]);
  const [approver, setApprover] = useState<string>('미지정');
  const [recipients, setRecipients] = useState('');
  const [aiDraft, setAiDraft] = useState(true);

  if (!open) return null;
  const toggle = (arr: string[], v: string, set: (a: string[]) => void) => set(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const typeOpts = Object.keys(REPORT_TYPE).map((k) => REPORT_TYPE[k as ReportType].label);
  const cycleOpts = Object.keys(CYCLE).map((k) => CYCLE[k as Cycle]);

  const submit = () => {
    createReport({
      name: name.trim() || `${REPORT_TYPE[type].label} (${period})`,
      type, template, plant, period, cycle, sections, formats,
      domainLabel: REPORT_TYPE[type].label.replace(' 보고서', ''),
      author: '시스템 관리자', reviewer, approver: approver === '미지정' ? undefined : approver,
      recipientsSummary: recipients.trim() || '미지정', aiDraft,
    });
  };

  return (
    <Modal open onClose={close} widthClass="w-[600px]" bodyMaxHeight="74vh"
      title={<span className="flex items-center gap-2"><Icon name="file-bar-chart" size={16} />보고서 생성</span>}
      footer={<div className="flex justify-end gap-2">
        <button onClick={close} className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-[0.82rem] font-medium hover:bg-[var(--surface-2)]">취소</button>
        <button onClick={submit} className="rounded-lg px-3.5 py-2 text-[0.82rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>생성 요청</button>
      </div>}>
      <div className="grid gap-3.5">
        <Field label="보고서명">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder={`${REPORT_TYPE[type].label} (${period})`}
            className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[0.82rem] outline-none focus-visible:border-[var(--border-strong)]" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="보고서 유형"><WfSelect value={REPORT_TYPE[type].label} options={typeOpts} onChange={(v) => setType((Object.keys(REPORT_TYPE) as ReportType[]).find((k) => REPORT_TYPE[k].label === v)!)} minWidth="100%" /></Field>
          <Field label="템플릿"><WfSelect value={template} options={templates.map((t) => t.name)} onChange={setTemplate} minWidth="100%" /></Field>
          <Field label="대상 공장"><WfSelect value={plant} options={['구지 3공장', '천안 성거공장', '울산 자원순환센터', '전사']} onChange={setPlant} minWidth="100%" /></Field>
          <Field label="생성 주기"><WfSelect value={CYCLE[cycle]} options={cycleOpts} onChange={(v) => setCycle((Object.keys(CYCLE) as Cycle[]).find((k) => CYCLE[k] === v)!)} minWidth="100%" /></Field>
          <Field label="대상 기간"><input value={period} onChange={(e) => setPeriod(e.target.value)} className="h-8 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[0.82rem] outline-none focus-visible:border-[var(--border-strong)]" /></Field>
          <Field label="검토자"><WfSelect value={reviewer} options={reviewers} onChange={setReviewer} minWidth="100%" /></Field>
        </div>
        <Field label="승인자"><WfSelect value={approver} options={['미지정', ...approvers]} onChange={setApprover} minWidth="100%" /></Field>
        <Field label="포함 섹션">
          <div className="flex flex-wrap gap-1.5">
            {SECTION_POOL.map((s) => (
              <button key={s} onClick={() => toggle(sections, s, setSections)} className={cn('rounded-lg border px-2.5 py-1 text-[0.78rem] font-medium transition-colors', sections.includes(s) ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]' : 'border-[var(--border)] text-[var(--fg-muted)] hover:bg-[var(--surface-2)]')}>{s}</button>
            ))}
          </div>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="파일 형식">
            <div className="flex gap-1.5">
              {FORMATS.map((f) => (
                <button key={f} onClick={() => toggle(formats, f, setFormats)} className={cn('rounded-lg border px-2.5 py-1 text-[0.78rem] font-medium transition-colors', formats.includes(f) ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]' : 'border-[var(--border)] text-[var(--fg-muted)] hover:bg-[var(--surface-2)]')}>{f}</button>
              ))}
            </div>
          </Field>
          <Field label="수신자"><input value={recipients} onChange={(e) => setRecipients(e.target.value)} placeholder="예: 공장장 외 8명" className="h-8 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[0.82rem] outline-none focus-visible:border-[var(--border-strong)]" /></Field>
        </div>
        <label className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2">
          <span className="flex items-center gap-1.5 text-[0.82rem] font-medium"><Icon name="sparkles" size={14} className="text-[var(--violet)]" />AI 초안 요약 포함 <span className="text-[0.72rem] font-normal text-[var(--fg-subtle)]">(검토 후 확정)</span></span>
          <Toggle checked={aiDraft} onChange={setAiDraft} label="AI 초안 포함" />
        </label>
      </div>
    </Modal>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <span className="text-[0.74rem] font-medium text-[var(--fg-muted)]">{label}</span>
      {children}
    </div>
  );
}
