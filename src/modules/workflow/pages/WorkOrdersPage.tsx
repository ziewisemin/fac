/**
 * ============================================================================
 * 파일: src/modules/workflow/pages/WorkOrdersPage.tsx
 * 목적: 작업지시 관리 (전 도메인 통합)
 * 설명: 보전·안전·품질 작업지시를 한 곳에서 관리한다. ※ 샘플 데이터.
 * 주요 export: WorkOrdersPage (default)
 * ============================================================================
 */
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { Stat } from '@/shared/ui/Stat';
import { StatusPill } from '@/shared/ui/StatusPill';

interface Order {
  id: string;
  title: string;
  team: string;
  priority: '긴급' | '보통' | '낮음';
  status: '진행중' | '대기' | '완료';
  due: string;
}
const ORDERS: Order[] = [
  { id: 'WO-3392', title: 'V-217 밸브 계획 정비', team: '보전팀', priority: '긴급', status: '진행중', due: '오늘 18:00' },
  { id: 'WO-3390', title: '집진기 A 필터 교체', team: '보전팀', priority: '보통', status: '대기', due: 'D-2' },
  { id: 'WO-3388', title: '위험구역 방책 보수', team: '안전관리', priority: '보통', status: '진행중', due: '내일' },
  { id: 'WO-3385', title: '라벨 프린터 점검', team: '품질팀', priority: '낮음', status: '완료', due: '완료' },
];
const PRIORITY_TONE = { 긴급: 'red', 보통: 'amber', 낮음: 'neutral' } as const;
const STATUS_TONE = { 진행중: 'blue', 대기: 'amber', 완료: 'green' } as const;
const columns: Column<Order>[] = [
  {
    header: '작업지시',
    cell: (r) => (
      <div>
        <div className="font-medium">{r.title}</div>
        <div className="tnum text-[0.74rem] text-[var(--fg-subtle)]">{r.id}</div>
      </div>
    ),
  },
  { header: '담당', cell: (r) => <span className="text-[var(--fg-muted)]">{r.team}</span> },
  { header: '우선순위', cell: (r) => <StatusPill tone={PRIORITY_TONE[r.priority]}>{r.priority}</StatusPill> },
  { header: '상태', cell: (r) => <StatusPill tone={STATUS_TONE[r.status]}>{r.status}</StatusPill> },
  { header: '기한', right: true, cell: (r) => <span className="tnum text-[var(--fg-muted)]">{r.due}</span> },
];

export default function WorkOrdersPage() {
  return (
    <div className="grid gap-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="진행 중" value={2} unit="건" tone="blue" icon="clipboard-list" caption="SLA 준수 중" />
        <Stat label="대기" value={1} unit="건" tone="amber" icon="gauge" caption="담당 배정 완료" />
        <Stat label="긴급" value={1} unit="건" tone="red" icon="alert-triangle" caption="오늘 마감" />
        <Stat label="주간 완료율" value="96" unit="%" tone="green" icon="check-circle" caption="평균 1.2일" />
      </div>
      <Card>
        <CardHeader title="작업지시 목록" />
        <CardBody className="p-1">
          <DataTable columns={columns} rows={ORDERS} />
        </CardBody>
      </Card>
    </div>
  );
}
