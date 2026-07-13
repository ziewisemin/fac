/**
 * ============================================================================
 * 파일: src/modules/workflow/escalation/components/PolicyList.tsx
 * 목적: 단계별 보고 정책 목록
 * 설명: 정책명·적용 대상·위험도·최초 확인 기준·1~3단계 수신자·야간/휴일 정책·알림
 *       채널·상태를 표로 보여준다. 활성 토글을 인라인 제공하고, 행 클릭 시 정책 편집
 *       드로어를 연다.
 * 주요 export: PolicyList
 * ============================================================================
 */
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { Icon } from '@/shared/ui/Icon';
import { Toggle } from '@/shared/ui/Toggle';
import { WfBadge, HeadTitle, EmptyState } from '../../shared/bits';
import { useEscStore } from '../store';
import { POLICY_STATUS, type EscPolicy } from '../mock';

function stageName(p: EscPolicy, level: number): string {
  const s = p.stages.find((x) => x.level === level);
  return s ? s.recipients.join('·') : '—';
}

const riskTone = (r: string) => (r === 'CRITICAL' || r === 'HIGH' ? 'red' : r === 'MEDIUM' ? 'amber' : 'blue');

export function PolicyList() {
  const policies = useEscStore((s) => s.data.policies);
  const openEditor = useEscStore((s) => s.openEditor);
  const toggle = useEscStore((s) => s.togglePolicy);

  const columns: Column<EscPolicy>[] = [
    { header: '정책명', className: 'min-w-[190px]', cell: (p) => <div><div className="mx-auto max-w-[220px] truncate font-medium" title={p.name}>{p.name}</div><div className="tnum text-[0.72rem] text-[var(--fg-subtle)]">{p.id} · {p.domain}</div></div> },
    { header: '적용 대상', cell: (p) => <span className="whitespace-nowrap text-[0.78rem] text-[var(--fg-muted)]">{p.target}</span> },
    { header: '위험도', cell: (p) => <WfBadge tone={riskTone(p.risk)} icon="alert-octagon">{p.risk}</WfBadge> },
    { header: '최초 확인', cell: (p) => <span className="text-[0.76rem] text-[var(--fg-muted)]">{p.stages[0]?.startCond ?? '—'}</span> },
    { header: '1단계', cell: (p) => <span className="whitespace-nowrap text-[0.76rem]">{stageName(p, 1)}</span> },
    { header: '2단계', cell: (p) => <span className="whitespace-nowrap text-[0.76rem]">{stageName(p, 2)}</span> },
    { header: '3단계', cell: (p) => <span className="whitespace-nowrap text-[0.76rem]">{stageName(p, 3)}</span> },
    { header: '야간·휴일', cell: (p) => (
      <span className="whitespace-nowrap text-[0.74rem]">{p.schedule.nightOwner === '—' && p.schedule.holidayOwner === '—'
        ? <WfBadge tone="amber" icon="user-x">미설정</WfBadge>
        : <span className="text-[var(--fg-muted)]">{p.schedule.nightOwner}</span>}</span>
    ) },
    { header: '상태', cell: (p) => <WfBadge tone={POLICY_STATUS[p.status].tone} icon={POLICY_STATUS[p.status].icon}>{p.status}</WfBadge> },
    { header: '사용', cell: (p) => <span onClick={(e) => e.stopPropagation()}><Toggle checked={p.status === '활성'} label={`${p.name} 사용`} onChange={() => toggle(p.id)} /></span> },
    { header: '', cell: () => <Icon name="chevron-right" size={15} className="text-[var(--fg-subtle)]" /> },
  ];

  return (
    <Card className="flex flex-col">
      <CardHeader title={<HeadTitle icon="siren">보고 정책</HeadTitle>}
        actions={<span className="tnum rounded-md bg-[var(--surface-2)] px-1.5 py-0.5 text-[0.74rem] font-semibold text-[var(--fg-muted)]">{policies.length}개</span>} />
      <CardBody className="p-0">
        {policies.length ? <DataTable columns={columns} rows={policies} align="center" pageSize={8} unit="개" onRowClick={(p) => openEditor(p.id)} />
          : <EmptyState title="등록된 보고 정책이 없습니다." hint="새 정책을 추가하세요." />}
      </CardBody>
    </Card>
  );
}
