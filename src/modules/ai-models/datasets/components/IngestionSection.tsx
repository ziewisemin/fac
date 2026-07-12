/**
 * ============================================================================
 * 파일: src/modules/ai-models/datasets/components/IngestionSection.tsx
 * 목적: 데이터 수집·업로드 현황 (학습 데이터 반입 진입점)
 * 설명: 학습 데이터 관리의 첫 단계인 원시 데이터 반입(파일 업로드·카메라 캡처·이벤트
 *       저장소·현장 반입·DCS TAG 수집)을 관리한다. 카드 헤더의 "데이터 업로드"·
 *       "소스에서 수집" 버튼으로 반입을 시작하고, 반입 작업의 진행률·라벨 여부·대상
 *       데이터셋·상태를 표로 보여준다. 검수 대기(미배정) 데이터는 "데이터셋 배정"
 *       또는 "검수·라벨링으로"(오탐 검토·라벨링 페이지)로 연결한다.
 *       반입 → 검수 대기 → (검수·라벨) → 데이터셋 배정 → 학습 흐름의 시작점이다.
 * 주요 export: IngestionSection
 * ============================================================================
 */
import { useMemo, useState } from 'react';
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { StatusPill } from '@/shared/ui/StatusPill';
import { Icon } from '@/shared/ui/Icon';
import { useNavStore } from '@/core/router/navStore';
import { useDatasetStore } from '../store';
import { INGEST_SOURCE, INGEST_STATUS, DATA_TYPE, type IngestJob, type IngestSource, type IngestStatus } from '../mock';

const PAGE_SIZE = 6;

/** 반입 소스 배지 */
function SourceBadge({ source }: { source: IngestSource }) {
  const s = INGEST_SOURCE[source];
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap font-medium">
      <Icon name={s.icon} size={13} className="text-[var(--fg-muted)]" />
      {s.label}
    </span>
  );
}

/** 진행률 막대 */
function Progress({ pct, status }: { pct: number; status: IngestStatus }) {
  const tone = status === 'failed' ? 'red' : status === 'assigned' ? 'green' : pct >= 100 ? 'amber' : 'blue';
  return (
    <span className="inline-flex min-w-[84px] flex-col items-center gap-0.5">
      <span className="tnum text-[0.78rem] font-semibold" style={{ color: `var(--${tone})` }}>{pct}%</span>
      <span className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-2)]">
        <span className="block h-full rounded-full" style={{ width: `${Math.min(100, pct)}%`, background: `var(--${tone})` }} />
      </span>
    </span>
  );
}

/** 액션 셀 (행 클릭 전파 차단) */
function ActionCell({ j }: { j: IngestJob }) {
  const openAssign = useDatasetStore((s) => s.openAssign);
  const navigate = useNavStore((s) => s.navigate);
  const notify = useDatasetStore((s) => s.notify);
  const pending = j.status === 'pendingReview';
  const failed = j.status === 'failed';
  return (
    <span className="inline-flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
      {pending ? (
        <>
          <button onClick={() => openAssign(j.id)} className="rounded-md px-2 py-1 text-[0.72rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>데이터셋 배정</button>
          <button onClick={() => navigate('label-queue')} className="rounded-md border border-[var(--border)] px-2 py-1 text-[0.72rem] font-medium hover:bg-[var(--surface-2)]">검수·라벨링</button>
        </>
      ) : failed ? (
        <button onClick={() => notify('수집을 재시도합니다. (Mock)')} className="rounded-md border border-[var(--border)] px-2 py-1 text-[0.72rem] font-medium hover:bg-[var(--surface-2)]">재시도</button>
      ) : j.status === 'assigned' ? (
        <span className="text-[0.72rem] text-[var(--fg-subtle)]">{j.targetDataset}</span>
      ) : (
        <span className="text-[0.72rem] text-[var(--fg-subtle)]">진행 중</span>
      )}
    </span>
  );
}

