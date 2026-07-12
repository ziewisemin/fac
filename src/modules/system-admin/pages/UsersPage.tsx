/**
 * ============================================================================
 * 파일: src/modules/system-admin/pages/UsersPage.tsx
 * 목적: 사용자·역할·권한
 * 설명: 사용자 목록과 역할·상태. ※ 샘플 데이터.
 * 주요 export: UsersPage (default)
 * ============================================================================
 */
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { StatusPill } from '@/shared/ui/StatusPill';

interface User {
  name: string;
  role: string;
  scope: string;
  status: '활성' | '비활성';
}
const USERS: User[] = [
  { name: '김현장', role: '시스템 관리자', scope: '전체', status: '활성' },
  { name: '박관제', role: '관제자', scope: '구지 3공장', status: '활성' },
  { name: '이보전', role: '보전팀', scope: '소성·유틸리티', status: '활성' },
  { name: '최품질', role: '품질팀', scope: '검사·출하', status: '활성' },
  { name: '정안전', role: '안전관리', scope: '전체', status: '비활성' },
];
const columns: Column<User>[] = [
  { header: '사용자', cell: (r) => <span className="font-medium">{r.name}</span> },
  { header: '역할', cell: (r) => r.role },
  { header: '접근 범위', cell: (r) => <span className="text-[var(--fg-muted)]">{r.scope}</span> },
  {
    header: '상태',
    right: true,
    cell: (r) => <StatusPill tone={r.status === '활성' ? 'green' : 'neutral'}>{r.status}</StatusPill>,
  },
];

export default function UsersPage() {
  return (
    <Card>
      <CardHeader
        title="사용자·권한"
        actions={
          <button
            className="rounded-md px-2.5 py-1 text-[0.78rem] font-medium text-[var(--accent)] hover:bg-[var(--accent-soft)]"
          >
            + 사용자 추가
          </button>
        }
      />
      <CardBody className="p-1">
        <DataTable columns={columns} rows={USERS} />
      </CardBody>
    </Card>
  );
}
