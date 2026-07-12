/**
 * ============================================================================
 * 파일: src/modules/ai-models/datasets/components/KpiModal.tsx
 * 목적: KPI 카드 클릭 시 열리는 상세 목록/상세 모달
 * 설명: ①전체/②사용 가능/③검수 대기 → 데이터셋 목록(동일 술어), ④데이터 부족 클래스
 *       → 부족 클래스 목록, ⑤진행 중 학습 → 학습 작업 목록, ⑥GPU → GPU 자원 상세.
 *       각 목록의 필터 술어는 KPI 파생 술어(deriveKpi)와 1:1 동일하게 맞춰, 목록 행 수
 *       = 카드 숫자가 되도록 한다.
 * 주요 export: KpiModal
 * ============================================================================
 */
import type { ReactNode } from 'react';
import { Modal } from '@/shared/ui/Modal';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { Icon } from '@/shared/ui/Icon';
import { useDatasetStore } from '../store';
import { LACK_REASON, type ClassStat, type Dataset } from '../mock';
import { datasetColumns } from './DatasetTable';
import { jobColumns } from './TrainingJobs';

function Empty({ text }: { text: string }) {
  return <div className="py-10 text-center text-[0.88rem] text-[var(--fg-muted)]">{text}</div>;
}

interface LackRow { ds: Dataset; c: ClassStat }
const lackColumns: Column<LackRow>[] = [
  { header: '클래스', cell: (r) => <span className="whitespace-nowrap font-medium">{r.c.name}</span> },
  { header: '데이터셋', cell: (r) => <span className="whitespace-nowrap">{r.ds.name}</span> },
  { header: '버전', cell: (r) => <span className="tnum whitespace-nowrap text-[var(--fg-muted)]">{r.ds.version}</span> },
  { header: '샘플 수', cell: (r) => <span className="tnum whitespace-nowrap font-semibold">{r.c.total.toLocaleString('en-US')}</span> },
  { header: '학습/검증/테스트', cell: (r) => <span className="tnum whitespace-nowrap text-[0.78rem] text-[var(--fg-muted)]">{r.c.train.toLocaleString('en-US')} / {r.c.val.toLocaleString('en-US')} / {r.c.test.toLocaleString('en-US')}</span> },
  { header: '부족 사유', cell: (r) => <span className="whitespace-nowrap text-[0.78rem] text-[var(--red)]">{r.c.lackReason ? LACK_REASON[r.c.lackReason].label : '데이터 부족'}</span> },
  { header: '불균형', cell: (r) => (r.c.imbalance ? <span className="text-[0.76rem] font-semibold text-[var(--amber)]">불균형</span> : <span className="text-[var(--fg-subtle)]">—</span>) },
];

