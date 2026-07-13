/**
 * ============================================================================
 * 파일: src/modules/workflow/work-orders/components/OrderDrawer.tsx
 * 목적: 작업 지시 상세 드로어 (탭 + 업무 수행 액션)
 * 설명: 개요·관련 이벤트·작업 절차·진행 기록·첨부·완료 결과·변경 이력을 탭으로
 *       보여주고, 하단 고정 액션 바에서 상태에 맞는 업무 수행(배정·시작·중단·재개·
 *       완료 요청·완료 승인·재작업·기한 변경·취소·메모)을 제공한다. 완료는 요청→검토
 *       →승인으로 즉시 최종 완료되지 않는다. 위험 액션(취소)은 인라인 확인을 거친다.
 *       관련 이벤트/설비는 원본 모듈로 이동할 수 있다(navStore).
 * 주요 export: OrderDrawer
 * ============================================================================
 */
import { useState } from 'react';
import { Drawer } from '@/shared/ui/Drawer';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { WfBadge } from '../../shared/bits';
import { WfDateTime, nowLocal, parseSchedule } from '../../shared/DateTime';
import { useWoStore } from '../store';
import { CLOSED_STATUSES, ACTIVE_STATUSES, type WorkOrder, type RelatedTarget } from '../mock';
import { StatusBadge, PriorityBadge, DomainBadge, OriginBadge, SlaBadge, DueCell, ReportStageBadge } from './bits';
import { PeekModal, type Peek } from './RelatedPeek';

type Tab = 'overview' | 'event' | 'procedure' | 'progress' | 'files' | 'result' | 'history';
const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'overview', label: '개요', icon: 'file-text' },
  { id: 'event', label: '관련 이벤트', icon: 'siren' },
  { id: 'procedure', label: '작업 절차', icon: 'clipboard-list' },
  { id: 'progress', label: '진행 기록', icon: 'history' },
  { id: 'files', label: '첨부 자료', icon: 'paperclip' },
  { id: 'result', label: '완료 결과', icon: 'check-circle' },
  { id: 'history', label: '변경 이력', icon: 'git-compare' },
];

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3 py-1.5 text-[0.82rem]">
      <dt className="w-24 shrink-0 text-[var(--fg-subtle)]">{label}</dt>
      <dd className="min-w-0 flex-1 break-keep">{children}</dd>
    </div>
  );
}

export function OrderDrawer() {
  const selectedId = useWoStore((s) => s.selectedId);
  const order = useWoStore((s) => s.data.orders.find((o) => o.id === s.selectedId) ?? null);
  const close = useWoStore((s) => s.closeOrder);
  const [tab, setTab] = useState<Tab>('overview');

  const [peek, setPeek] = useState<Peek | null>(null);
  if (!selectedId || !order) return null;
  const active = TABS.find((t) => t.id === tab)!;

  return (
    <>
      <Drawer
        open onClose={() => { setPeek(null); close(); }} widthClass="w-[480px]"
        title={<span className="flex items-center gap-2"><StatusBadge s={order.status} /><span className="truncate">{order.title}</span></span>}
        subtitle={<span className="tnum">{order.id} · {order.dept}</span>}
        footer={<ActionBar order={order} />}
      >
        <div className="flex gap-3">
          {/* 세로 아이콘 탭 레일 — 탭 개수와 무관하게 폭 고정 */}
          <nav className="flex shrink-0 flex-col gap-1">
            {TABS.map((t) => (
              <button key={t.id} onClick={() => setTab(t.id)} title={t.label} aria-label={t.label}
                className={cn('grid h-9 w-9 place-items-center rounded-lg transition-colors',
                  tab === t.id ? 'bg-[var(--accent-soft)] text-[var(--accent)]' : 'text-[var(--fg-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--fg)]')}>
                <Icon name={t.icon} size={16} />
              </button>
            ))}
          </nav>

          {/* 콘텐츠 */}
          <div className="min-w-0 flex-1">
            <div className="mb-3 flex items-center gap-1.5 text-[0.84rem] font-semibold"><Icon name={active.icon} size={14} className="text-[var(--accent)]" />{active.label}</div>
            {tab === 'overview' ? <Overview order={order} onPeek={setPeek} /> : null}
            {tab === 'event' ? <EventTab order={order} onPeek={setPeek} /> : null}
            {tab === 'procedure' ? <ProcedureTab order={order} /> : null}
            {tab === 'progress' ? <ProgressTab order={order} /> : null}
            {tab === 'files' ? <FilesTab order={order} /> : null}
            {tab === 'result' ? <ResultTab order={order} /> : null}
            {tab === 'history' ? <ProgressTab order={order} history /> : null}
          </div>
        </div>
      </Drawer>

      {/* 관련 대상·이벤트 상세 미리보기 (페이지 이동 없음) */}
      <PeekModal peek={peek} onClose={() => setPeek(null)} />
    </>
  );
}

