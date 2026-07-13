/**
 * ============================================================================
 * 파일: src/modules/workflow/escalation/components/KpiCards.tsx
 * 목적: 단계별 보고 정책 핵심 현황 6종 + 목록 모달
 * 설명: ①활성 정책 ②보고 진행 중 ③미확인 이벤트 ④보고 실패 ⑤당직 미설정 ⑥오늘 최고
 *       보고 단계. ①④⑤는 클릭 시 정책 목록 모달을 연다. 값은 kpi 파생에서만 읽는다.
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
import { useEscStore, type EscKpiFilter } from '../store';
import { POLICY_STATUS, type EscPolicy } from '../mock';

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
  const kpi = useEscStore((s) => s.data.kpi);
  const setF = useEscStore((s) => s.setKpiFilter);
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
      <KpiCard icon="play-circle" tone="green" title="활성 정책" value={`${kpi.activePolicies}`} unit="개" caption="적용 중" onClick={() => setF('active')} />
      <KpiCard icon="bell-ring" tone="blue" title="보고 진행 중" value={`${kpi.reportingNow}`} unit="건" valueTone={kpi.reportingNow > 0 ? 'blue' : undefined} caption="단계별 알림 진행" onClick={() => setF('reportingNow')} />
      <KpiCard icon="alert-circle" tone="amber" title="미확인 이벤트" value={`${kpi.unconfirmed}`} unit="건" valueTone={kpi.unconfirmed > 0 ? 'amber' : undefined} caption="수신 확인 대기" />
      <KpiCard icon="bell-off" tone="red" title="보고 실패" value={`${kpi.reportFail}`} unit="건" valueTone={kpi.reportFail > 0 ? 'red' : undefined} caption="응답 없음·발송 실패" onClick={() => setF('reportFail')} />
      <KpiCard icon="user-x" tone="amber" title="당직 미설정" value={`${kpi.dutyUnset}`} unit="개" valueTone={kpi.dutyUnset > 0 ? 'amber' : undefined} caption="야간·휴일 수신자 없음" onClick={() => setF('dutyUnset')} />
      <KpiCard icon="siren" tone="violet" title="오늘 최고 보고 단계" value={`${kpi.todayMaxStage}`} unit="단계" caption="최대 상향 단계" />
    </div>
  );
}

const cols: Column<EscPolicy>[] = [
  { header: '정책명', className: 'min-w-[200px]', cell: (p) => <div><div className="font-medium break-keep">{p.name}</div><div className="tnum text-[0.72rem] text-[var(--fg-subtle)]">{p.id} · {p.domain}</div></div> },
  { header: '적용 대상', cell: (p) => <span className="whitespace-nowrap text-[0.78rem] text-[var(--fg-muted)]">{p.target}</span> },
  { header: '단계', cell: (p) => <span className="tnum text-[0.8rem] font-semibold">{p.stages.length}</span> },
  { header: '상태', cell: (p) => <WfBadge tone={POLICY_STATUS[p.status].tone} icon={POLICY_STATUS[p.status].icon}>{p.status}</WfBadge> },
];

const FILTERS: Record<Exclude<EscKpiFilter, null>, { title: string; pred: (p: EscPolicy) => boolean }> = {
  active: { title: '활성 정책', pred: (p) => p.status === '활성' },
  reportingNow: { title: '전체 정책', pred: () => true },
  reportFail: { title: '전체 정책', pred: () => true },
  dutyUnset: { title: '당직 미설정 정책', pred: (p) => p.status === '활성' && (p.schedule.nightOwner === '—' || p.schedule.holidayOwner === '—') },
};

export function KpiModal() {
  const kpiFilter = useEscStore((s) => s.kpiFilter);
  const policies = useEscStore((s) => s.data.policies);
  const setF = useEscStore((s) => s.setKpiFilter);
  const openEditor = useEscStore((s) => s.openEditor);
  if (!kpiFilter) return null;
  const conf = FILTERS[kpiFilter];
  const rows = policies.filter(conf.pred);
  return (
    <Modal open onClose={() => setF(null)} widthClass="w-[760px]" title={<span className="flex items-center gap-2">{conf.title}<span className="tnum rounded-md bg-[var(--surface-2)] px-1.5 py-0.5 text-[0.74rem] font-semibold text-[var(--fg-muted)]">{rows.length}개</span></span>}>
      <div className="-mx-1">{rows.length ? <DataTable columns={cols} rows={rows} align="center" pageSize={8} unit="개" onRowClick={(p) => { setF(null); openEditor(p.id); }} /> : <div className="py-10 text-center text-[0.86rem] text-[var(--fg-muted)]">해당 정책이 없습니다.</div>}</div>
    </Modal>
  );
}