/** GPU 자원 상세 */
function GpuDetail() {
  const gpu = useDatasetStore((s) => s.data.gpu);
  const tone = gpu.usedPct >= 90 ? 'red' : gpu.usedPct >= 75 ? 'amber' : 'green';
  return (
    <div className="grid gap-3">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {[
          { label: '평균 사용률', value: `${gpu.usedPct}%`, tone },
          { label: '가동 GPU', value: `${gpu.usedGpus}/${gpu.totalGpus}`, tone: undefined },
          { label: '메모리 사용', value: `${gpu.memUsedPct}%`, tone: gpu.memUsedPct >= 90 ? 'red' : undefined },
          { label: '대기 작업', value: `${gpu.queueLen}건`, tone: gpu.queueLen > 0 ? 'amber' : undefined },
        ].map((s) => (
          <div key={s.label} className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2.5 text-center">
            <div className="text-[0.7rem] text-[var(--fg-subtle)]">{s.label}</div>
            <div className="tnum mt-0.5 text-[1rem] font-semibold" style={s.tone ? { color: `var(--${s.tone})` } : undefined}>{s.value}</div>
          </div>
        ))}
      </div>
      {gpu.nodes.length === 0 ? <Empty text="가동 중인 GPU 노드가 없습니다." /> : (
        <div className="grid gap-1.5 sm:grid-cols-2">
          {gpu.nodes.map((n) => {
            const nt = n.usedPct >= 90 ? 'red' : n.usedPct >= 75 ? 'amber' : n.usedPct > 0 ? 'green' : 'neutral';
            return (
              <div key={n.id} className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2.5">
                <div className="flex items-center justify-between">
                  <span className="tnum flex items-center gap-1.5 text-[0.8rem] font-medium"><Icon name="cpu" size={13} className="text-[var(--fg-muted)]" />{n.name}</span>
                  <span className="text-[0.7rem] text-[var(--fg-subtle)]">{n.model}</span>
                </div>
                <div className="mt-1.5 flex items-center gap-1.5">
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--surface-2)]"><span className="block h-full rounded-full" style={{ width: `${n.usedPct}%`, background: nt === 'neutral' ? 'var(--fg-subtle)' : `var(--${nt})` }} /></span>
                  <span className="tnum w-9 text-right text-[0.74rem] font-semibold" style={{ color: nt === 'neutral' ? 'var(--fg-subtle)' : `var(--${nt})` }}>{n.usedPct}%</span>
                </div>
                <div className="mt-1 flex justify-between text-[0.7rem] text-[var(--fg-muted)]">
                  <span>메모리 {n.memPct}% · {n.temp}°C</span>
                  <span className="truncate">{n.job ?? '유휴'}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function KpiModal() {
  const kpiFilter = useDatasetStore((s) => s.kpiFilter);
  const setKpiFilter = useDatasetStore((s) => s.setKpiFilter);
  const datasets = useDatasetStore((s) => s.data.datasets);
  const jobs = useDatasetStore((s) => s.data.trainingJobs);
  const openDrawer = useDatasetStore((s) => s.openDrawer);
  const openJob = useDatasetStore((s) => s.openJob);

  if (!kpiFilter) return null;
  const close = () => setKpiFilter(null);

  let title: ReactNode;
  let body: ReactNode;
  let badge = '';
  let width = 'w-[1120px]';

  if (kpiFilter === 'all' || kpiFilter === 'available' || kpiFilter === 'reviewing') {
    const rows = kpiFilter === 'all' ? datasets : datasets.filter((d) => d.status === (kpiFilter === 'available' ? 'available' : 'reviewing'));
    title = kpiFilter === 'all' ? '전체 데이터셋' : kpiFilter === 'available' ? '사용 가능 데이터셋' : '검수 대기 데이터셋';
    const sampleSum = rows.reduce((a, r) => a + r.samples, 0);
    badge = `${rows.length}개 · 샘플 ${sampleSum.toLocaleString('en-US')}`;
    body = rows.length
      ? <div className="-mx-1"><DataTable columns={datasetColumns} rows={rows} align="center" onRowClick={(r) => { close(); openDrawer(r.id); }} /></div>
      : <Empty text="해당하는 데이터셋이 없습니다." />;
  } else if (kpiFilter === 'lackClass') {
    const rows: LackRow[] = datasets.flatMap((d) => d.classes.filter((c) => c.lack).map((c) => ({ ds: d, c })));
    title = '데이터 부족 클래스';
    badge = `${rows.length}개`;
    body = rows.length
      ? <div className="-mx-1"><DataTable columns={lackColumns} rows={rows} align="center" onRowClick={(r) => { close(); openDrawer(r.ds.id); }} /></div>
      : <Empty text="데이터 부족 클래스가 없습니다." />;
  } else if (kpiFilter === 'running') {
    const rows = jobs.filter((j) => j.status === 'running');
    title = '진행 중 학습 작업';
    badge = `${rows.length}건`;
    body = rows.length
      ? <div className="-mx-1"><DataTable columns={jobColumns} rows={rows} align="center" onRowClick={(r) => { close(); openJob(r.id); }} /></div>
      : <Empty text="진행 중인 학습 작업이 없습니다." />;
  } else {
    title = 'GPU 자원 상세';
    width = 'w-[760px]';
    body = <GpuDetail />;
  }

  return (
    <Modal open onClose={close} widthClass={width} title={
      <span className="flex items-center gap-2">
        {title}
        {badge ? <span className="tnum rounded-md bg-[var(--surface-2)] px-1.5 py-0.5 text-[0.74rem] font-semibold text-[var(--fg-muted)]">{badge}</span> : null}
      </span>
    }>
      {body}
      {kpiFilter !== 'gpu' ? <p className="mt-2 text-[0.72rem] text-[var(--fg-subtle)]">행을 선택하면 상세 {kpiFilter === 'running' ? '학습 작업' : '데이터셋'}이 열립니다.</p> : null}
    </Modal>
  );
}