/** 개요 요약 타일 (라벨 위 · 값 아래) */
function MiniStat({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2">
      <div className="text-[0.68rem] text-[var(--fg-subtle)]">{label}</div>
      <div className="mt-1 text-[0.82rem] font-medium break-keep">{children}</div>
    </div>
  );
}

/** 단일 컬럼 정보 행 (테두리 리스트 내부) */
function InfoRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 px-3 py-2 text-[0.82rem]">
      <span className="shrink-0 text-[var(--fg-subtle)]">{label}</span>
      <span className="min-w-0 truncate text-right font-medium">{children}</span>
    </div>
  );
}

function Overview({ order, onPeek }: { order: WorkOrder; onPeek: (p: Peek) => void }) {
  const done = CLOSED_STATUSES.includes(order.status);
  return (
    <div className="grid gap-3.5">
      {/* 배지 요약 스트립 */}
      <div className="flex flex-wrap gap-1.5">
        <DomainBadge d={order.domain} />
        <PriorityBadge p={order.priority} />
        <OriginBadge o={order.origin} />
      </div>

      {order.desc ? <p className="rounded-lg bg-[var(--surface-2)] px-3 py-2.5 text-[0.82rem] leading-relaxed break-keep">{order.desc}</p> : null}

      {/* 기한·유형·SLA·보고 요약 타일 */}
      <div className="grid grid-cols-2 gap-2">
        <MiniStat label="작업 기한"><DueCell dueAbs={order.dueAbs} remainMin={order.dueRemainMin} done={done} /></MiniStat>
        <MiniStat label="작업 유형">{order.type}</MiniStat>
        <MiniStat label="SLA"><SlaBadge s={order.sla} /></MiniStat>
        <MiniStat label="보고 단계"><ReportStageBadge stage={order.reportStage} /></MiniStat>
      </div>

      {/* 담당·생성 단일 컬럼 리스트 */}
      <div className="divide-y divide-[var(--border)] overflow-hidden rounded-xl border border-[var(--border)]">
        <InfoRow label="담당 부서">{order.dept}</InfoRow>
        <InfoRow label="담당자">{order.assignee ?? <span className="text-[var(--amber)]">미지정</span>}</InfoRow>
        <InfoRow label="생성자">{order.creator}</InfoRow>
        <InfoRow label="생성 시각"><span className="tnum">{order.createdAt}</span></InfoRow>
        <InfoRow label="시작 시각"><span className="tnum">{order.startedAt ?? '—'}</span></InfoRow>
      </div>

      {order.related.length ? (
        <div>
          <div className="mb-1.5 text-[0.76rem] font-semibold text-[var(--fg-muted)]">관련 대상</div>
          <div className="flex flex-wrap gap-1.5">
            {order.related.map((r) => <RelatedChip key={r.kind + r.label} target={r} onPeek={onPeek} />)}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function RelatedChip({ target, onPeek }: { target: RelatedTarget; onPeek: (p: Peek) => void }) {
  return (
    <button onClick={() => onPeek({ type: 'related', target })}
      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-[0.76rem] hover:bg-[var(--surface-2)]">
      <span className="text-[var(--fg-subtle)]">{target.kind}</span><span className="font-medium">{target.label}</span>
      <Icon name="eye" size={12} className="text-[var(--fg-subtle)]" />
    </button>
  );
}

function EventTab({ order, onPeek }: { order: WorkOrder; onPeek: (p: Peek) => void }) {
  const e = order.event;
  if (!e) return <div className="py-8 text-center text-[0.82rem] text-[var(--fg-muted)]">연결된 이벤트가 없습니다. (사용자·정기 작업 등)</div>;
  const riskTone = e.risk === 'CRITICAL' ? 'red' : e.risk === 'HIGH' ? 'red' : e.risk === 'MEDIUM' ? 'amber' : 'blue';
  return (
    <div className="grid gap-3">
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
        <div className="flex items-center justify-between">
          <span className="tnum text-[0.84rem] font-semibold">{e.id}</span>
          <WfBadge tone={riskTone} icon="alert-octagon">{e.risk}</WfBadge>
        </div>
        <dl className="mt-2">
          <Row label="AI 판정">{e.aiVerdict}</Row>
          <Row label="AI 신뢰도"><span className="tnum font-semibold">{e.aiConfidence}%</span></Row>
          <Row label="발생 시각"><span className="tnum">{e.occurredAt}</span></Row>
          <Row label="주요 센서">{e.sensors.join(' · ')}</Row>
        </dl>
        <button onClick={() => onPeek({ type: 'event', event: e })} className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-soft)] px-2.5 py-1.5 text-[0.78rem] font-medium text-[var(--accent)] hover:opacity-90">
          <Icon name="eye" size={13} />이벤트 상세 보기
        </button>
      </div>
    </div>
  );
}

function ProcedureTab({ order }: { order: WorkOrder }) {
  const p = order.procedure;
  if (!p) return <div className="py-8 text-center text-[0.82rem] text-[var(--fg-muted)]">등록된 작업 절차가 없습니다.</div>;
  const Group = ({ icon, title, items }: { icon: string; title: string; items: string[] }) =>
    items.length ? (
      <div><div className="mb-1 flex items-center gap-1.5 text-[0.76rem] font-semibold text-[var(--fg-muted)]"><Icon name={icon} size={13} />{title}</div>
        <ul className="grid gap-0.5 pl-1 text-[0.82rem]">{items.map((s, i) => <li key={i} className="flex gap-1.5 break-keep"><span className="text-[var(--fg-subtle)]">·</span>{s}</li>)}</ul></div>
    ) : null;
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-1.5">
        {p.needStop ? <WfBadge tone="amber" icon="power">설비 정지 필요</WfBadge> : <WfBadge tone="green" icon="check">정지 불필요</WfBadge>}
        {p.needApproval ? <WfBadge tone="red" icon="shield-question">승인 필요</WfBadge> : <WfBadge tone="green" icon="check">승인 불필요</WfBadge>}
      </div>
      <Group icon="check-square" title="작업 전 확인사항" items={p.pre} />
      <Group icon="list-ordered" title="작업 단계" items={p.steps} />
      {p.checklist.length ? (
        <div><div className="mb-1 flex items-center gap-1.5 text-[0.76rem] font-semibold text-[var(--fg-muted)]"><Icon name="list-checks" size={13} />체크리스트</div>
          <div className="grid gap-1">{p.checklist.map((c, i) => (
            <div key={i} className="flex items-center gap-2 text-[0.82rem]"><Icon name={c.done ? 'check-circle' : 'circle'} size={15} className={c.done ? 'text-[var(--green)]' : 'text-[var(--fg-subtle)]'} /><span className={c.done ? 'text-[var(--fg-muted)] line-through' : ''}>{c.text}</span></div>
          ))}</div></div>
      ) : null}
      <Group icon="wrench" title="필요 공구" items={p.tools} />
      <Group icon="package" title="필요 부품" items={p.parts} />
      <Group icon="shield-alert" title="안전 주의사항" items={p.safety} />
    </div>
  );
}

function ProgressTab({ order, history }: { order: WorkOrder; history?: boolean }) {
  const addProgress = useWoStore((s) => s.addProgress);
  const [memo, setMemo] = useState('');
  const logs = order.progress;
  return (
    <div className="grid gap-3">
      <ol className="relative grid gap-3 pl-4">
        <span className="absolute bottom-1 left-[5px] top-1 w-px bg-[var(--border)]" />
        {logs.map((l, i) => (
          <li key={i} className="relative">
            <span className="absolute -left-[11px] top-1 h-2 w-2 rounded-full bg-[var(--accent)] ring-2 ring-[var(--bg)]" />
            <div className="flex items-center gap-2 text-[0.8rem]"><span className="font-medium">{l.kind}</span><span className="tnum text-[0.72rem] text-[var(--fg-subtle)]">{l.time}</span><span className="text-[0.72rem] text-[var(--fg-subtle)]">· {l.actor}</span></div>
            {l.note ? <div className="mt-0.5 text-[0.78rem] text-[var(--fg-muted)] break-keep">{l.note}</div> : null}
          </li>
        ))}
      </ol>
      {!history && !CLOSED_STATUSES.includes(order.status) ? (
        <div className="flex gap-2">
          <input value={memo} onChange={(e) => setMemo(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && memo.trim()) { addProgress(order.id, memo.trim()); setMemo(''); } }}
            placeholder="진행 메모 추가" className="min-w-0 flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[0.82rem] outline-none focus:border-[var(--border-strong)]" />
          <button onClick={() => { if (memo.trim()) { addProgress(order.id, memo.trim()); setMemo(''); } }} className="rounded-lg px-3 py-2 text-[0.8rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>추가</button>
        </div>
      ) : null}
    </div>
  );
}

