/**
 * ============================================================================
 * 파일: src/modules/workflow/work-orders/components/CreateOrderModal.tsx
 * 목적: 작업 지시 생성 모달 (생성 방식별 소스 선택 + 일정 선택)
 * 설명: 생성 방식에 따라 흐름이 달라진다.
 *   - 새 작업 지시: 빈 폼에서 직접 작성
 *   - 이벤트에서 생성: 열린 이벤트 목록에서 선택 → 도메인·대상·유형·우선순위 자동 채움
 *   - AI 비서 초안 불러오기: AI가 작성한 초안 목록에서 선택 → 전체 항목 로드
 *   - 정기 작업 복제: 정기 작업 템플릿에서 선택 → 항목 로드(일정만 새로 지정)
 *   일정 입력(시작 예정일·완료 예정일)은 자유 입력이 아니라 날짜·시간 선택기로 통일하고,
 *   완료 예정 시각에서 기한 표시(절대+상대 "N시간 남음")를 자동 파생한다.
 * 주요 export: CreateOrderModal
 * ============================================================================
 */
import { useState } from 'react';
import { Modal } from '@/shared/ui/Modal';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { WfBadge } from '../../shared/bits';
import { WfDateTime, nowLocal, parseSchedule } from '../../shared/DateTime';
import { useWoStore } from '../store';
import type { WoDomain, WoPriority, WoOrigin, WorkOrder, RelatedTarget } from '../mock';

const DOMAINS: WoDomain[] = ['품질 검사', '예지 보전', '안전 관리', '환경 관리', '자원 순환', '시스템 관리', '기타'];
const PRIORITIES: WoPriority[] = ['P1', 'P2', 'P3', 'P4'];
const DEPTS = ['보전팀', '품질팀', '안전관리', '환경팀', '운영팀'];

const METHODS: { id: WoOrigin; label: string; icon: string }[] = [
  { id: '사용자 직접', label: '새 작업 지시', icon: 'plus' },
  { id: '이벤트 생성', label: '이벤트에서 생성', icon: 'siren' },
  { id: 'AI 비서 초안', label: 'AI 비서 초안', icon: 'bot' },
  { id: '정기 작업', label: '정기 작업 복제', icon: 'calendar-clock' },
];

/* ── 생성 방식별 선택 소스 (Mock) ─────────────────────────────────────────── */
const riskToPriority = (r: string): WoPriority => (r === 'CRITICAL' ? 'P1' : r === 'HIGH' ? 'P2' : r === 'MEDIUM' ? 'P3' : 'P4');

interface EventSrc { id: string; title: string; risk: string; domain: WoDomain; module: string; type: string }
const EVENTS: EventSrc[] = [
  { id: 'EVT-240712-018', title: 'V-217 밸브 이상 진동', risk: 'CRITICAL', domain: '예지 보전', module: 'maintenance', type: '정밀 점검' },
  { id: 'EVT-240712-011', title: '집진기 A 필터 차압 상승', risk: 'HIGH', domain: '환경 관리', module: 'environment', type: '필터 교체' },
  { id: 'EVT-240712-009', title: 'LNF-0726 라벨 오인식 반복', risk: 'HIGH', domain: '품질 검사', module: 'quality', type: '출하 검토' },
  { id: 'EVT-240712-006', title: '분쇄기 D 베어링 온도 상승', risk: 'MEDIUM', domain: '예지 보전', module: 'maintenance', type: '점검' },
];

interface DraftSrc { title: string; domain: WoDomain; type: string; priority: WoPriority; desc: string; related: RelatedTarget[] }
const AI_DRAFTS: DraftSrc[] = [
  { title: 'V-217 밸브 이상 진동 정밀 점검', domain: '예지 보전', type: '정밀 점검', priority: 'P1', desc: 'RUL 급락·진동 상승. 베어링/씰 점검 후 필요 시 교체.', related: [{ kind: '설비', label: 'V-217', module: 'maintenance' }] },
  { title: '분쇄기 D 윤활 상태 점검', domain: '예지 보전', type: '점검', priority: 'P2', desc: '베어링 온도 상승 추세. 윤활 상태 점검 및 보충.', related: [{ kind: '설비', label: 'CRS-D', module: 'maintenance' }] },
  { title: '오전 품질 이벤트 정리·재검', domain: '품질 검사', type: '재검', priority: 'P3', desc: '미처리 품질 이벤트 재검 요청 및 원인 정리.', related: [] },
];

interface RecurSrc { title: string; domain: WoDomain; type: string; priority: WoPriority; cycle: string }
const RECURRING: RecurSrc[] = [
  { title: '라벨 프린터 정기 점검', domain: '품질 검사', type: '정기 점검', priority: 'P4', cycle: '월 1회' },
  { title: '집진기 필터 정기 교체', domain: '환경 관리', type: '필터 교체', priority: 'P3', cycle: '분기 1회' },
  { title: '압축기 오일 교환', domain: '예지 보전', type: '오일 교환', priority: 'P3', cycle: '월 1회' },
];

