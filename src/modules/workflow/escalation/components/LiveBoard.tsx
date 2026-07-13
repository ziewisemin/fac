/**
 * ============================================================================
 * 파일: src/modules/workflow/escalation/components/LiveBoard.tsx
 * 목적: 진행 중 보고 현황 · 알림 채널 상태 · 보고 실행 이력
 * 설명: 현재 실행 중인 단계별 보고 흐름을 단계 인디케이터·타이밍·수신자·확인 여부와
 *       함께 보여주고, 확인 처리·다음 단계 즉시 실행·종료 액션을 제공한다. 알림 채널
 *       상태와 보고 실행 이력(발송/수신 확인/실패/응답 없음)도 함께 표시한다.
 * 주요 export: LiveBoard, ChannelStatusCard, HistoryCard
 * ============================================================================
 */
import { useEffect, useState } from 'react';
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { WfBadge, HeadTitle, EmptyState } from '../../shared/bits';
import { PeekModal, type PeekTarget } from '../../shared/peek';
import { useEscStore } from '../store';
import { REPORT_STATE, CHANNEL_TONE, type LiveEsc, type ChannelStatus, type EscExec } from '../mock';

/** 대상 ID 문자열 → 미리보기 대상 (EVT=이벤트 / WO=작업 지시) */
function toPeek(target: string, targetType?: string, sub?: string): PeekTarget {
  const kind = targetType === '작업 지시' || target.startsWith('WO') ? '작업 지시' : '이벤트';
  return { kind, id: target, sub };
}

/** 0~3단계 인디케이터 */
function StageDots({ current, state }: { current: number; state: string }) {
  const done = state === '수신 확인' || state === '종료';
  return (
    <div className="flex items-center gap-1">
      {[0, 1, 2, 3].map((n) => (
        <span key={n} className={cn('h-2 w-2 rounded-full', n < current ? 'bg-[var(--fg-muted)]' : n === current ? (done ? 'bg-[var(--green)]' : state === '응답 없음' ? 'bg-[var(--red)]' : 'bg-[var(--accent)]') : 'bg-[var(--surface-2)]')} />
      ))}
    </div>
  );
}

function LiveRow({ l, onPeek }: { l: LiveEsc; onPeek: (t: PeekTarget) => void }) {
  const confirm = useEscStore((s) => s.confirmStage);
  const advance = useEscStore((s) => s.advanceStage);
  const end = useEscStore((s) => s.endReport);
  const m = REPORT_STATE[l.state];
  const ended = l.state === '종료' || l.state === '수신 확인';
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[0.84rem] font-medium">
            <button onClick={() => onPeek(toPeek(l.target, l.targetType))} className="inline-flex items-center gap-1 rounded hover:text-[var(--accent)]" title="대상 상세 보기">
              <span className="tnum">{l.target}</span><Icon name="eye" size={12} className="text-[var(--fg-subtle)]" />
            </button>
            <span className="rounded bg-[var(--surface-2)] px-1 py-px text-[0.68rem] text-[var(--fg-muted)]">{l.targetType}</span>
          </div>
          <div className="mt-0.5 text-[0.72rem] text-[var(--fg-subtle)] break-keep">{l.policyName} · 담당 {l.assignee}</div>
        </div>
        <WfBadge tone={m.tone} icon={m.icon}>{l.state}</WfBadge>
      </div>

      <div className="mt-2 flex items-center gap-3">
        <StageDots current={l.currentStage} state={l.state} />
        <span className="text-[0.74rem] font-medium">{l.currentStage}단계 · {l.recipient}</span>
      </div>

      <div className="mt-2 grid grid-cols-3 gap-2 text-[0.7rem] text-[var(--fg-subtle)]">
        <div>최초 <span className="tnum text-[var(--fg-muted)]">{l.startedAt}</span></div>
        <div>마지막 알림 <span className="tnum text-[var(--fg-muted)]">{l.lastNotifiedAt}</span></div>
        <div>다음 단계 <span className="tnum text-[var(--fg-muted)]">{l.nextAt}</span></div>
      </div>

      {!ended && l.state !== '종료' ? (
        <div className="mt-2.5 flex flex-wrap justify-end gap-1.5">
          {l.currentStage < 3 ? <button onClick={() => advance(l.id)} className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-[0.76rem] font-medium hover:bg-[var(--surface-2)]"><Icon name="chevron-up" size={13} />다음 단계</button> : null}
          <button onClick={() => end(l.id)} className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-[0.76rem] font-medium hover:bg-[var(--surface-2)]"><Icon name="square" size={13} />종료</button>
          <button onClick={() => confirm(l.id)} className="inline-flex items-center gap-1 rounded-lg bg-[var(--green-soft)] px-2.5 py-1.5 text-[0.76rem] font-semibold text-[var(--green)]"><Icon name="check" size={13} />확인 처리</button>
        </div>
      ) : null}
    </div>
  );
}

const PAGE_SIZE = 6; // 진행 중 보고 현황: 페이지당 6건 (3열 × 2행)