function FilesTab({ order }: { order: WorkOrder }) {
  if (!order.attachments.length) return <div className="py-8 text-center text-[0.82rem] text-[var(--fg-muted)]">첨부 자료가 없습니다.</div>;
  return (
    <div className="grid grid-cols-2 gap-2">
      {order.attachments.map((a, i) => (
        <div key={i} className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2">
          <div className="grid h-20 place-items-center rounded-lg bg-[var(--surface-2)] text-[var(--fg-subtle)]"><Icon name={a.kind === '영상' ? 'video' : a.kind === '문서' || a.kind === '보고서' ? 'file-text' : 'image'} size={22} /></div>
          <div className="mt-1.5 text-[0.72rem] font-medium text-[var(--fg-muted)]">{a.kind}</div>
          <div className="truncate text-[0.7rem] text-[var(--fg-subtle)]" title={a.name}>{a.name}</div>
        </div>
      ))}
    </div>
  );
}

function ResultTab({ order }: { order: WorkOrder }) {
  const r = order.result;
  if (!r) return <div className="py-8 text-center text-[0.82rem] text-[var(--fg-muted)]">완료 결과가 아직 입력되지 않았습니다. (완료 요청 시 입력)</div>;
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-1.5">
        <WfBadge tone={r.abnormal ? 'amber' : 'green'} icon={r.abnormal ? 'alert-triangle' : 'check'}>{r.abnormal ? '이상 확인' : '이상 없음'}</WfBadge>
        <WfBadge tone={r.normalized ? 'green' : 'red'} icon={r.normalized ? 'check-circle' : 'x-circle'}>{r.normalized ? '정상화 완료' : '정상화 미완'}</WfBadge>
        <WfBadge tone={r.aiHit ? 'green' : 'neutral'} icon="bot">{r.aiHit ? 'AI 판단 적중' : 'AI 판단 불일치'}</WfBadge>
        {r.needRework ? <WfBadge tone="red" icon="rotate-ccw">재작업 필요</WfBadge> : null}
      </div>
      <dl>
        <Row label="발견 원인">{r.cause}</Row>
        <Row label="수행 조치">{r.action}</Row>
        <Row label="교체 부품">{r.parts}</Row>
        <Row label="작업 시간"><span className="tnum">{r.workMin}분</span> · 설비 정지 <span className="tnum">{r.stopMin}분</span></Row>
        <Row label="다음 점검일"><span className="tnum">{r.nextCheck}</span></Row>
        <Row label="검토자">{r.reviewer}</Row>
      </dl>
    </div>
  );
}

