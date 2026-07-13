/**
 * ============================================================================
 * 파일: src/modules/workflow/rules/components/RuleEditor.tsx
 * 목적: 자동화 규칙 편집 드로어 (추가·수정·복제·삭제)
 * 설명: 기본 정보·트리거·조건·실행 액션·승인·예외/중복 방지·테스트·실행 이력을 탭으로
 *       편집한다. 고위험 액션이 포함되면 승인 없이 자동 실행할 수 없음을 경고한다.
 *       테스트 탭은 Mock 입력으로 트리거/조건 충족·실행 예정 액션·승인 필요·차단 사유를
 *       시뮬레이션한다. editorId가 바뀌면 remount로 폼을 새로 초기화한다.
 * 주요 export: RuleEditor
 * ============================================================================
 */
import { useState } from 'react';
import { Drawer } from '@/shared/ui/Drawer';
import { Icon } from '@/shared/ui/Icon';
import { Toggle } from '@/shared/ui/Toggle';
import { cn } from '@/shared/utils/cn';
import { WfBadge } from '../../shared/bits';
import { PeekModal, type PeekTarget } from '../../shared/peek';
import { useRulesStore } from '../store';
import { TRIGGERS, ACTIONS, ACTION_BY_ID, APPROVAL_LEVELS, APPROVAL_TONE, type AutoRule, type ApprovalLevel } from '../mock';

const NEW_RULE: AutoRule = {
  id: '', name: '', desc: '', domain: '전체', trigger: '이벤트 생성', conditions: [], condMode: '모두 충족',
  actions: [], approval: '사용자 확인 후', priority: 3, status: '초안', owner: '자동화 관리자', lastRun: '—', lastResult: '없음', runCount: 0,
  suppressMin: 10, maxRuns: 0, nightBlock: false, holidayBlock: false, skipIfWoExists: true, minConfidence: 70, retry: true, maxRetry: 3, history: [], version: 1,
};

type Tab = 'basic' | 'trigger' | 'cond' | 'action' | 'approval' | 'guard' | 'test' | 'history';
const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'basic', label: '기본 정보', icon: 'info' }, { id: 'trigger', label: '트리거', icon: 'zap' }, { id: 'cond', label: '조건', icon: 'filter' },
  { id: 'action', label: '실행 액션', icon: 'play' }, { id: 'approval', label: '승인', icon: 'shield-check' }, { id: 'guard', label: '예외·중복', icon: 'shield' },
  { id: 'test', label: '테스트', icon: 'flask-conical' }, { id: 'history', label: '실행 이력', icon: 'history' },
];
const DOMAINS = ['전체', '품질 검사', '예지 보전', '안전 관리', '환경 관리', '자원 순환', '시스템 관리'];

export function RuleEditor() {
  const editorId = useRulesStore((s) => s.editorId);
  if (!editorId) return null;
  return <Form key={editorId} editorId={editorId} />;
}

