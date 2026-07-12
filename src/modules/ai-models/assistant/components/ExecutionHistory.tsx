/**
 * ============================================================================
 * 파일: src/modules/ai-models/assistant/components/ExecutionHistory.tsx
 * 목적: AI 비서 실행 이력 표
 * 설명: 자연어 요청 → AI 해석 → 사용 도구 → 참조 데이터 → 실행 액션(등급) →
 *       승인자 → 결과(성공/실패/차단/승인 대기) → 응답 시간을 보여준다. 실패·차단
 *       사유를 함께 표기해 왜 막혔는지 알 수 있게 한다. requests 배열이 KPI
 *       "오늘 요청 수 / 실행 실패·차단 수"의 단일 진실원본이다.
 * 주요 export: ExecutionHistory, requestColumns
 * ============================================================================
 */
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { useAssistantStore } from '../store';
import { type ExecRequest } from '../mock';
import { TierPill, ResultPill, HeadTitle } from './bits';

export const requestColumns: Column<ExecRequest>[] = [
  { header: '시각', cell: (r) => <span className="tnum text-[var(--fg-muted)]">{r.time}</span> },
  { header: '요청자', cell: (r) => <span className="whitespace-nowrap">{r.user}<span className="ml-1 text-[0.72rem] text-[var(--fg-subtle)]">{r.role}</span></span> },
  {
    header: '자연어 요청 · AI 해석', className: 'text-left min-w-[240px]', cell: (r) => (
      <div className="text-left">
        <div className="font-medium break-keep">{r.nlRequest}</div>
        <div className="mt-0.5 text-[0.72rem] text-[var(--fg-subtle)] break-keep">→ {r.aiInterpret}</div>
      </div>
    ),
  },
  {
    header: '사용 도구', className: 'text-left', cell: (r) => (
      r.tools.length ? (
        <div className="flex flex-wrap justify-center gap-1">
          {r.tools.map((t) => <span key={t} className="rounded-md bg-[var(--surface-2)] px-1.5 py-0.5 text-[0.72rem] font-medium text-[var(--fg-muted)] break-keep">{t}</span>)}
        </div>
      ) : <span className="text-[var(--fg-subtle)]">—</span>
    ),
  },
  { header: '실행 액션', cell: (r) => <TierPill tier={r.tier} /> },
  { header: '승인자', cell: (r) => <span className="whitespace-nowrap text-[0.78rem] text-[var(--fg-muted)]">{r.approver ?? '—'}</span> },
  {
    header: '결과', cell: (r) => (
      <div className="grid justify-items-center gap-0.5">
        <ResultPill result={r.result} />
        {r.failReason ? <span className="max-w-[180px] text-[0.68rem] text-[var(--red)] break-keep">{r.failReason}</span> : null}
      </div>
    ),
  },
  { header: '응답', cell: (r) => <span className="tnum text-[var(--fg-muted)]">{r.responseMs > 0 ? `${r.responseMs}ms` : '—'}</span> },
];

export function ExecutionHistory() {
  const requests = useAssistantStore((s) => s.data.requests);

  return (
    <Card className="flex flex-col">
      <CardHeader
        title={<HeadTitle icon="history">실행 이력</HeadTitle>}
        actions={<span className="tnum rounded-md bg-[var(--surface-2)] px-1.5 py-0.5 text-[0.74rem] font-semibold text-[var(--fg-muted)]">{requests.length}건</span>}
      />
      <CardBody className="p-0">
        {requests.length ? (
          <DataTable columns={requestColumns} rows={requests} align="center" pageSize={8} unit="건" />
        ) : (
          <div className="py-10 text-center text-[0.86rem] text-[var(--fg-muted)]">요청 이력이 없습니다.</div>
        )}
      </CardBody>
    </Card>
  );
}
