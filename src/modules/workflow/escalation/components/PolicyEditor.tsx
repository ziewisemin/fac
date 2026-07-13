/**
 * ============================================================================
 * 파일: src/modules/workflow/escalation/components/PolicyEditor.tsx
 * 목적: 단계별 보고 정책 편집 드로어 (추가·수정·삭제)
 * 설명: 기본 정보·보고 단계(수신자·지연·채널·반복·확인)·주간/야간/휴일 정책·알림 채널·
 *       종료 조건·테스트·실행 이력을 탭으로 편집한다. 테스트는 발생 시각·주야간·응답
 *       여부로 단계 전환과 예상 수신자·채널·종료 조건을 시뮬레이션한다. editorId가
 *       바뀌면 remount로 폼을 새로 초기화한다.
 * 주요 export: PolicyEditor
 * ============================================================================
 */
import { useState } from 'react';
import { Drawer } from '@/shared/ui/Drawer';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { WfBadge } from '../../shared/bits';
import { WfTime } from '../../shared/DateTime';
import { fmtRemain } from '../../shared/util';
import { useEscStore } from '../store';
import { CHANNELS, type EscPolicy, type Stage } from '../mock';

const NEW_POLICY: EscPolicy = {
  id: '', name: '', desc: '', domain: '전체', target: '', risk: 'HIGH', status: '초안',
  stages: [{ level: 0, name: '최초 담당자', startCond: '즉시', delayMin: 0, recipients: ['담당자'], channels: ['앱 알림'], repeat: 1, repeatMin: 5, needConfirm: true }],
  schedule: { dayStart: '08:00', dayEnd: '20:00', dayOwner: '', nightOwner: '', holidayOwner: '', backup: '', dutyLinked: true },
  channels: ['앱 알림'], endConds: ['이벤트 확인'], lastRun: '—', owner: '시스템 관리자', version: 1,
};

type Tab = 'basic' | 'stages' | 'schedule' | 'channel' | 'end' | 'test' | 'history';
const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'basic', label: '기본', icon: 'info' }, { id: 'stages', label: '보고 단계', icon: 'list-ordered' }, { id: 'schedule', label: '시간대', icon: 'clock' },
  { id: 'channel', label: '채널', icon: 'radio-tower' }, { id: 'end', label: '종료 조건', icon: 'square-check' }, { id: 'test', label: '테스트', icon: 'flask-conical' },
];
const DOMAINS = ['전체', '품질 검사', '예지 보전', '안전 관리', '환경 관리', '자원 순환'];
const RISKS = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];

export function PolicyEditor() {
  const editorId = useEscStore((s) => s.editorId);
  if (!editorId) return null;
  return <Form key={editorId} editorId={editorId} />;
}