export function LiveBoard() {
  const live = useEscStore((s) => s.data.live);
  const active = live.filter((l) => l.state !== '종료');
  const [peek, setPeek] = useState<PeekTarget | null>(null);
  const [page, setPage] = useState(1);

  useEffect(() => setPage(1), [live.length]);
  const totalPages = Math.max(1, Math.ceil(live.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * PAGE_SIZE;
  const view = live.slice(start, start + PAGE_SIZE);

  return (
    <Card className="flex flex-col">
      <CardHeader title={<HeadTitle icon="bell-ring">진행 중 보고 현황</HeadTitle>}
        actions={<span className="tnum rounded-md bg-[var(--surface-2)] px-1.5 py-0.5 text-[0.74rem] font-semibold text-[var(--fg-muted)]">{active.length}건</span>} />
      <CardBody className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {live.length ? view.map((l) => <LiveRow key={l.id} l={l} onPeek={setPeek} />) : <div className="sm:col-span-2 xl:col-span-3"><EmptyState icon="bell-off" title="진행 중인 보고가 없습니다." /></div>}
      </CardBody>
      {live.length > PAGE_SIZE ? (
        <div className="flex items-center justify-between gap-2 border-t border-[var(--border)] px-3 py-2.5">
          <span className="tnum text-[0.74rem] text-[var(--fg-subtle)]">총 {live.length}건 중 <span className="font-medium text-[var(--fg-muted)]">{start + 1}–{Math.min(start + PAGE_SIZE, live.length)}</span></span>
          <div className="flex items-center gap-1">
            <PageBtn disabled={safePage === 1} onClick={() => setPage(safePage - 1)}><Icon name="chevron-right" size={15} className="rotate-180" /></PageBtn>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <PageBtn key={p} active={p === safePage} onClick={() => setPage(p)}>{p}</PageBtn>
            ))}
            <PageBtn disabled={safePage === totalPages} onClick={() => setPage(safePage + 1)}><Icon name="chevron-right" size={15} /></PageBtn>
          </div>
        </div>
      ) : null}
      <PeekModal target={peek} onClose={() => setPeek(null)} />
    </Card>
  );
}

function PageBtn({ active, disabled, onClick, children }: { active?: boolean; disabled?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled}
      className={cn('inline-flex h-8 min-w-[2rem] items-center justify-center rounded-md px-2 text-[0.78rem] font-medium tabular-nums transition-colors',
        active ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'text-[var(--fg-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--fg)]',
        disabled && 'cursor-not-allowed opacity-40 hover:bg-transparent')}>
      {children}
    </button>
  );
}

export function ChannelStatusCard() {
  const channelStatus = useEscStore((s) => s.data.channelStatus);
  const notify = useEscStore((s) => s.notify);
  return (
    <Card className="flex flex-col">
      <CardHeader title={<HeadTitle icon="radio-tower">알림 채널 상태</HeadTitle>} />
      <CardBody className="grid gap-1.5">
        {channelStatus.map((c: ChannelStatus) => (
          <div key={c.name} className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2">
            <span className="text-[0.8rem] font-medium">{c.name}</span>
            <button onClick={() => c.state === '테스트 필요' ? notify(`${c.name} 채널을 테스트했습니다.`) : undefined}>
              <WfBadge tone={CHANNEL_TONE[c.state]} icon={c.state === '정상' ? 'check' : c.state === '실패' ? 'x' : c.state === '설정 없음' ? 'minus' : 'timer'}>{c.state}</WfBadge>
            </button>
          </div>
        ))}
      </CardBody>
    </Card>
  );
}

const histCols: Column<EscExec>[] = [
  { header: '시각', cell: (h) => <span className="tnum text-[0.78rem] text-[var(--fg-muted)]">{h.time}</span> },
  { header: '정책', cell: (h) => <span className="whitespace-nowrap text-[0.78rem]">{h.policy}</span> },
  { header: '대상', cell: (h) => <span className="tnum inline-flex items-center gap-1 text-[0.76rem] text-[var(--fg-muted)]">{h.target}<Icon name="eye" size={11} className="text-[var(--fg-subtle)]" /></span> },
  { header: '단계', cell: (h) => <span className="tnum text-[0.8rem] font-semibold">{h.stage}</span> },
  { header: '수신자', cell: (h) => <span className="whitespace-nowrap text-[0.78rem]">{h.recipient}</span> },
  { header: '채널', cell: (h) => <span className="text-[0.76rem] text-[var(--fg-muted)]">{h.channel}</span> },
  { header: '결과', cell: (h) => (
    <div className="grid justify-items-center gap-0.5">
      <WfBadge tone={h.result === '실패' || h.result === '응답 없음' ? 'red' : h.result === '수신 확인' ? 'green' : 'blue'} icon={h.result === '실패' ? 'x' : h.result === '수신 확인' ? 'check' : h.result === '응답 없음' ? 'bell-off' : 'send'}>{h.result}</WfBadge>
      {h.failReason ? <span className="max-w-[200px] text-[0.68rem] text-[var(--red)] break-keep">{h.failReason}</span> : null}
    </div>
  ) },
];

export function HistoryCard() {
  const history = useEscStore((s) => s.data.history);
  const [peek, setPeek] = useState<PeekTarget | null>(null);
  return (
    <Card className="flex flex-col">
      <CardHeader title={<HeadTitle icon="history">보고 실행 이력</HeadTitle>}
        actions={<span className="tnum rounded-md bg-[var(--surface-2)] px-1.5 py-0.5 text-[0.74rem] font-semibold text-[var(--fg-muted)]">{history.length}건</span>} />
      <CardBody className="p-0">
        {history.length ? <DataTable columns={histCols} rows={history} align="center" pageSize={8} unit="건" onRowClick={(h) => setPeek(toPeek(h.target))} /> : <EmptyState title="보고 실행 이력이 없습니다." />}
      </CardBody>
      <PeekModal target={peek} onClose={() => setPeek(null)} />
    </Card>
  );
}
