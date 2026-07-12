/**
 * ============================================================================
 * 파일: src/modules/system-admin/pages/AuditPage.tsx
 * 목적: 감사 로그
 * 설명: 로그인·설정변경·배포·반출 이력 통합 조회. ※ 샘플 데이터.
 * 주요 export: AuditPage (default)
 * ============================================================================
 */
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { StatusPill } from '@/shared/ui/StatusPill';

interface Log {
  time: string;
  user: string;
  action: string;
  kind: '로그인' | '설정변경' | '배포' | '반출';
}
const LOGS: Log[] = [
  { time: '09:12', user: '김현장', action: 'vision-process-v12 배포', kind: '배포' },
  { time: '08:58', user: '이보전', action: 'RUL 임계값 30→28일 변경', kind: '설정변경' },
  { time: '08:40', user: '최품질', action: '월간 품질 리포트 반출', kind: '반출' },
  { time: '08:03', user: '김현장', action: '로그인 (구지 3공장)', kind: '로그인' },
  { time: '07:51', user: '박관제', action: '안전 룰 "지게차 충돌" 활성', kind: '설정변경' },
];
const TONE = { 로그인: 'neutral', 설정변경: 'amber', 배포: 'blue', 반출: 'violet' } as const;
const columns: Column<Log>[] = [
  { header: '시각', cell: (r) => <span className="tnum text-[var(--fg-muted)]">{r.time}</span> },
  { header: '사용자', cell: (r) => <span className="font-medium">{r.user}</span> },
  { header: '행위', cell: (r) => r.action },
  { header: '유형', right: true, cell: (r) => <StatusPill tone={TONE[r.kind]}>{r.kind}</StatusPill> },
];

export default function AuditPage() {
  return (
    <Card>
      <CardHeader title="감사 로그" />
      <CardBody className="p-1">
        <DataTable columns={columns} rows={LOGS} />
      </CardBody>
    </Card>
  );
}
