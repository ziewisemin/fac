/**
 * ============================================================================
 * 파일: src/modules/ai-models/assistant/components/KpiCards.tsx
 * 목적: AI 비서 핵심 현황 카드 6종 + 목록 모달
 * 설명: ①AI 비서 상태 ②연결된 업무 도구 ③허용 액션 ④승인 필요 액션 ⑤오늘 요청 수
 *       ⑥실행 실패·차단 수. ②~⑥은 클릭하면 KPI 파생 술어와 1:1 동일한 목록 모달을
 *       연다(카드 숫자 = 목록 개수). ①상태는 목록이 없어 클릭하지 않는다. 값은
 *       store.data.kpi(단일 진실원본 파생)에서만 읽는다.
 * 주요 export: KpiCards, KpiModal
 * ============================================================================
 */
import type { ReactNode } from 'react';
import { Card } from '@/shared/ui/Card';
import { Modal } from '@/shared/ui/Modal';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { Icon } from '@/shared/ui/Icon';
import { StatusPill } from '@/shared/ui/StatusPill';
import { cn } from '@/shared/utils/cn';
import { useAssistantStore } from '../store';
import { ASSISTANT_STATE, type Tool, type ActionPolicy } from '../mock';
import { CategoryBadge, TierPill } from './bits';
import { requestColumns } from './ExecutionHistory';

function KpiCard({ icon, tone, title, titleHint, value, unit, valueTone, children, onClick }: {
  icon: string; tone: string; title: string; titleHint?: string; value: string; unit?: string; valueTone?: string; children: ReactNode; onClick?: () => void;
}) {
  return (
    <Card onClick={onClick} className={cn('flex flex-col p-4 transition-colors', onClick && 'cursor-pointer hover:border-[var(--border-strong)]')}>
      <div className="flex items-center gap-2">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg" style={{ background: `var(--${tone}-soft)`, color: `var(--${tone})` }}>
          <Icon name={icon} size={16} strokeWidth={2} />
        </span>
        <span className="text-[0.8rem] font-medium text-[var(--fg-muted)] break-keep" title={titleHint}>{title}</span>
      </div>
      <div className="mt-3 flex items-baseline justify-center gap-1">
        <span className="tnum text-[1.6rem] font-semibold leading-none tracking-tight" style={valueTone ? { color: `var(--${valueTone})` } : undefined}>{value}</span>
        {unit ? <span className="text-[0.82rem] font-medium text-[var(--fg-muted)]">{unit}</span> : null}
      </div>
      <div className="mt-2 text-center text-[0.74rem] text-[var(--fg-muted)]">{children}</div>
    </Card>
  );
}

function Sub({ label, value, tone }: { label: string; value: string | number; tone: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: `var(--${tone})` }} />
      {label} <span className="tnum font-semibold text-[var(--fg)]">{value}</span>
    </span>
  );
}

export function KpiCards() {
  const kpi = useAssistantStore((s) => s.data.kpi);
  const setKpi = useAssistantStore((s) => s.setKpiFilter);
  const st = ASSISTANT_STATE[kpi.state];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      {/* ① AI 비서 상태 (목록 없음) */}
      <KpiCard icon={st.icon} tone={st.tone === 'neutral' ? 'blue' : st.tone} title="AI 비서 상태" titleHint="사용 중 / 일시 중지 / 연결 오류" value={st.label} valueTone={st.tone === 'neutral' ? undefined : st.tone}>
        <span className="text-[var(--fg-subtle)]">LLM·백엔드 도구 연결 기준</span>
      </KpiCard>

      {/* ② 연결된 업무 도구 */}
      <KpiCard icon="wrench" tone="blue" title="연결된 업무 도구" titleHint="백엔드에 연결된 조회·화면·작성·실행 도구 수" value={`${kpi.connectedTools}`} unit="개" onClick={() => setKpi('tools')}>
        <span className="text-[var(--fg-subtle)]">금지 도구 제외 · 클릭하여 목록</span>
      </KpiCard>

      {/* ③ 허용 액션 */}
      <KpiCard icon="list-checks" tone="green" title="허용 액션" titleHint="AI 비서가 수행할 수 있도록 허용된 액션 수" value={`${kpi.allowedActions}`} unit="개" onClick={() => setKpi('actions')}>
        <span className="text-[var(--fg-subtle)]">실행 금지 제외 · 클릭하여 목록</span>
      </KpiCard>

      {/* ④ 승인 필요 액션 */}
      <KpiCard icon="shield-check" tone="amber" title="승인 필요 액션" titleHint="관리자 승인 후에만 실행되는 액션 수" value={`${kpi.approvalActions}`} unit="개" onClick={() => setKpi('approval')}>
        <span className="text-[var(--fg-subtle)]">관리자 승인 후 · 클릭하여 목록</span>
      </KpiCard>

      {/* ⑤ 오늘 요청 수 */}
      <KpiCard icon="message-square" tone="violet" title="오늘 요청 수" titleHint="AI 비서로 오늘 접수된 자연어 요청 수" value={`${kpi.todayRequests}`} unit="건" onClick={() => setKpi('requests')}>
        <span className="flex flex-wrap justify-center gap-x-3 gap-y-0.5">
          <Sub label="실패·차단" value={kpi.failBlocked} tone={kpi.failBlocked > 0 ? 'red' : 'green'} />
        </span>
      </KpiCard>

      {/* ⑥ 실행 실패·차단 수 */}
      <KpiCard icon="shield-alert" tone="red" title="실행 실패·차단" titleHint="실패했거나 권한·정책으로 차단된 요청 수" value={`${kpi.failBlocked}`} unit="건" valueTone={kpi.failBlocked > 0 ? 'red' : undefined} onClick={() => setKpi('failBlocked')}>
        <span className="text-[var(--fg-subtle)]">권한·정책·도구 오류 포함</span>
      </KpiCard>
    </div>
  );
}

