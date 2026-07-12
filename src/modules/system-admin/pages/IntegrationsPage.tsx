/**
 * ============================================================================
 * 파일: src/modules/system-admin/pages/IntegrationsPage.tsx
 * 목적: 외부 연동 (DCS/PLC/MES/ERP 등 커넥터)
 * 설명: 연동 커넥터 목록과 동기화 상태. ※ 샘플 데이터.
 * 주요 export: IntegrationsPage (default)
 * ============================================================================
 */
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { StatusPill } from '@/shared/ui/StatusPill';

interface Connector {
  name: string;
  kind: string;
  synced: string;
  status: '연결됨' | '주의' | '중단';
}
const CONNECTORS: Connector[] = [
  { name: 'DCS (OPC-UA)', kind: '시계열 TAG', synced: '방금', status: '연결됨' },
  { name: 'MES', kind: '이벤트 API', synced: '1분 전', status: '연결됨' },
  { name: 'ERP', kind: '자재·예비품', synced: '12분 전', status: '주의' },
  { name: 'VMS (CCTV)', kind: '영상 스트림', synced: '방금', status: '연결됨' },
  { name: 'Allbaro', kind: '폐기물 공시', synced: '1시간 전', status: '연결됨' },
];
const TONE = { 연결됨: 'green', 주의: 'amber', 중단: 'red' } as const;
const columns: Column<Connector>[] = [
  { header: '커넥터', cell: (r) => <span className="font-medium">{r.name}</span> },
  { header: '유형', cell: (r) => <span className="text-[var(--fg-muted)]">{r.kind}</span> },
  { header: '최근 동기화', cell: (r) => <span className="text-[var(--fg-muted)]">{r.synced}</span> },
  { header: '상태', right: true, cell: (r) => <StatusPill tone={TONE[r.status]}>{r.status}</StatusPill> },
];

export default function IntegrationsPage() {
  return (
    <Card>
      <CardHeader title="연동 커넥터" />
      <CardBody className="p-1">
        <DataTable columns={columns} rows={CONNECTORS} />
      </CardBody>
    </Card>
  );
}