type Preview = { type: 'event'; data: EventSrc } | { type: 'draft'; data: DraftSrc } | { type: 'recur'; data: RecurSrc };

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return <label className="grid gap-1"><span className="text-[0.76rem] font-medium text-[var(--fg-muted)]">{label}{hint ? <span className="ml-1 text-[0.68rem] font-normal text-[var(--fg-subtle)]">{hint}</span> : null}</span>{children}</label>;
}

export function CreateOrderModal() {
  const open = useWoStore((s) => s.createOpen);
  if (!open) return null;
  return <CreateInner />; // open될 때마다 새 상태로 마운트
}

function CreateInner() {
  const close = useWoStore((s) => s.closeCreate);
  const create = useWoStore((s) => s.createOrder);

  const [method, setMethod] = useState<WoOrigin>('사용자 직접');
  const [srcKey, setSrcKey] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<WorkOrder>>({ domain: '예지 보전', priority: 'P3', dept: '보전팀' });
  const [startAt, setStartAt] = useState('');
  const [dueAt, setDueAt] = useState('');
  const [preview, setPreview] = useState<Preview | null>(null);

  const sel = 'h-9 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[0.84rem] outline-none focus:border-[var(--border-strong)]';
  const patch = (p: Partial<WorkOrder>) => setForm((f) => ({ ...f, ...p }));

  const pickMethod = (id: WoOrigin) => { setMethod(id); setSrcKey(null); if (id === '사용자 직접') setForm({ domain: '예지 보전', priority: 'P3', dept: '보전팀' }); };

  const pickEvent = (e: EventSrc) => { setSrcKey(e.id); setForm((f) => ({ ...f, title: `${e.title} 대응`, domain: e.domain, type: e.type, priority: riskToPriority(e.risk), related: [{ kind: '이벤트', label: e.id, module: e.module }], event: { id: e.id, risk: e.risk, aiVerdict: '이상 징후 감지', aiConfidence: 84, occurredAt: '방금', module: e.module, sensors: [] } })); };
  const pickDraft = (d: DraftSrc, i: number) => { setSrcKey(`draft-${i}`); setForm((f) => ({ ...f, title: d.title, domain: d.domain, type: d.type, priority: d.priority, desc: d.desc, related: d.related })); };
  const pickRecur = (r: RecurSrc, i: number) => { setSrcKey(`recur-${i}`); setForm((f) => ({ ...f, title: r.title, domain: r.domain, type: r.type, priority: r.priority })); };

  const due = parseSchedule(dueAt);
  const start = parseSchedule(startAt);
  const ok = (form.title ?? '').trim().length > 0;

  const submit = () => {
    create({ ...form, origin: method, dueAbs: due?.abs, dueRemainMin: due?.remainMin ?? null, plannedStart: start?.abs });
  };

  const applyPreview = () => {
    if (!preview) return;
    if (preview.type === 'event') pickEvent(preview.data);
    else if (preview.type === 'draft') pickDraft(preview.data, AI_DRAFTS.indexOf(preview.data));
    else pickRecur(preview.data, RECURRING.indexOf(preview.data));
    setPreview(null);
  };

  return (
    <>
    <Modal open onClose={close} widthClass="w-[640px]" title="작업 지시 생성"
      footer={<>
        <button onClick={close} className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-[0.84rem] font-medium hover:bg-[var(--surface-2)]">취소</button>
        <button onClick={submit} disabled={!ok} className="rounded-lg px-3.5 py-2 text-[0.84rem] font-semibold text-[var(--accent-fg)] disabled:opacity-40" style={{ background: 'var(--accent)' }}>생성</button>
      </>}>
      <div className="grid gap-4">
        {/* 생성 방식 */}
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          {METHODS.map((m) => (
            <button key={m.id} onClick={() => pickMethod(m.id)}
              className={cn('flex flex-col items-center gap-1 rounded-xl border px-2 py-2.5 text-[0.74rem] font-medium transition-colors',
                method === m.id ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]' : 'border-[var(--border)] text-[var(--fg-muted)] hover:bg-[var(--surface-2)]')}>
              <Icon name={m.icon} size={16} />{m.label}
            </button>
          ))}
        </div>

        {/* 방식별 소스 선택 */}
        {method === '이벤트 생성' ? (
          <SourceBox icon="siren" title="연결할 이벤트 선택" hint="선택하면 도메인·대상·유형·우선순위가 자동으로 채워집니다. 미리보기로 먼저 확인하세요.">
            {EVENTS.map((e) => (
              <SrcRow key={e.id} active={srcKey === e.id} onClick={() => pickEvent(e)} onPreview={() => setPreview({ type: 'event', data: e })}
                title={e.title} sub={`${e.id} · ${e.domain}`} right={<WfBadge tone={e.risk === 'CRITICAL' || e.risk === 'HIGH' ? 'red' : e.risk === 'MEDIUM' ? 'amber' : 'blue'} icon="alert-octagon">{e.risk}</WfBadge>} />
            ))}
          </SourceBox>
        ) : null}
        {method === 'AI 비서 초안' ? (
          <SourceBox icon="bot" title="AI 비서 초안 선택" hint="선택하면 제목·내용·대상까지 초안 전체가 로드됩니다. 미리보기로 먼저 확인하세요.">
            {AI_DRAFTS.map((d, i) => (
              <SrcRow key={i} active={srcKey === `draft-${i}`} onClick={() => pickDraft(d, i)} onPreview={() => setPreview({ type: 'draft', data: d })}
                title={d.title} sub={`${d.domain} · ${d.type}`} right={<WfBadge tone="violet" icon="sparkles">{d.priority}</WfBadge>} />
            ))}
          </SourceBox>
        ) : null}
        {method === '정기 작업' ? (
          <SourceBox icon="calendar-clock" title="정기 작업 템플릿 선택" hint="선택하면 항목이 복제되고 일정만 새로 지정합니다. 미리보기로 먼저 확인하세요.">
            {RECURRING.map((r, i) => (
              <SrcRow key={i} active={srcKey === `recur-${i}`} onClick={() => pickRecur(r, i)} onPreview={() => setPreview({ type: 'recur', data: r })}
                title={r.title} sub={`${r.domain} · ${r.type}`} right={<span className="text-[0.72rem] text-[var(--fg-muted)]">{r.cycle}</span>} />
            ))}
          </SourceBox>
        ) : null}

        <Field label="제목"><input value={form.title ?? ''} onChange={(e) => patch({ title: e.target.value })} placeholder="작업 지시 제목" className={sel} /></Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="도메인"><select value={form.domain} onChange={(e) => patch({ domain: e.target.value as WoDomain })} className={sel}>{DOMAINS.map((d) => <option key={d}>{d}</option>)}</select></Field>
          <Field label="작업 유형"><input value={form.type ?? ''} onChange={(e) => patch({ type: e.target.value })} placeholder="예: 정밀 점검" className={sel} /></Field>
          <Field label="우선순위"><select value={form.priority} onChange={(e) => patch({ priority: e.target.value as WoPriority })} className={sel}>{PRIORITIES.map((p) => <option key={p}>{p}</option>)}</select></Field>
          <Field label="담당 부서"><select value={form.dept} onChange={(e) => patch({ dept: e.target.value })} className={sel}>{DEPTS.map((d) => <option key={d}>{d}</option>)}</select></Field>
          <Field label="담당자" hint="미입력 시 배정 대기"><input value={form.assignee ?? ''} onChange={(e) => patch({ assignee: e.target.value || null })} placeholder="담당자 이름" className={sel} /></Field>
          <div />
          {/* 일정 — 커스텀 날짜·시간 선택기로 통일 */}
          <Field label="시작 예정일" hint="선택"><WfDateTime value={startAt} min={nowLocal()} onChange={setStartAt} placeholder="시작 일시 선택" /></Field>
          <Field label="완료 예정일" hint={due ? `${due.abs} · ${due.remainMin < 0 ? `${Math.abs(due.remainMin)}분 지남` : '기한 설정됨'}` : '선택'}>
            <WfDateTime value={dueAt} min={startAt || nowLocal()} onChange={setDueAt} placeholder="완료 일시 선택" />
          </Field>
        </div>
        <Field label="작업 내용"><textarea value={form.desc ?? ''} onChange={(e) => patch({ desc: e.target.value })} rows={3} className={cn(sel, 'h-auto resize-none py-2')} /></Field>
      </div>
    </Modal>

    <SourcePreview preview={preview} onClose={() => setPreview(null)} onSelect={applyPreview} />
    </>
  );
}

function SourceBox({ icon, title, hint, children }: { icon: string; title: string; hint: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/40 p-2.5">
      <div className="mb-1.5 flex items-center gap-1.5 px-0.5 text-[0.78rem] font-semibold"><Icon name={icon} size={14} className="text-[var(--accent)]" />{title}</div>
      <p className="mb-2 px-0.5 text-[0.72rem] text-[var(--fg-subtle)] break-keep">{hint}</p>
      <div className="grid max-h-40 gap-1.5 overflow-y-auto">{children}</div>
    </div>
  );
}

function SrcRow({ active, onClick, onPreview, title, sub, right }: { active: boolean; onClick: () => void; onPreview: () => void; title: string; sub: string; right: React.ReactNode }) {
  return (
    <div className={cn('flex items-center gap-1 rounded-lg border transition-colors',
      active ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : 'border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-2)]')}>
      <button onClick={onClick} className="flex min-w-0 flex-1 items-center justify-between gap-2 px-3 py-2 text-left">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[0.82rem] font-medium break-keep">{active ? <Icon name="check-circle" size={13} className="shrink-0 text-[var(--accent)]" /> : null}{title}</div>
          <div className="text-[0.72rem] text-[var(--fg-subtle)]">{sub}</div>
        </div>
        <span className="shrink-0">{right}</span>
      </button>
      <button onClick={onPreview} title="미리보기" className="mr-1.5 grid h-7 w-7 shrink-0 place-items-center rounded-md text-[var(--fg-subtle)] hover:bg-[var(--surface-2)] hover:text-[var(--fg)]">
        <Icon name="eye" size={14} />
      </button>
    </div>
  );
}

/* ── 소스 미리보기 모달 ─────────────────────────────────────────────────────── */
function SourcePreview({ preview, onClose, onSelect }: { preview: Preview | null; onClose: () => void; onSelect: () => void }) {
  if (!preview) return null;

  let icon: string, headBadge: React.ReactNode, rows: { label: string; value: string }[], desc: string, note: string;
  if (preview.type === 'event') {
    const e = preview.data;
    icon = 'siren';
    headBadge = <WfBadge tone={e.risk === 'CRITICAL' || e.risk === 'HIGH' ? 'red' : e.risk === 'MEDIUM' ? 'amber' : 'blue'} icon="alert-octagon">{e.risk}</WfBadge>;
    rows = [{ label: '이벤트 번호', value: e.id }, { label: '도메인', value: e.domain }, { label: '작업 유형', value: e.type }, { label: '권장 우선순위', value: riskToPriority(e.risk) }];
    desc = ''; note = '이 이벤트로 작성하면 도메인·대상·유형·우선순위가 자동으로 채워집니다.';
  } else if (preview.type === 'draft') {
    const d = preview.data;
    icon = 'bot';
    headBadge = <WfBadge tone="violet" icon="sparkles">{d.priority}</WfBadge>;
    rows = [{ label: '도메인', value: d.domain }, { label: '작업 유형', value: d.type }, { label: '우선순위', value: d.priority }, { label: '관련 대상', value: d.related.map((r) => `${r.kind} ${r.label}`).join(', ') || '—' }];
    desc = d.desc; note = 'AI 비서가 근거를 바탕으로 작성한 초안입니다. 등록 전 내용을 확인하세요.';
  } else {
    const r = preview.data;
    icon = 'calendar-clock';
    headBadge = <WfBadge tone="blue" icon="refresh-cw">{r.cycle}</WfBadge>;
    rows = [{ label: '도메인', value: r.domain }, { label: '작업 유형', value: r.type }, { label: '우선순위', value: r.priority }, { label: '반복 주기', value: r.cycle }];
    desc = ''; note = '템플릿을 복제해 새 작업 지시를 만들고 일정만 새로 지정합니다.';
  }
  const title = preview.type === 'event' ? preview.data.title : preview.type === 'draft' ? preview.data.title : preview.data.title;

  return (
    <Modal open onClose={onClose} widthClass="w-[440px]"
      title={<span className="flex items-center gap-2"><Icon name={icon} size={16} className="text-[var(--fg-muted)]" />미리보기</span>}
      footer={<>
        <button onClick={onClose} className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-[0.84rem] font-medium hover:bg-[var(--surface-2)]">닫기</button>
        <button onClick={onSelect} className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-[0.84rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}><Icon name="check" size={14} />이 소스로 작성</button>
      </>}>
      <div className="grid gap-3">
        <div className="flex items-start justify-between gap-2">
          <div className="text-[0.95rem] font-semibold break-keep">{title}</div>
          <span className="shrink-0">{headBadge}</span>
        </div>
        {desc ? <p className="rounded-lg bg-[var(--surface-2)] px-3 py-2.5 text-[0.82rem] leading-relaxed break-keep">{desc}</p> : null}
        <div className="divide-y divide-[var(--border)] overflow-hidden rounded-xl border border-[var(--border)]">
          {rows.map((r) => (
            <div key={r.label} className="flex items-center justify-between gap-3 px-3 py-2 text-[0.83rem]">
              <span className="shrink-0 text-[var(--fg-subtle)]">{r.label}</span>
              <span className="min-w-0 truncate text-right font-medium">{r.value}</span>
            </div>
          ))}
        </div>
        <p className="flex items-start gap-1.5 text-[0.74rem] text-[var(--fg-subtle)] break-keep"><Icon name="info" size={13} className="mt-0.5 shrink-0" />{note}</p>
      </div>
    </Modal>
  );
}
