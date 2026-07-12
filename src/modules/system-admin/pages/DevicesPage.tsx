/**
 * ============================================================================
 * 파일: src/modules/system-admin/pages/DevicesPage.tsx
 * 목적: 장치·카메라·Edge 인벤토리
 * 설명: 등록된 카메라/센서/Edge 노드 목록과 상태. ※ 샘플 데이터.
 * 주요 export: DevicesPage (default)
 * ============================================================================
 */
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { Stat } from '@/shared/ui/Stat';
import { StatusPill } from '@/shared/ui/StatusPill';

interface Device {
  name: string;
  type: string;
  protocol: string;
  status: '온라인' | '오프라인';
}
const DEVICES: Device[] = [
  { name: 'CAM-RX-204', type: 'AI 카메라', protocol: 'RTSP', status: '온라인' },
  { name: 'CAM-DR-118', type: '열화상', protocol: 'ONVIF', status: '온라인' },
  { name: 'CAM-SF-077', type: 'AI 카메라', protocol: 'RTSP', status: '오프라인' },
  { name: 'EDGE-NODE-03', type: 'Edge GPU', protocol: 'gRPC', status: '온라인' },
  { name: 'OPC-GW-01', type: 'DCS 게이트웨이', protocol: 'OPC-UA', status: '온라인' },
];
const columns: Column<Device>[] = [
  { header: '장치', cell: (r) => <span className="font-medium">{r.name}</span> },
  { header: '유형', cell: (r) => r.type },
  { header: '프로토콜', cell: (r) => <span className="text-[var(--fg-muted)]">{r.protocol}</span> },
  {
    header: '상태',
    right: true,
    cell: (r) => <StatusPill tone={r.status === '온라인' ? 'green' : 'red'}>{r.status}</StatusPill>,
  },
];

export default function DevicesPage() {
  return (
    <div className="grid gap-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat label="카메라·센서" value={128} unit="대" tone="accent" icon="camera" caption="AI 96 · 열화상 12" />
        <Stat label="Edge 노드" value={6} unit="대" tone="green" icon="cpu" caption="GPU 74%" />
        <Stat label="오프라인" value={1} unit="대" tone="red" icon="alert-triangle" caption="점검 필요" />
      </div>
      <Card>
        <CardHeader title="장치 인벤토리" />
        <CardBody className="p-1">
          <DataTable columns={columns} rows={DEVICES} />
        </CardBody>
      </Card>
    </div>
  );
}