const columns: Column<IngestJob>[] = [
  { header: '작업명', cell: (r) => <span className="whitespace-nowrap font-medium">{r.name}</span> },
  { header: '소스', cell: (r) => <SourceBadge source={r.source} /> },
  { header: '데이터 유형', cell: (r) => <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[var(--fg-muted)]"><Icon name={DATA_TYPE[r.dataType].icon} size={13} />{DATA_TYPE[r.dataType].label}</span> },
  { header: '샘플 수', cell: (r) => <span className="tnum whitespace-nowrap font-semibold">{r.sampleCount.toLocaleString('en-US')}</span> },
  { header: '용량', cell: (r) => <span className="tnum whitespace-nowrap text-[var(--fg-muted)]">{r.sizeMB >= 1024 ? `${(r.sizeMB / 1024).toFixed(1)} GB` : `${r.sizeMB} MB`}</span> },
  { header: '진행률', cell: (r) => <Progress pct={r.progress} status={r.status} /> },
  { header: '라벨', cell: (r) => r.labeled ? <span className="whitespace-nowrap text-[0.76rem] font-medium text-[var(--green)]">라벨 포함</span> : <span className="whitespace-nowrap text-[0.76rem] text-[var(--fg-subtle)]">미라벨</span> },
  { header: '대상 데이터셋', cell: (r) => <span className="whitespace-nowrap text-[0.78rem]" style={{ color: r.targetDataset ? 'var(--fg)' : 'var(--fg-subtle)' }}>{r.targetDataset ?? '미배정'}</span> },
  { header: '상태', cell: (r) => <StatusPill tone={INGEST_STATUS[r.status].tone as never}>{INGEST_STATUS[r.status].label}</StatusPill> },
  { header: '액션', cell: (r) => <ActionCell j={r} /> },
];

export function IngestionSection() {
  const ingestJobs = useDatasetStore((s) => s.data.ingestJobs);
  const openUpload = useDatasetStore((s) => s.openUpload);
  const openCollect = useDatasetStore((s) => s.openCollect);
  const [page, setPage] = useState(0);

  // 요약: 미배정(검수 대기) · 진행 중 · 실패
  const summary = useMemo(() => {
    const pending = ingestJobs.filter((j) => j.status === 'pendingReview');
    const active = ingestJobs.filter((j) => ['uploading', 'collecting', 'processing'].includes(j.status));
    const failed = ingestJobs.filter((j) => j.status === 'failed').length;
    const pendingSamples = pending.reduce((a, j) => a + j.sampleCount, 0);
    return { pending: pending.length, pendingSamples, active: active.length, failed };
  }, [ingestJobs]);

  const pages = Math.max(1, Math.ceil(ingestJobs.length / PAGE_SIZE));
  const safePage = Math.min(page, pages - 1);
  const rows = ingestJobs.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);

  return (
    <Card className="flex flex-col">
      <CardHeader
        title={<span className="flex items-center gap-2"><Icon name="upload" size={16} className="text-[var(--fg-muted)]" />데이터 수집·업로드 현황<span className="tnum text-[0.78rem] font-normal text-[var(--fg-subtle)]">{ingestJobs.length}건</span></span>}
        actions={
          <div className="flex items-center gap-1.5">
            <button onClick={openCollect} className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 text-[0.78rem] font-medium hover:bg-[var(--surface-2)]">
              <Icon name="camera" size={13} />소스에서 수집
            </button>
            <button onClick={openUpload} className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-[0.78rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>
              <Icon name="upload" size={13} />데이터 업로드
            </button>
          </div>
        }
      />
      <CardBody className="flex flex-col gap-2.5 p-1">
        {/* 요약 배너 */}
        {ingestJobs.length > 0 ? (
          <div className="mx-1 flex flex-wrap items-center gap-x-5 gap-y-1 rounded-lg bg-[var(--surface-2)] px-3.5 py-2 text-[0.78rem]">
            <span className="flex items-center gap-1.5"><Icon name="clock" size={13} className="text-[var(--amber)]" />검수 대기(미배정) <b className="tnum font-semibold text-[var(--amber)]">{summary.pending}건</b> <span className="tnum text-[var(--fg-subtle)]">· {summary.pendingSamples.toLocaleString('en-US')} 샘플</span></span>
            <span className="flex items-center gap-1.5"><Icon name="refresh-cw" size={13} className="text-[var(--blue)]" />진행 중 <b className="tnum font-semibold">{summary.active}건</b></span>
            {summary.failed > 0 ? <span className="flex items-center gap-1.5"><Icon name="alert-triangle" size={13} className="text-[var(--red)]" />실패 <b className="tnum font-semibold text-[var(--red)]">{summary.failed}건</b></span> : null}
            <span className="ml-auto text-[0.72rem] text-[var(--fg-subtle)]">반입 → 검수 대기 → 검수·라벨링 → 데이터셋 배정 → 학습</span>
          </div>
        ) : null}

        {ingestJobs.length === 0 ? (
          <div className="grid place-items-center gap-1 py-10 text-center">
            <Icon name="upload" size={22} className="text-[var(--fg-subtle)]" />
            <span className="text-[0.86rem] font-medium">반입된 데이터가 없습니다. 데이터 업로드 또는 소스 수집으로 시작하세요.</span>
          </div>
        ) : (
          <>
            <DataTable columns={columns} rows={rows} align="center" />
            {pages > 1 ? (
              <div className="mt-1 flex items-center justify-end gap-2 px-3 text-[0.78rem]">
                <button onClick={() => setPage(Math.max(0, safePage - 1))} disabled={safePage === 0} className="rounded-md border border-[var(--border)] px-2 py-1 disabled:opacity-40">이전</button>
                <span className="tnum text-[var(--fg-muted)]">{safePage + 1} / {pages}</span>
                <button onClick={() => setPage(Math.min(pages - 1, safePage + 1))} disabled={safePage >= pages - 1} className="rounded-md border border-[var(--border)] px-2 py-1 disabled:opacity-40">다음</button>
              </div>
            ) : null}
          </>
        )}
      </CardBody>
    </Card>
  );
}