function Form({ editorId }: { editorId: string }) {
  const rules = useRulesStore((s) => s.data.rules);
  const close = useRulesStore((s) => s.closeEditor);
  const save = useRulesStore((s) => s.saveRule);
  const del = useRulesStore((s) => s.deleteRule);
  const dup = useRulesStore((s) => s.duplicateRule);

  const isNew = editorId === 'new';
  const src = isNew ? NEW_RULE : rules.find((r) => r.id === editorId) ?? NEW_RULE;
  const [d, setD] = useState<AutoRule>(src);
  const [tab, setTab] = useState<Tab>('basic');
  const [confirmDel, setConfirmDel] = useState(false);
  const [peek, setPeek] = useState<PeekTarget | null>(null);
  const patch = (p: Partial<AutoRule>) => setD((x) => ({ ...x, ...p }));

  const highAuto = d.actions.some((a) => ACTION_BY_ID[a]?.highRisk) && d.approval === '자동 실행';
  const nameOk = d.name.trim().length > 0;
  const sel = 'h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[0.84rem] outline-none focus:border-[var(--border-strong)]';

  return (
    <Drawer open onClose={close} widthClass="w-[560px]"
      title={<span className="flex items-center gap-2"><Icon name="workflow" size={16} className="text-[var(--accent)]" />{isNew ? '규칙 추가' : '규칙 편집'}</span>}
      subtitle={isNew ? '자동화 규칙을 정의합니다' : `${d.id} · v${d.version}`}
      footer={
        <div className="flex items-center justify-between gap-2">
          {!isNew ? (
            confirmDel ? (
              <span className="flex items-center gap-1.5"><span className="text-[0.76rem] text-[var(--fg-muted)]">삭제?</span>
                <button onClick={() => del(d.id)} className="rounded-lg bg-[var(--red)] px-2.5 py-1.5 text-[0.78rem] font-semibold text-white">삭제</button>
                <button onClick={() => setConfirmDel(false)} className="rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-[0.78rem] font-medium">취소</button></span>
            ) : (
              <span className="flex gap-1.5">
                <button onClick={() => dup(d.id)} className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-[0.78rem] font-medium hover:bg-[var(--surface-2)]"><Icon name="copy" size={13} />복제</button>
                <button onClick={() => setConfirmDel(true)} className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-[0.78rem] font-medium text-[var(--red)] hover:bg-[var(--surface-2)]"><Icon name="trash-2" size={13} />삭제</button>
              </span>
            )
          ) : <span />}
          <span className="flex gap-2">
            <button onClick={close} className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-[0.82rem] font-medium hover:bg-[var(--surface-2)]">취소</button>
            <button onClick={() => save(d)} disabled={!nameOk} className="rounded-lg px-3.5 py-1.5 text-[0.82rem] font-semibold text-[var(--accent-fg)] disabled:opacity-40" style={{ background: 'var(--accent)' }}>{isNew ? '추가' : '저장'}</button>
          </span>
        </div>
      }>
      <div className="grid gap-4">
        <div className="flex gap-1 overflow-x-auto border-b border-[var(--border)] pb-px">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)} className={cn('inline-flex shrink-0 items-center gap-1 border-b-2 px-2.5 py-2 text-[0.78rem] font-medium -mb-px', tab === t.id ? 'border-[var(--accent)] text-[var(--accent)]' : 'border-transparent text-[var(--fg-muted)] hover:text-[var(--fg)]')}>
              <Icon name={t.icon} size={12} />{t.label}
            </button>
          ))}
        </div>

        {highAuto ? <div className="flex items-center gap-1.5 rounded-lg bg-[var(--red-soft)] px-3 py-2 text-[0.76rem] font-medium text-[var(--red)]"><Icon name="shield-alert" size={14} />고위험 액션은 자동 실행할 수 없습니다. 저장 시 승인 요청으로 전환됩니다.</div> : null}

        {tab === 'basic' ? (
          <div className="grid gap-3">
            <label className="grid gap-1"><span className="text-[0.76rem] font-medium text-[var(--fg-muted)]">규칙명</span><input value={d.name} onChange={(e) => patch({ name: e.target.value })} placeholder="예: 고위험 이벤트 대응" className={sel} /></label>
            <label className="grid gap-1"><span className="text-[0.76rem] font-medium text-[var(--fg-muted)]">설명</span><textarea value={d.desc} onChange={(e) => patch({ desc: e.target.value })} rows={2} className={cn(sel, 'h-auto resize-none py-2')} /></label>
            <div className="grid grid-cols-2 gap-3">
              <label className="grid gap-1"><span className="text-[0.76rem] font-medium text-[var(--fg-muted)]">적용 도메인</span><select value={d.domain} onChange={(e) => patch({ domain: e.target.value })} className={sel}>{DOMAINS.map((x) => <option key={x}>{x}</option>)}</select></label>
              <label className="grid gap-1"><span className="text-[0.76rem] font-medium text-[var(--fg-muted)]">담당자</span><input value={d.owner} onChange={(e) => patch({ owner: e.target.value })} className={sel} /></label>
              <label className="grid gap-1"><span className="text-[0.76rem] font-medium text-[var(--fg-muted)]">우선순위</span><select value={d.priority} onChange={(e) => patch({ priority: Number(e.target.value) })} className={sel}>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>P{n}</option>)}</select></label>
              <div className="grid gap-1"><span className="text-[0.76rem] font-medium text-[var(--fg-muted)]">사용 여부</span><div className="flex h-9 items-center"><Toggle checked={d.status === '활성'} label="사용" onChange={(v) => patch({ status: v ? '활성' : '비활성' })} /></div></div>
            </div>
          </div>
        ) : null}

        {tab === 'trigger' ? (
          <div className="grid gap-1.5">
            <span className="text-[0.76rem] font-medium text-[var(--fg-muted)]">언제 실행할지 (트리거)</span>
            <div className="grid grid-cols-2 gap-1.5">
              {TRIGGERS.map((t) => (
                <button key={t} onClick={() => patch({ trigger: t })} className={cn('rounded-lg border px-2.5 py-2 text-left text-[0.78rem] font-medium', d.trigger === t ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]' : 'border-[var(--border)] text-[var(--fg-muted)] hover:bg-[var(--surface-2)]')}>{t}</button>
              ))}
            </div>
          </div>
        ) : null}

        {tab === 'cond' ? (
          <div className="grid gap-3">
            <div className="flex items-center gap-2">
              <span className="text-[0.76rem] font-medium text-[var(--fg-muted)]">조건 결합</span>
              <div className="inline-flex overflow-hidden rounded-lg border border-[var(--border)]">
                {(['모두 충족', '하나 이상'] as const).map((m) => <button key={m} onClick={() => patch({ condMode: m })} className={cn('px-3 py-1.5 text-[0.78rem] font-medium', d.condMode === m ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'hover:bg-[var(--surface-2)]')}>{m}</button>)}
              </div>
            </div>
            {d.conditions.map((c, i) => (
              <div key={i} className="flex items-center gap-1.5">
                <input value={c.field} onChange={(e) => { const cs = [...d.conditions]; cs[i] = { ...c, field: e.target.value }; patch({ conditions: cs }); }} placeholder="필드" className="h-9 flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 text-[0.8rem] outline-none" />
                <input value={c.op} onChange={(e) => { const cs = [...d.conditions]; cs[i] = { ...c, op: e.target.value }; patch({ conditions: cs }); }} placeholder="=" className="h-9 w-12 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 text-center text-[0.8rem] outline-none" />
                <input value={c.value} onChange={(e) => { const cs = [...d.conditions]; cs[i] = { ...c, value: e.target.value }; patch({ conditions: cs }); }} placeholder="값" className="h-9 flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 text-[0.8rem] outline-none" />
                <button onClick={() => patch({ conditions: d.conditions.filter((_, j) => j !== i) })} className="grid h-9 w-9 place-items-center rounded-lg border border-[var(--border)] text-[var(--red)] hover:bg-[var(--surface-2)]"><Icon name="trash-2" size={13} /></button>
              </div>
            ))}
            <button onClick={() => patch({ conditions: [...d.conditions, { field: '', op: '=', value: '' }] })} className="inline-flex items-center gap-1 self-start rounded-lg border border-dashed border-[var(--border)] px-3 py-1.5 text-[0.78rem] font-medium text-[var(--fg-muted)] hover:bg-[var(--surface-2)]"><Icon name="plus" size={13} />조건 추가</button>
          </div>
        ) : null}

        {tab === 'action' ? (
          <div className="grid gap-3">
            {(['알림', '업무', '고위험'] as const).map((g) => (
              <div key={g}>
                <div className="mb-1.5 flex items-center gap-1.5 text-[0.76rem] font-semibold text-[var(--fg-muted)]">{g} 계열{g === '고위험' ? <WfBadge tone="red" icon="shield-alert">자동 실행 금지</WfBadge> : null}</div>
                <div className="grid grid-cols-2 gap-1.5">
                  {ACTIONS.filter((a) => a.group === g).map((a) => {
                    const on = d.actions.includes(a.id);
                    return <button key={a.id} onClick={() => patch({ actions: on ? d.actions.filter((x) => x !== a.id) : [...d.actions, a.id] })}
                      className={cn('inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[0.76rem] font-medium', on ? (a.highRisk ? 'border-[var(--red)] bg-[var(--red-soft)] text-[var(--red)]' : 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]') : 'border-[var(--border)] text-[var(--fg-muted)] hover:bg-[var(--surface-2)]')}>
                      <Icon name={on ? 'check' : a.icon} size={13} />{a.label}</button>;
                  })}
                </div>
              </div>
            ))}
          </div>
        ) : null}

        {tab === 'approval' ? (
          <div className="grid gap-1.5">
            <span className="text-[0.76rem] font-medium text-[var(--fg-muted)]">누가 확인/승인할지</span>
            {APPROVAL_LEVELS.map((lv) => (
              <button key={lv} onClick={() => patch({ approval: lv as ApprovalLevel })} className={cn('flex items-center justify-between rounded-lg border px-3 py-2 text-[0.82rem] font-medium', d.approval === lv ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : 'border-[var(--border)] hover:bg-[var(--surface-2)]')}>
                {lv}<WfBadge tone={APPROVAL_TONE[lv]} icon={lv === '자동 실행' ? 'zap' : 'shield-check'}>{lv === '자동 실행' ? '즉시' : '승인 후'}</WfBadge>
              </button>
            ))}
          </div>
        ) : null}

        {tab === 'guard' ? (
          <div className="grid gap-3">
            <NumRow label="동일 이벤트 재실행 억제" unit="분" value={d.suppressMin} step={5} onChange={(v) => patch({ suppressMin: v })} />
            <NumRow label="최대 실행 횟수(0=무제한)" unit="회" value={d.maxRuns} step={1} onChange={(v) => patch({ maxRuns: v })} />
            <NumRow label="AI 신뢰도 미만 실행 금지" unit="%" value={d.minConfidence} step={5} onChange={(v) => patch({ minConfidence: v })} />
            <GuardToggle label="야간 실행 제한" on={d.nightBlock} onChange={() => patch({ nightBlock: !d.nightBlock })} />
            <GuardToggle label="휴일 실행 제한" on={d.holidayBlock} onChange={() => patch({ holidayBlock: !d.holidayBlock })} />
            <GuardToggle label="관련 작업 이미 존재 시 생성 금지" on={d.skipIfWoExists} onChange={() => patch({ skipIfWoExists: !d.skipIfWoExists })} />
            <div className="mt-1 border-t border-[var(--border)] pt-3">
              <GuardToggle label="실패 시 자동 재시도" on={d.retry} onChange={() => patch({ retry: !d.retry })} />
              {d.retry ? <div className="mt-2"><NumRow label="최대 재시도 횟수" unit="회" value={d.maxRetry} step={1} onChange={(v) => patch({ maxRetry: v })} /></div> : null}
            </div>
          </div>
        ) : null}

        {tab === 'test' ? <TestTab rule={d} /> : null}

        {tab === 'history' ? (
          <div className="grid gap-2">
            {d.history.length ? d.history.map((h, i) => (
              <div key={i} className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2">
                <div className="flex items-center justify-between text-[0.8rem]"><span className="font-medium">{h.trigger}</span><WfBadge tone={h.result === '실패' ? 'red' : h.result === '승인 대기' ? 'amber' : 'green'} icon={h.result === '실패' ? 'x' : h.result === '승인 대기' ? 'clock' : 'check'}>{h.result}</WfBadge></div>
                <div className="mt-1 flex items-center justify-between text-[0.72rem] text-[var(--fg-subtle)]"><span className="tnum">{h.time} · {h.ms}ms</span><span>{h.actions.map((a) => ACTION_BY_ID[a]?.label ?? a).join(', ')}</span></div>
                {h.failReason ? <div className="mt-1 text-[0.72rem] text-[var(--red)]">{h.failReason}</div> : null}
                {h.wo ? (
                  <button onClick={() => setPeek({ kind: '작업 지시', id: h.wo! })} className="mt-1 inline-flex items-center gap-1 text-[0.72rem] font-medium text-[var(--accent)] hover:underline">
                    → 생성: {h.wo}<Icon name="eye" size={11} />
                  </button>
                ) : null}
              </div>
            )) : <div className="py-8 text-center text-[0.82rem] text-[var(--fg-muted)]">실행 이력이 없습니다.</div>}
          </div>
        ) : null}
      </div>
      <PeekModal target={peek} onClose={() => setPeek(null)} />
    </Drawer>
  );
}

function NumRow({ label, unit, value, step, onChange }: { label: string; unit: string; value: number; step: number; onChange: (v: number) => void }) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2">
      <span className="text-[0.8rem] text-[var(--fg-muted)] break-keep">{label}</span>
      <div className="flex items-center gap-2">
        <button onClick={() => onChange(Math.max(0, value - step))} className="grid h-7 w-7 place-items-center rounded-md border border-[var(--border)] hover:bg-[var(--surface-2)]"><Icon name="minus" size={12} /></button>
        <span className="tnum w-16 text-center text-[0.86rem] font-semibold">{value}<span className="ml-0.5 text-[0.68rem] font-normal text-[var(--fg-muted)]">{unit}</span></span>
        <button onClick={() => onChange(value + step)} className="grid h-7 w-7 place-items-center rounded-md border border-[var(--border)] hover:bg-[var(--surface-2)]"><Icon name="plus" size={12} /></button>
      </div>
    </div>
  );
}
function GuardToggle({ label, on, onChange }: { label: string; on: boolean; onChange: () => void }) {
  return <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2"><span className="text-[0.8rem] break-keep">{label}</span><Toggle checked={on} label={label} onChange={onChange} /></div>;
}

