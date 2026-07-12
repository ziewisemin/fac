/**
 * ============================================================================
 * 파일: src/modules/ai-models/datasets/components/TrainingJobs.tsx
 * 목적: 학습 작업 현황 표 (전폭) + 진행률 막대 + 상태 필터
 * 설명: 학습 작업을 작업명·대상 모델·데이터셋·버전·모델 유형·진행률·GPU 사용률·
 *       예상 완료 시각·현재 단계·상태·시작자·액션 컬럼으로 보여준다. 카드 헤더에
 *       상태 필터(<select>)를 두고, 행 클릭 시 TrainingJobModal(단계 타임라인 + 로그)을
 *       연다. 진행/로그는 Mock 시뮬레이션이며 실제 학습을 돌리지 않는다.
 *       KPI ⑤진행 중 학습 목록 모달이 jobColumns를 재사용한다.
 * 주요 export: TrainingJobs, jobColumns, ProgressBar
 * ============================================================================
 */
import { useMemo, useState } from 'react';
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { StatusPill } from '@/shared/ui/StatusPill';
import { Icon } from '@/shared/ui/Icon';
import { useNavStore } from '@/core/router/navStore';
import { useDatasetStore } from '../store';
import { JOB_STATUS, JOB_STAGE, type JobStatus, type TrainingJob } from '../mock';

/** 미니 제어 버튼 */
function CtrlBtn({ icon, label, accent, onClick }: { icon: string; label: string; accent?: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} title={label} style={accent ? { background: 'var(--accent)', color: 'var(--accent-fg)' } : undefined}
      className={`inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[0.7rem] font-medium ${accent ? '' : 'border border-[var(--border)] hover:bg-[var(--surface-2)]'}`}>
      <Icon name={icon} size={12} />{label}
    </button>
  );
}

/** 학습 작업 상태별 제어 액션 (일시정지·재개·취소·재시작 · 완료 시 모델 등록) */
function JobActions({ j }: { j: TrainingJob }) {
  const setJobStatus = useDatasetStore((s) => s.setJobStatus);
  const notify = useDatasetStore((s) => s.notify);
  const navigate = useNavStore((s) => s.navigate);
  const go = (s: JobStatus, msg: string) => { setJobStatus(j.id, s); notify(msg); };
  return (
    <span className="inline-flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
      {j.status === 'running' ? (
        <>
          <CtrlBtn icon="pause" label="일시정지" onClick={() => go('paused', '학습 작업을 일시 정지했습니다. (Mock)')} />
          <CtrlBtn icon="x" label="취소" onClick={() => go('canceled', '학습 작업을 취소했습니다. (Mock)')} />
        </>
      ) : j.status === 'paused' ? (
        <>
          <CtrlBtn icon="play" label="재개" onClick={() => go('running', '학습 작업을 재개했습니다. (Mock)')} />
          <CtrlBtn icon="x" label="취소" onClick={() => go('canceled', '학습 작업을 취소했습니다. (Mock)')} />
        </>
      ) : j.status === 'queued' ? (
        <CtrlBtn icon="x" label="취소" onClick={() => go('canceled', '대기 중 학습 작업을 취소했습니다. (Mock)')} />
      ) : j.status === 'failed' || j.status === 'canceled' ? (
        <CtrlBtn icon="rotate-ccw" label="재시작" onClick={() => go('running', '학습 작업을 재시작했습니다. (Mock)')} />
      ) : j.status === 'done' ? (
        <CtrlBtn icon="rocket" label="모델 등록" accent onClick={() => { notify('학습 결과를 모델 버전 관리에 등록합니다. (Mock)'); navigate('model-registry'); }} />
      ) : (
        <span className="text-[0.7rem] text-[var(--fg-subtle)]">—</span>
      )}
    </span>
  );
}

const PAGE_SIZE = 6;

/** 진행률 막대 */
export function ProgressBar({ value, tone = 'accent' }: { value: number; tone?: string }) {
  return (
    <span className="inline-flex min-w-[92px] items-center gap-1.5">
      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--surface-2)]">
        <span className="block h-full rounded-full" style={{ width: `${Math.min(100, value)}%`, background: `var(--${tone})` }} />
      </span>
      <span className="tnum w-9 text-right text-[0.76rem] font-semibold">{value}%</span>
    </span>
  );
}