/* ── 하단 액션 바 (상태별 업무 수행) ────────────────────────────────────────── */

function ActionBar({ order }: { order: WorkOrder }) {
  const setStatus = useWoStore((s) => s.setStatus);
  const openAssign = useWoStore((s) => s.openAssign);
  const changeDue = useWoStore((s) => s.changeDue);
  const notify = useWoStore((s) => s.notify);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const s = order.status;
  const closed = CLOSED_STATUSES.includes(s);

  const Primary = ({ icon, label, onClick, tone = 'accent' }: { icon: string; label: string; onClick: () => void; tone?: string }) => (
    <button onClick={onClick} className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-[0.82rem] font-semibold text-[var(--accent-fg)]"
      style={{ background: tone === 'accent' ? 'var(--accent)' : `var(--${tone})` }}><Icon name={icon} size={14} />{label}</button>
  );
  const Secondary = ({ icon, label, onClick, danger }: { icon: string; label: string; onClick: () => void; danger?: boolean }) => (
    <button onClick={onClick} className={cn('inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-[0.82rem] font-medium hover:bg-[var(--surface-2)]', danger ? 'border-[var(--red)]/40 text-[var(--red)]' : 'border-[var(--border)]')}><Icon name={icon} size={14} />{label}</button>
  );

  if (closed) return <div className="text-[0.78rem] text-[var(--fg-muted)]">이 작업은 {s} 상태입니다. 추가 조치가 필요하면 새 작업 지시를 생성하세요.</div>;

  return (
    <div className="flex w-full flex-wrap items-center gap-2">
      {/* 상태별 주 액션 */}
      {(s === '배정 대기' || s === '초안') && <Primary icon="user-plus" label="담당자 배정" onClick={() => openAssign(order.id)} />}
      {s === '승인 대기' && <span className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--amber-soft)] px-3 py-2 text-[0.8rem] font-medium text-[var(--amber)]"><Icon name="shield-question" size={14} />승인 대기 중 — 승인자 처리 필요</span>}
      {(s === '작업 대기' || s === '재작업' || s === '일시 중단') && <Primary icon="play" label={s === '일시 중단' ? '작업 재개' : '작업 시작'} onClick={() => setStatus(order.id, '진행 중', s === '일시 중단' ? '작업 재개' : '')} />}
      {ACTIVE_STATUSES.includes(s) && <>
        <Primary icon="clipboard-check" label="완료 요청" onClick={() => setStatus(order.id, '완료 검토', '작업 완료 — 검토 요청')} />
        <Secondary icon="pause" label="일시 중단" onClick={() => setStatus(order.id, '일시 중단')} />
      </>}
      {s === '완료 검토' && <>
        <Primary icon="check-circle" label="완료 승인" tone="green" onClick={() => setStatus(order.id, '완료', '검토자 완료 승인 — 원본 이벤트 정상화 반영')} />
        <Secondary icon="rotate-ccw" label="재작업 요청" danger onClick={() => setStatus(order.id, '재작업', '완료 검토 반려')} />
      </>}

      <div className="ml-auto flex items-center gap-2">
        {/* 기한 변경 — 날짜·시간 선택 모달 */}
        <WfDateTime value="" min={nowLocal()} onChange={(v) => { const p = parseSchedule(v); if (p) changeDue(order.id, p.abs, p.remainMin); }}
          renderTrigger={(open) => (
            <button onClick={open} className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] px-3 py-2 text-[0.82rem] font-medium hover:bg-[var(--surface-2)]"><Icon name="calendar" size={14} />기한 변경</button>
          )} />
        {order.reportStage === 0 && (s === '지연' || (order.dueRemainMin !== null && order.dueRemainMin < 0)) ? (
          <Secondary icon="siren" label="보고 단계 실행" onClick={() => notify('단계별 보고를 수동 실행했습니다.')} />
        ) : null}
        {!confirmCancel ? <Secondary icon="x-circle" label="작업 취소" danger onClick={() => setConfirmCancel(true)} /> : (
          <span className="flex items-center gap-1.5">
            <span className="text-[0.76rem] text-[var(--fg-muted)]">취소할까요?</span>
            <button onClick={() => setStatus(order.id, '취소', '작업 취소')} className="rounded-lg bg-[var(--red)] px-2.5 py-1.5 text-[0.78rem] font-semibold text-white">취소 확정</button>
            <button onClick={() => setConfirmCancel(false)} className="rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-[0.78rem] font-medium">유지</button>
          </span>
        )}
      </div>
    </div>
  );
}