/* ── KPI 목록 모달 ────────────────────────────────────────────────────────── */

const toolColumns: Column<Tool>[] = [
  { header: '도구', className: 'text-left', cell: (t) => <span className="font-medium break-keep">{t.name}</span> },
  { header: '분류', cell: (t) => <CategoryBadge category={t.category} /> },
  { header: '연결', cell: (t) => <StatusPill tone={t.connected ? 'green' : 'neutral'}>{t.connected ? '연결됨' : '미연결'}</StatusPill> },
  { header: '사용', cell: (t) => <StatusPill tone={t.enabled ? 'green' : 'neutral'}>{t.enabled ? '사용' : '미사용'}</StatusPill> },
  { header: '설명', className: 'text-left', cell: (t) => <span className="text-[0.78rem] text-[var(--fg-muted)] break-keep">{t.desc}</span> },
];

const actionColumns: Column<ActionPolicy>[] = [
  { header: '액션', className: 'text-left', cell: (a) => <span className="font-medium break-keep">{a.name}</span> },
  { header: '승인 등급', cell: (a) => <TierPill tier={a.tier} /> },
  { header: '허용', cell: (a) => <StatusPill tone={a.allowed ? 'green' : 'red'}>{a.allowed ? '허용' : '금지'}</StatusPill> },
  { header: '설명', className: 'text-left', cell: (a) => <span className="text-[0.78rem] text-[var(--fg-muted)] break-keep">{a.desc}</span> },
];

export function KpiModal() {
  const kpiFilter = useAssistantStore((s) => s.kpiFilter);
  const setKpiFilter = useAssistantStore((s) => s.setKpiFilter);
  const tools = useAssistantStore((s) => s.data.tools);
  const actions = useAssistantStore((s) => s.data.actions);
  const requests = useAssistantStore((s) => s.data.requests);

  if (!kpiFilter) return null;
  const close = () => setKpiFilter(null);

  let title: string;
  let badge: string;
  let body: ReactNode;
  let width = 'w-[960px]';

  if (kpiFilter === 'tools') {
    const rows = tools.filter((t) => t.connected);
    title = '연결된 업무 도구'; badge = `${rows.length}개`;
    body = <DataTable columns={toolColumns} rows={rows} align="center" pageSize={10} unit="개" />;
  } else if (kpiFilter === 'actions') {
    const rows = actions.filter((a) => a.allowed);
    title = '허용 액션'; badge = `${rows.length}개`;
    body = <DataTable columns={actionColumns} rows={rows} align="center" pageSize={10} unit="개" />;
  } else if (kpiFilter === 'approval') {
    const rows = actions.filter((a) => a.tier === '관리자 승인 후');
    title = '승인 필요 액션'; badge = `${rows.length}개`;
    body = <DataTable columns={actionColumns} rows={rows} align="center" pageSize={10} unit="개" />;
  } else if (kpiFilter === 'requests') {
    title = '오늘 요청 이력'; badge = `${requests.length}건`; width = 'w-[1180px]';
    body = <DataTable columns={requestColumns} rows={requests} align="center" pageSize={6} unit="건" />;
  } else {
    const rows = requests.filter((r) => r.result === '실패' || r.result === '차단');
    title = '실행 실패·차단 요청'; badge = `${rows.length}건`; width = 'w-[1180px]';
    body = rows.length ? <DataTable columns={requestColumns} rows={rows} align="center" pageSize={8} unit="건" /> : <div className="py-10 text-center text-[0.86rem] text-[var(--fg-muted)]">실패·차단된 요청이 없습니다.</div>;
  }

  return (
    <Modal open onClose={close} widthClass={width} title={
      <span className="flex items-center gap-2">
        {title}
        <span className="tnum rounded-md bg-[var(--surface-2)] px-1.5 py-0.5 text-[0.74rem] font-semibold text-[var(--fg-muted)]">{badge}</span>
      </span>
    }>
      <div className="-mx-1">{body}</div>
    </Modal>
  );
}
