/**
 * ============================================================================
 * 파일: src/modules/ai-models/assistant/components/AuditLog.tsx
 * 목적: AI 비서 감사 로그 표
 * 설명: AI 비서를 통한 조회·민감 정보 조회·보고서/작업 지시 생성·담당자 배정·상태
 *       변경·알림 발송·배포/롤백 요청·승인/거절·권한 차단·실행 실패 기록을 시간순
 *       으로 보여준다. 감사 로그는 읽기 전용이며 AI 비서가 삭제할 수 없다(금지 도구).
 * 주요 export: AuditLogCard
 * ============================================================================
 */
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { StatusPill } from '@/shared/ui/StatusPill';
import { Icon } from '@/shared/ui/Icon';
import { useAssistantStore } from '../store';
import { AUDIT_TYPE, type AuditLog } from '../mock';
import { HeadTitle } from './bits';

const columns: Column<AuditLog>[] = [
  { header: '시각', cell: (r) => <span className="tnum text-[var(--fg-muted)]">{r.time}</span> },
  { header: '사용자', cell: (r) => <span className="whitespace-nowrap">{r.user}</span> },
  { header: '유형', cell: (r) => <StatusPill tone={AUDIT_TYPE[r.type].tone as never}>{r.type}</StatusPill> },
  { header: '내용', className: 'text-left', cell: (r) => <span className="break-keep">{r.detail}</span> },
];

export function AuditLogCard() {
  const audit = useAssistantStore((s) => s.data.audit);

  return (
    <Card className="flex flex-col">
      <CardHeader
        title={<HeadTitle icon="scroll-text">감사 로그</HeadTitle>}
        actions={
          <span className="flex items-center gap-1 text-[0.72rem] font-medium text-[var(--fg-subtle)]">
            <Icon name="lock" size={12} />읽기 전용 · 삭제 불가
          </span>
        }
      />
      <CardBody className="p-0">
        {audit.length ? (
          <DataTable columns={columns} rows={audit} align="center" pageSize={8} unit="건" />
        ) : (
          <div className="py-10 text-center text-[0.86rem] text-[var(--fg-muted)]">감사 로그가 없습니다.</div>
        )}
      </CardBody>
    </Card>
  );
}
