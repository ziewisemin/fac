/**
 * ============================================================================
 * 파일: src/modules/reports/pages/ReportStudioPage.tsx
 * 목적: 리포트 스튜디오 (정기 리포트·배포)
 * 설명: 리포트 목록·주기·수신자·상태를 관리한다. ※ 샘플 데이터.
 * 주요 export: ReportStudioPage (default)
 * ============================================================================
 */
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { StatusPill } from '@/shared/ui/StatusPill';

interface Report {
  name: string;
  cycle: string;
  recipients: string;
  status: '완료' | '검토' | '예약';
}
const REPORTS: Report[] = [
  { name: '월간 AI 관제 KPI', cycle: '월간', recipients: '공장장 외 8명', status: '완료' },
  { name: 'ESG 자원순환 MRV', cycle: '월간', recipients: 'ESG 담당 외 5명', status: '검토' },
  { name: '오탐 개선 추세', cycle: '주간', recipients: 'AI 운영자', status: '완료' },
  { name: '설비 RUL 리스크', cycle: '일간', recipients: '보전팀 전체', status: '예약' },
];
const TONE = { 완료: 'green', 검토: 'amber', 예약: 'blue' } as const;
const columns: Column<Report>[] = [
  { header: '리포트', cell: (r) => <span className="font-medium">{r.name}</span> },
  { header: '주기', cell: (r) => r.cycle },
  { header: '메일 수신자', cell: (r) => <span className="text-[var(--fg-muted)]">{r.recipients}</span> },
  { header: '상태', cell: (r) => <StatusPill tone={TONE[r.status]}>{r.status}</StatusPill> },
  {
    header: '',
    right: true,
    cell: () => (
      <button className="rounded-md border border-[var(--border)] px-2 py-1 text-[0.74rem] font-medium hover:bg-[var(--surface-2)]">
        다운로드
      </button>
    ),
  },
];

export default function ReportStudioPage() {
  return (
    <Card>
      <CardHeader title="리포트 목록" />
      <CardBody className="p-1">
        <DataTable columns={columns} rows={REPORTS} />
      </CardBody>
    </Card>
  );
}