function Form({ editorId }: { editorId: string }) {
  const policies = useEscStore((s) => s.data.policies);
  const close = useEscStore((s) => s.closeEditor);
  const save = useEscStore((s) => s.savePolicy);
  const del = useEscStore((s) => s.deletePolicy);

  const isNew = editorId === 'new';
  const src = isNew ? NEW_POLICY : policies.find((p) => p.id === editorId) ?? NEW_POLICY;
  const [d, setD] = useState<EscPolicy>(src);
  const [tab, setTab] = useState<Tab>('basic');
  const [confirmDel, setConfirmDel] = useState(false);
  const patch = (p: Partial<EscPolicy>) => setD((x) => ({ ...x, ...p }));
  const patchStage = (i: number, p: Partial<Stage>) => setD((x) => ({ ...x, stages: x.stages.map((s, j) => (j === i ? { ...s, ...p } : s)) }));

  const nameOk = d.name.trim().length > 0;
  const sel = 'h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[0.84rem] outline-none focus:border-[var(--border-strong)]';

  return (
    <Drawer open onClose={close} widthClass="w-[560px]"
      title={<span className="flex items-center gap-2"><Icon name="siren" size={16} className="text-[var(--accent)]" />{isNew ? '보고 정책 추가' : '보고 정책 편집'}</span>}
      subtitle={isNew ? '단계별 보고 흐름을 정의합니다' : `${d.id} · v${d.version}`}
      footer={
        <div className="flex items-center justify-between gap-2">
          {!isNew ? (confirmDel ? (
            <span className="flex items-center gap-1.5"><span className="text-[0.76rem] text-[var(--fg-muted)]">삭제?</span>
              <button onClick={() => del(d.id)} className="rounded-lg bg-[var(--red)] px-2.5 py-1.5 text-[0.78rem] font-semibold text-white">삭제</button>
              <button onClick={() => setConfirmDel(false)} className="rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-[0.78rem] font-medium">취소</button></span>
          ) : (
            <button onClick={() => setConfirmDel(true)} className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-[0.78rem] font-medium text-[var(--red)] hover:bg-[var(--surface-2)]"><Icon name="trash-2" size={13} />삭제</button>
          )) : <span />}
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

        {tab === 'basic' ? (
          <div className="grid gap-3">
            <label className="grid gap-1"><span className="text-[0.76rem] font-medium text-[var(--fg-muted)]">정책명</span><input value={d.name} onChange={(e) => patch({ name: e.target.value })} placeholder="예: CRITICAL 이벤트 보고" className={sel} /></label>
            <label className="grid gap-1"><span className="text-[0.76rem] font-medium text-[var(--fg-muted)]">설명</span><textarea value={d.desc} onChange={(e) => patch({ desc: e.target.value })} rows={2} className={cn(sel, 'h-auto resize-none py-2')} /></label>
            <div className="grid grid-cols-2 gap-3">
              <label className="grid gap-1"><span className="text-[0.76rem] font-medium text-[var(--fg-muted)]">적용 도메인</span><select value={d.domain} onChange={(e) => patch({ domain: e.target.value })} className={sel}>{DOMAINS.map((x) => <option key={x}>{x}</option>)}</select></label>
              <label className="grid gap-1"><span className="text-[0.76rem] font-medium text-[var(--fg-muted)]">위험도</span><select value={d.risk} onChange={(e) => patch({ risk: e.target.value })} className={sel}>{RISKS.map((x) => <option key={x}>{x}</option>)}</select></label>
              <label className="col-span-2 grid gap-1"><span className="text-[0.76rem] font-medium text-[var(--fg-muted)]">적용 대상</span><input value={d.target} onChange={(e) => patch({ target: e.target.value })} placeholder="예: CRITICAL 이벤트" className={sel} /></label>
            </div>
          </div>
        ) : null}

        {tab === 'stages' ? (
          <div className="grid gap-2.5">
            {d.stages.map((s, i) => (
              <div key={i} className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-[0.82rem] font-semibold"><WfBadge tone={s.level === 0 ? 'blue' : s.level >= 3 ? 'red' : 'amber'} icon="bell">{s.level}단계</WfBadge>{s.name}</span>
                  {d.stages.length > 1 ? <button onClick={() => patch({ stages: d.stages.filter((_, j) => j !== i) })} className="text-[var(--red)]"><Icon name="trash-2" size={14} /></button> : null}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="grid gap-0.5"><span className="text-[0.68rem] text-[var(--fg-subtle)]">단계명</span><input value={s.name} onChange={(e) => patchStage(i, { name: e.target.value })} className="h-8 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 text-[0.78rem] outline-none" /></label>
                  <label className="grid gap-0.5"><span className="text-[0.68rem] text-[var(--fg-subtle)]">시작 조건</span><input value={s.startCond} onChange={(e) => patchStage(i, { startCond: e.target.value })} className="h-8 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 text-[0.78rem] outline-none" /></label>
                  <label className="grid gap-0.5"><span className="text-[0.68rem] text-[var(--fg-subtle)]">지연(분)</span><input type="number" value={s.delayMin} onChange={(e) => patchStage(i, { delayMin: Number(e.target.value) })} className="h-8 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 text-[0.78rem] outline-none" /></label>
                  <label className="grid gap-0.5"><span className="text-[0.68rem] text-[var(--fg-subtle)]">수신자(쉼표)</span><input value={s.recipients.join(', ')} onChange={(e) => patchStage(i, { recipients: e.target.value.split(',').map((x) => x.trim()).filter(Boolean) })} className="h-8 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 text-[0.78rem] outline-none" /></label>
                </div>
                <div className="mt-2 flex flex-wrap gap-1">
                  {CHANNELS.map((ch) => { const on = s.channels.includes(ch); return (
                    <button key={ch} onClick={() => patchStage(i, { channels: on ? s.channels.filter((x) => x !== ch) : [...s.channels, ch] })}
                      className={cn('rounded-md border px-1.5 py-0.5 text-[0.7rem] font-medium', on ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]' : 'border-[var(--border)] text-[var(--fg-muted)]')}>{ch}</button>
                  ); })}
                </div>
              </div>
            ))}
            <button onClick={() => patch({ stages: [...d.stages, { level: d.stages.length, name: `${d.stages.length}단계`, startCond: '미확인 시', delayMin: 10, recipients: [], channels: ['SMS'], repeat: 1, repeatMin: 5, needConfirm: true }] })}
              className="inline-flex items-center gap-1 self-start rounded-lg border border-dashed border-[var(--border)] px-3 py-1.5 text-[0.78rem] font-medium text-[var(--fg-muted)] hover:bg-[var(--surface-2)]"><Icon name="plus" size={13} />단계 추가</button>
          </div>
        ) : null}

        {tab === 'schedule' ? (
          <div className="grid gap-3">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
              <div className="mb-2 text-[0.78rem] font-semibold text-[var(--fg-muted)]">주간 시간대</div>
              <div className="flex flex-wrap items-center gap-2">
                <WfTime value={d.schedule.dayStart} onChange={(v) => patch({ schedule: { ...d.schedule, dayStart: v } })} />
                <span className="text-[var(--fg-subtle)]">~</span>
                <WfTime value={d.schedule.dayEnd} onChange={(v) => patch({ schedule: { ...d.schedule, dayEnd: v } })} />
              </div>
            </div>
            {([['dayOwner', '주간 담당자'], ['nightOwner', '야간 당직자'], ['holidayOwner', '휴일 당직자'], ['backup', '대체 담당자']] as const).map(([k, label]) => (
              <label key={k} className="grid gap-1"><span className="text-[0.76rem] font-medium text-[var(--fg-muted)]">{label}</span>
                <input value={d.schedule[k]} onChange={(e) => patch({ schedule: { ...d.schedule, [k]: e.target.value } })} placeholder="미입력 시 미설정" className={sel} /></label>
            ))}
          </div>
        ) : null}

        {tab === 'channel' ? (
          <div className="grid gap-1.5">
            <span className="text-[0.76rem] font-medium text-[var(--fg-muted)]">이 정책에서 사용할 알림 채널</span>
            <div className="flex flex-wrap gap-1.5">
              {CHANNELS.map((ch) => { const on = d.channels.includes(ch); return (
                <button key={ch} onClick={() => patch({ channels: on ? d.channels.filter((x) => x !== ch) : [...d.channels, ch] })}
                  className={cn('inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[0.78rem] font-medium', on ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]' : 'border-[var(--border)] text-[var(--fg-muted)] hover:bg-[var(--surface-2)]')}>
                  <Icon name={on ? 'check' : 'plus'} size={12} />{ch}</button>
              ); })}
            </div>
          </div>
        ) : null}

        {tab === 'end' ? (
          <div className="grid gap-1.5">
            <span className="text-[0.76rem] font-medium text-[var(--fg-muted)]">보고 종료·재설정 조건</span>
            {['이벤트 확인', '담당자 응답', '작업 시작', '정상화 확인', '관리자 종료'].map((c) => { const on = d.endConds.includes(c); return (
              <button key={c} onClick={() => patch({ endConds: on ? d.endConds.filter((x) => x !== c) : [...d.endConds, c] })}
                className={cn('flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-[0.82rem]', on ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]' : 'border-[var(--border)] text-[var(--fg-muted)] hover:bg-[var(--surface-2)]')}>
                <Icon name={on ? 'check-square' : 'square'} size={15} />{c}</button>
            ); })}
          </div>
        ) : null}

        {tab === 'test' ? <TestTab policy={d} /> : null}
      </div>
    </Drawer>
  );
}

function TestTab({ policy }: { policy: EscPolicy }) {
  const [night, setNight] = useState(false);
  const [responded, setResponded] = useState(false);
  const [result, setResult] = useState<null | { stages: { level: number; at: number; recipient: string; channels: string[] }[]; end: string; owner: string }>(null);

  const run = () => {
    let acc = 0;
    const stages = policy.stages.map((s) => { acc += s.delayMin; return { level: s.level, at: acc, recipient: s.recipients.join('·') || '수신자 미설정', channels: s.channels }; });
    const cut = responded ? Math.min(2, stages.length) : stages.length;
    const owner = night ? (policy.schedule.nightOwner || '당직자 미설정 → 대체 수신자') : policy.schedule.dayOwner || '주간 담당자';
    setResult({ stages: stages.slice(0, cut), end: responded ? '담당자 응답으로 종료' : policy.endConds[0] ?? '관리자 종료', owner });
  };

  return (
    <div className="grid gap-3">
      <div className="grid gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
        <div className="flex items-center justify-between"><span className="text-[0.78rem] text-[var(--fg-muted)]">시간대</span>
          <div className="inline-flex overflow-hidden rounded-lg border border-[var(--border)]">
            <button onClick={() => setNight(false)} className={cn('px-3 py-1 text-[0.78rem]', !night ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : '')}>주간</button>
            <button onClick={() => setNight(true)} className={cn('px-3 py-1 text-[0.78rem]', night ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : '')}>야간</button>
          </div>
        </div>
        <div className="flex items-center justify-between"><span className="text-[0.78rem] text-[var(--fg-muted)]">담당자 응답</span>
          <div className="inline-flex overflow-hidden rounded-lg border border-[var(--border)]">
            <button onClick={() => setResponded(true)} className={cn('px-3 py-1 text-[0.78rem]', responded ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : '')}>응답</button>
            <button onClick={() => setResponded(false)} className={cn('px-3 py-1 text-[0.78rem]', !responded ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : '')}>무응답</button>
          </div>
        </div>
        <button onClick={run} className="mt-1 inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-[0.82rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}><Icon name="flask-conical" size={14} />단계 전환 시뮬레이션</button>
      </div>
      {result ? (
        <div className="grid gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
          <div className="text-[0.76rem] text-[var(--fg-muted)]">담당: <span className="font-medium text-[var(--fg)]">{result.owner}</span></div>
          <ol className="relative grid gap-2 pl-4">
            <span className="absolute bottom-1 left-[5px] top-1 w-px bg-[var(--border)]" />
            {result.stages.map((s) => (
              <li key={s.level} className="relative">
                <span className="absolute -left-[11px] top-1 h-2 w-2 rounded-full bg-[var(--accent)] ring-2 ring-[var(--bg)]" />
                <div className="text-[0.8rem]"><span className="font-medium">{s.level}단계 · {s.recipient}</span> <span className="tnum text-[0.72rem] text-[var(--fg-subtle)]">발생 +{fmtRemain(s.at).replace(' 남음', '')}</span></div>
                <div className="text-[0.72rem] text-[var(--fg-muted)]">채널: {s.channels.join(', ')}</div>
              </li>
            ))}
          </ol>
          <div className="flex items-center gap-1.5 text-[0.78rem] text-[var(--green)]"><Icon name="square-check" size={14} />{result.end}</div>
        </div>
      ) : null}
    </div>
  );
}
