/**
 * ============================================================================
 * 파일: src/modules/workflow/rules/components/KpiCards.tsx
 * 목적: 업무 진행 설정 핵심 현황 6종 + 목록 모달
 * 설명: ①활성 규칙 ②비활성 규칙 ③오늘 실행 ④실행 실패 ⑤승인 대기 ⑥최근 7일 자동
 *       생성 작업. ①②④⑤는 클릭 시 규칙 목록 모달을 연다. 값은 kpi(rules 파생)에서만 읽는다.
 * 주요 export: KpiCards, KpiModal
 * ============================================================================
 */
import type { ReactNode } from 'react';
import { Card } from '@/shared/ui/Card';
import { Modal } from '@/shared/ui/Modal';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { WfBadge } from '../../shared/bits';
import { useRulesStore, type RulesKpiFilter } from '../store';
import { RULE_STATUS, type AutoRule } from '../mock';

function KpiCard({ icon, tone, title, value, unit, valueTone, caption, onClick }: { icon: string; tone: string; title: string; value: string; unit?: string; valueTone?: string; caption: ReactNode; onClick?: () => void }) {
  return (
    <Card onClick={onClick} className={cn('flex flex-col p-4 transition-colors', onClick && 'cursor-pointer hover:border-[var(--border-strong)]')}>
      <div className="flex items-center gap-2">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg" style={{ background: `var(--${tone}-soft)`, color: `var(--${tone})` }}><Icon name={icon} size={16} strokeWidth={2} /></span>
        <span className="text-[0.8rem] font-medium text-[var(--fg-muted)] break-keep">{title}</span>
      </div>
      <div className="mt-3 flex items-baseline justify-center gap-1"><span className="tnum text-[1.7rem] font-semibold leading-none tracking-tight" style={valueTone ? { color: `var(--${valueTone})` } : undefined}>{value}</span>{unit ? <span className="text-[0.82rem] font-medium text-[var(--fg-muted)]">{unit}</span> : null}</div>
      <div className="mt-2 text-center text-[0.74rem] text-[var(--fg-subtle)]">{caption}</div>
    </Card>
  );
}

export function KpiCards() {
  const kpi = useRulesStore((s) => s.data.kpi);
  const setF = useRulesStore((s) => s.setKpiFilter);
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
      <KpiCard icon="play-circle" tone="green" title="활성 규칙" value={`${kpi.active}`} unit="개" caption="자동 실행 중" onClick={() => setF('active')} />
      <KpiCard icon="pause-circle" tone="neutral" title="비활성 규칙" value={`${kpi.inactive}`} unit="개" caption="초안·중지 포함" onClick={() => setF('inactive')} />
      <KpiCard icon="zap" tone="blue" title="오늘 실행" value={`${kpi.todayRuns}`} unit="회" caption="전체 규칙 합계" />
      <KpiCard icon="alert-triangle" tone="red" title="실행 실패" value={`${kpi.failed}`} unit="건" valueTone={kpi.failed > 0 ? 'red' : undefined} caption="재시도·중지 확인" onClick={() => setF('failed')} />
      <KpiCard icon="shield-question" tone="amber" title="승인 대기" value={`${kpi.approvalWait}`} unit="건" valueTone={kpi.approvalWait > 0 ? 'amber' : undefined} caption="승인 후 실행" onClick={() => setF('approvalWait')} />
      <KpiCard icon="clipboard-list" tone="violet" title="최근 7일 자동 생성" value={`${kpi.weekAutoWo}`} unit="건" caption="자동화가 만든 작업" />
    </div>
  );
}

const cols: Column<AutoRule>[] = [
  { header: '규칙명', className: 'min-w-[200px]', cell: (r) => <div><div className="font-medium break-keep">{r.name}</div><div className="tnum text-[0.72rem] text-[var(--fg-subtle)]">{r.id} · {r.domain}</div></div> },
  { header: '트리거', cell: (r) => <span className="whitespace-nowrap text-[0.78rem] text-[var(--fg-muted)]">{r.trigger}</span> },
  { header: '상태', cell: (r) => <WfBadge tone={RULE_STATUS[r.status].tone} icon={RULE_STATUS[r.status].icon}>{r.status}</WfBadge> },
  { header: '최근 결과', cell: (r) => <span className="text-[0.78rem]">{r.lastResult}</span> },
  { header: '실행 횟수', cell: (r) => <span className="tnum text-[0.78rem] text-[var(--fg-muted)]">{r.runCount}</span> },
];

const FILTERS: Record<Exclude<RulesKpiFilter, null>, { title: string; pred: (r: AutoRule) => boolean }> = {
  active: { title: '활성 규칙', pred: (r) => r.status === '활성' },
  inactive: { title: '비활성 규칙', pred: (r) => ['비활성', '초안', '일시 중지'].includes(r.status) },
  failed: { title: '실행 실패 규칙', pred: (r) => r.lastResult === '실패' || r.status === '오류' },
  approvalWait: { title: '승인 대기 규칙', pred: (r) => r.lastResult === '승인 대기' },
};

export function KpiModal() {
  const kpiFilter = useRulesStore((s) => s.kpiFilter);
  const rules = useRulesStore((s) => s.data.rules);
  const setF = useRulesStore((s) => s.setKpiFilter);
  const openEditor = useRulesStore((s) => s.openEditor);
  if (!kpiFilter) return null;
  const conf = FILTERS[kpiFilter];
  const rows = rules.filter(conf.pred);
  return (
    <Modal open onClose={() => setF(null)} widthClass="w-[860px]" title={<span className="flex items-center gap-2">{conf.title}<span className="tnum rounded-md bg-[var(--surface-2)] px-1.5 py-0.5 text-[0.74rem] font-semibold text-[var(--fg-muted)]">{rows.length}개</span></span>}>
      <div className="-mx-1">{rows.length ? <DataTable columns={cols} rows={rows} align="center" pageSize={8} unit="개" onRowClick={(r) => { setF(null); openEditor(r.id); }} /> : <div className="py-10 text-center text-[0.86rem] text-[var(--fg-muted)]">해당 규칙이 없습니다.</div>}</div>
    </Modal>
  );
}
