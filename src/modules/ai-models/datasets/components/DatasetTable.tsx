/**
 * ============================================================================
 * 파일: src/modules/ai-models/datasets/components/DatasetTable.tsx
 * 목적: 데이터셋 목록 표 + 데이터 유형 배지
 * 설명: 등록된 학습 데이터셋을 표로 보여준다. 컬럼은 데이터셋명·버전·적용 도메인·
 *       데이터 유형·샘플 수·클래스 수·데이터 기간·품질 점수·검증셋 동결 여부·사용
 *       모델 수·상태·담당자·액션. 카드 헤더에 데이터 유형/상태 필터(<select>)를 두고
 *       8건 단위로 페이지네이션한다. 행 클릭 시 상세 드로어(DatasetDrawer)를 연다.
 *       KPI 목록 모달(KpiModal)이 datasetColumns를 재사용한다.
 * 주요 export: DatasetTable, datasetColumns, DataTypeBadge
 * ============================================================================
 */
import { useMemo, useState } from 'react';
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { StatusPill } from '@/shared/ui/StatusPill';
import { Icon } from '@/shared/ui/Icon';
import { useDatasetStore } from '../store';
import { DATA_TYPE, DATASET_STATUS, QUALITY_STATUS, type DataType, type Dataset, type DatasetStatus } from '../mock';

const PAGE_SIZE = 8;

/** 데이터 유형 배지 (아이콘 + 라벨) */
export function DataTypeBadge({ type }: { type: DataType }) {
  const t = DATA_TYPE[type];
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap font-medium">
      <Icon name={t.icon} size={13} className="text-[var(--fg-muted)]" />
      {t.label}
    </span>
  );
}

/** 품질 점수 셀 (색상) */
function QualityCell({ d }: { d: Dataset }) {
  const q = QUALITY_STATUS[d.qualityStatus];
  const tone = d.qualityScore >= 85 ? 'green' : d.qualityScore >= 70 ? 'amber' : 'red';
  return (
    <span className="inline-flex flex-col items-center gap-0.5">
      <span className="tnum text-[0.84rem] font-semibold" style={{ color: `var(--${tone})` }}>{d.qualityScore}</span>
      <span className="whitespace-nowrap text-[0.66rem]" style={{ color: `var(--${q.tone === 'neutral' ? 'fg-muted' : q.tone})` }}>{q.label}</span>
    </span>
  );
}

export const datasetColumns: Column<Dataset>[] = [
  { header: '데이터셋명', cell: (r) => <span className="whitespace-nowrap font-medium">{r.name}</span> },
  { header: '버전', cell: (r) => <span className="tnum whitespace-nowrap text-[var(--fg-muted)]">{r.version}</span> },
  { header: '적용 도메인', cell: (r) => <span className="whitespace-nowrap">{r.domain}</span> },
  { header: '데이터 유형', cell: (r) => <DataTypeBadge type={r.dataType} /> },
  { header: '샘플 수', cell: (r) => <span className="tnum whitespace-nowrap font-semibold">{r.samples.toLocaleString('en-US')}</span> },
  { header: '클래스 수', cell: (r) => <span className="tnum whitespace-nowrap">{r.classCount}</span> },
  { header: '데이터 기간', cell: (r) => <span className="whitespace-nowrap text-[0.78rem] text-[var(--fg-muted)]">{r.period}</span> },
  { header: '품질 점수', cell: (r) => <QualityCell d={r} /> },
  {
    header: '검증셋 동결',
    cell: (r) => r.frozen
      ? <span className="inline-flex items-center gap-1 whitespace-nowrap text-[0.76rem] font-medium text-[var(--violet)]"><Icon name="lock" size={12} />동결</span>
      : <span className="whitespace-nowrap text-[0.76rem] text-[var(--fg-subtle)]">미동결</span>,
  },
  { header: '사용 모델 수', cell: (r) => <span className="tnum whitespace-nowrap">{r.usedModels}</span> },
  { header: '상태', cell: (r) => <StatusPill tone={DATASET_STATUS[r.status].tone as never}>{DATASET_STATUS[r.status].label}</StatusPill> },
  { header: '담당자', cell: (r) => <span className="whitespace-nowrap text-[var(--fg-muted)]">{r.owner}</span> },
  {
    header: '액션',
    cell: (r) => <ActionCell d={r} />,
  },
];

/** 액션 셀 (행 클릭 전파 차단) */
function ActionCell({ d }: { d: Dataset }) {
  const openJobCreate = useDatasetStore((s) => s.openJobCreate);
  const openDrawer = useDatasetStore((s) => s.openDrawer);
  return (
    <span className="inline-flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
      <button onClick={() => openDrawer(d.id)} className="rounded-md border border-[var(--border)] px-2 py-1 text-[0.72rem] font-medium hover:bg-[var(--surface-2)]">상세</button>
      <button onClick={() => openJobCreate()} className="rounded-md border border-[var(--border)] px-2 py-1 text-[0.72rem] font-medium hover:bg-[var(--surface-2)]">학습</button>
    </span>
  );
}

export function DatasetTable() {
  const datasets = useDatasetStore((s) => s.data.datasets);
  const openDrawer = useDatasetStore((s) => s.openDrawer);
  const openCreate = useDatasetStore((s) => s.openCreate);
  const [type, setType] = useState<'all' | DataType>('all');
  const [status, setStatus] = useState<'all' | DatasetStatus>('all');
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    let list = datasets;
    if (type !== 'all') list = list.filter((d) => d.dataType === type);
    if (status !== 'all') list = list.filter((d) => d.status === status);
    return list;
  }, [datasets, type, status]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pages - 1);
  const rows = filtered.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);
  const sel = 'h-8 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 text-[0.78rem] font-medium focus:outline-none';

  return (
    <Card className="flex flex-col">
      <CardHeader
        title={<span className="flex items-center gap-2"><Icon name="database" size={16} className="text-[var(--fg-muted)]" />데이터셋 목록<span className="tnum text-[0.78rem] font-normal text-[var(--fg-subtle)]">{filtered.length}개</span></span>}
        actions={
          <div className="flex flex-wrap items-center gap-1.5">
            <select value={type} onChange={(e) => { setType(e.target.value as never); setPage(0); }} className={sel}>
              <option value="all">전체 유형</option>
              {Object.entries(DATA_TYPE).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
            <select value={status} onChange={(e) => { setStatus(e.target.value as never); setPage(0); }} className={sel}>
              <option value="all">전체 상태</option>
              {Object.entries(DATASET_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
            <button onClick={openCreate} className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-[0.78rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>
              <Icon name="plus" size={13} />데이터셋 생성
            </button>
          </div>
        }
      />
      <CardBody className="flex flex-col p-1">
        {rows.length === 0 ? (
          <div className="grid place-items-center gap-1 py-10 text-center">
            <Icon name="database" size={22} className="text-[var(--fg-subtle)]" />
            <span className="text-[0.86rem] font-medium">조건에 해당하는 데이터셋이 없습니다.</span>
          </div>
        ) : (
          <>
            <DataTable columns={datasetColumns} rows={rows} align="center" onRowClick={(r) => openDrawer(r.id)} />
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