/* ── 테스트 탭 ─────────────────────────────────────────────────────────────── */
function TestTab({ rule }: { rule: AutoRule }) {
  const [risk, setRisk] = useState('CRITICAL');
  const [conf, setConf] = useState(85);
  const [night, setNight] = useState(false);
  const [result, setResult] = useState<null | { trig: boolean; cond: boolean; needApproval: boolean; blocked: string | null; actions: string[] }>(null);

  const run = () => {
    const trig = true; // 트리거 유형 매칭은 데모상 충족 가정
    const cond = rule.conditions.length === 0 ? true : (risk === 'CRITICAL' || risk === 'HIGH');
    let blocked: string | null = null;
    if (conf < rule.minConfidence) blocked = `AI 신뢰도 ${conf}% < 기준 ${rule.minConfidence}% — 실행 금지`;
    else if (night && rule.nightBlock) blocked = '야간 실행 제한에 걸림';
    const highRisk = rule.actions.some((a) => ACTION_BY_ID[a]?.highRisk);
    const needApproval = rule.approval !== '자동 실행' || highRisk;
    setResult({ trig, cond, needApproval, blocked, actions: rule.actions });
  };

  const sel = 'h-8 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 text-[0.8rem] outline-none';
  return (
    <div className="grid gap-3">
      <div className="grid gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
        <div className="flex items-center justify-between"><span className="text-[0.78rem] text-[var(--fg-muted)]">위험도</span><select value={risk} onChange={(e) => setRisk(e.target.value)} className={sel}>{['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].map((r) => <option key={r}>{r}</option>)}</select></div>
        <div className="flex items-center justify-between"><span className="text-[0.78rem] text-[var(--fg-muted)]">AI 신뢰도</span><div className="flex items-center gap-2"><input type="range" min={0} max={100} step={5} value={conf} onChange={(e) => setConf(Number(e.target.value))} className="accent-[var(--accent)]" /><span className="tnum w-10 text-right text-[0.8rem] font-semibold">{conf}%</span></div></div>
        <div className="flex items-center justify-between"><span className="text-[0.78rem] text-[var(--fg-muted)]">야간 시간대</span><Toggle checked={night} label="야간" onChange={setNight} /></div>
        <button onClick={run} className="mt-1 inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-[0.82rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}><Icon name="flask-conical" size={14} />테스트 실행</button>
      </div>
      {result ? (
        <div className="grid gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-[0.8rem]">
          <ResultRow ok={result.trig} label="트리거 충족" />
          <ResultRow ok={result.cond} label="조건 충족" />
          {result.blocked ? <div className="flex items-center gap-1.5 text-[var(--red)]"><Icon name="ban" size={14} />차단: {result.blocked}</div> : (
            <>
              <div className="flex items-center gap-1.5"><Icon name="play" size={14} className="text-[var(--accent)]" />실행 예정: {result.actions.map((a) => ACTION_BY_ID[a]?.label ?? a).join(', ') || '없음'}</div>
              <ResultRow ok={!result.needApproval} label={result.needApproval ? '승인 필요 — 승인 요청 생성' : '자동 실행'} warnWhenFalse />
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
function ResultRow({ ok, label, warnWhenFalse }: { ok: boolean; label: string; warnWhenFalse?: boolean }) {
  const color = ok ? 'var(--green)' : warnWhenFalse ? 'var(--amber)' : 'var(--red)';
  return <div className="flex items-center gap-1.5" style={{ color }}><Icon name={ok ? 'check-circle' : warnWhenFalse ? 'shield-question' : 'x-circle'} size={14} />{label}</div>;
}
