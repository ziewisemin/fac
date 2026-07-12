/**
 * ============================================================================
 * 파일: src/modules/workflow/pages/EscalationPage.tsx
 * 목적: 에스컬레이션 정책
 * 설명: 미확인 이벤트를 시간·위험도·교대 조건에 따라 자동 상신하는 정책 목록.
 *       ※ 샘플 데이터.
 * 주요 export: EscalationPage (default)
 * ============================================================================
 */
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { StatusPill } from '@/shared/ui/StatusPill';

interface Policy {
  target: string;
  threshold: string;
  first: string;
  second: string;
  night: string;
}
const POLICIES: Policy[] = [
  { target: 'High 이벤트', threshold: '미확인 5분', first: '공정장', second: '공장장', night: '야간 당직' },
  { target: 'PPE 위반', threshold: '미확인 10분', first: '안전관리자', second: '안전팀장', night: '당직' },
  { target: 'RUL ≤ 7일', threshold: '즉시', first: '보전팀장', second: '설비담당 임원', night: '—' },
];
const columns: Column<Policy>[] = [
  { header: '대상', cell: (r) => <span className="font-medium">{r.target}</span> },
  { header: '미확인 기준', cell: (r) => <StatusPill tone="amber">{r.threshold}</StatusPill> },
  { header: '1차 수신', cell: (r) => r.first },
  { header: '2차 상신', cell: (r) => r.second },
  { header: '야간', right: true, cell: (r) => <span className="text-[var(--fg-muted)]">{r.night}</span> },
];

export default function EscalationPage() {
  return (
    <Card>
      <CardHeader title="에스컬레이션 정책" />
      <CardBody className="p-1">
        <DataTable columns={columns} rows={POLICIES} />
      </CardBody>
    </Card>
  );
}