function gpuText(v: number) {
  if (v <= 0) return <span className="text-[var(--fg-subtle)]">—</span>;
  const tone = v >= 90 ? 'red' : v >= 75 ? 'amber' : 'green';
  return <span className="tnum whitespace-nowrap font-semibold" style={{ color: `var(--${tone})` }}>{v}%</span>;
}

export const jobColumns: Column<TrainingJob>[] = [
  { header: '작업명', cell: (r) => <span className="tnum whitespace-nowrap font-medium">{r.name}</span> },
  { header: '대상 모델', cell: (r) => <span className="whitespace-nowrap text-[var(--fg-muted)]">{r.targetModel}</span> },
  { header: '데이터셋', cell: (r) => <span className="whitespace-nowrap">{r.datasetName}</span> },
  { header: '버전', cell: (r) => <span className="tnum whitespace-nowrap text-[var(--fg-muted)]">{r.datasetVersion}</span> },
  { header: '모델 유형', cell: (r) => <span className="whitespace-nowrap text-[0.78rem] text-[var(--fg-muted)]">{r.modelType}</span> },
  {
    header: '진행률',
    cell: (r) => <ProgressBar value={r.progress} tone={r.status === 'failed' ? 'red' : r.status === 'done' ? 'green' : r.status === 'paused' ? 'amber' : 'accent'} />,
  },
  { header: 'GPU 사용률', cell: (r) => gpuText(r.gpuPct) },
  { header: '예상 완료', cell: (r) => <span className="tnum whitespace-nowrap text-[var(--fg-muted)]">{r.eta}</span> },
  { header: '현재 단계', cell: (r) => <span className="whitespace-nowrap text-[0.78rem]">{JOB_STAGE[r.stage].label}</span> },
  { header: '상태', cell: (r) => <StatusPill tone={JOB_STATUS[r.status].tone as never}>{JOB_STATUS[r.status].label}</StatusPill> },
  { header: '시작자', cell: (r) => <span className="whitespace-nowrap text-[var(--fg-muted)]">{r.startedBy}</span> },
  { header: '액션', cell: (r) => <JobActions j={r} /> },
];

export function TrainingJobs() {
  const jobs = useDatasetStore((s) => s.data.trainingJobs);
  const openJob = useDatasetStore((s) => s.openJob);
  const openJobCreate = useDatasetStore((s) => s.openJobCreate);
  const [status, setStatus] = useState<'all' | JobStatus>('all');
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => (status === 'all' ? jobs : jobs.filter((j) => j.status === status)), [jobs, status]);
  const running = jobs.filter((j) => j.status === 'running').length;

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pages - 1);
  const rows = filtered.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);
  const sel = 'h-8 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 text-[0.78rem] font-medium focus:outline-none';

  return (
    <Card className="flex flex-col">
      <CardHeader
        title={<span className="flex items-center gap-2"><Icon name="brain-circuit" size={16} className="text-[var(--fg-muted)]" />학습 작업<span className="tnum text-[0.78rem] font-normal text-[var(--fg-subtle)]">{filtered.length}건 · 실행 중 {running}</span></span>}
        actions={
          <div className="flex flex-wrap items-center gap-1.5">
            <select value={status} onChange={(e) => { setStatus(e.target.value as never); setPage(0); }} className={sel}>
              <option value="all">전체 상태</option>
              {Object.entries(JOB_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
            <button onClick={openJobCreate} className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-[0.78rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>
              <Icon name="plus" size={13} />학습 작업 생성
            </button>
          </div>
        }
      />
      <CardBody className="flex flex-col p-1">
        {rows.length === 0 ? (
          <div className="grid place-items-center gap-1 py-10 text-center">
            <Icon name="brain-circuit" size={22} className="text-[var(--fg-subtle)]" />
            <span className="text-[0.86rem] font-medium">조건에 해당하는 학습 작업이 없습니다.</span>
          </div>
        ) : (
          <>
            <DataTable columns={jobColumns} rows={rows} align="center" onRowClick={(r) => openJob(r.id)} />
            {pages > 1 ? (
              <div className="mt-2 flex items-center justify-end gap-2 px-3 text-[0.78rem]">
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
