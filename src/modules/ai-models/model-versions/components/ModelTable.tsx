/**
 * ============================================================================
 * 파일: src/modules/ai-models/model-versions/components/ModelTable.tsx
 * 목적: 모델 목록 표
 * 설명: 등록된 AI 모델의 도메인·유형·개발/검증/배포 상태·대표 성능·적용 대상·마지막
 *       배포일·담당자를 보여준다. 개발 상태·검증 상태·배포 상태는 서로 다른 축이며
 *       분리해 표기한다. 대표 성능은 항상 지표 이름과 함께 표기한다. 카드 헤더 안에
 *       도메인·모델 유형·배포 상태 필터를 두고, 행 클릭 시 상세 드로어를 연다.
 * 주요 export: ModelTable, modelColumns, modelColumnsCompact
 * ============================================================================
 */
import { useMemo, useState } from 'react';
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { StatusPill } from '@/shared/ui/StatusPill';
import { Icon } from '@/shared/ui/Icon';
import { useModelStore } from '../store';
import { DOMAIN, MODEL_TYPE, DEV_STATE, VAL_STATE, DEPLOY_STATE, type Model, type Domain, type ModelType, type DeployState } from '../mock';
import { TypeBadge, DomainChip, MetricValue } from './bits';

const PAGE_SIZE = 8;

/** 모델명 · 버전 (분리 표기) */
function NameCell({ m }: { m: Model }) {
  return (
    <span className="inline-flex flex-col items-center leading-tight">
      <span className="whitespace-nowrap font-medium">{m.label}</span>
      <span className="tnum whitespace-nowrap text-[0.68rem] text-[var(--fg-subtle)]">{m.id}</span>
    </span>
  );
}

export const modelColumns: Column<Model>[] = [
  { header: '모델명', cell: (m) => <NameCell m={m} /> },
  { header: '버전', cell: (m) => <span className="tnum whitespace-nowrap font-semibold">v{m.version}</span> },
  { header: '적용 도메인', cell: (m) => <DomainChip domain={m.domain} /> },
  { header: '모델 유형', cell: (m) => <TypeBadge type={m.type} /> },
  { header: '개발 상태', cell: (m) => <StatusPill tone={DEV_STATE[m.devState].tone as never}>{DEV_STATE[m.devState].label}</StatusPill> },
  { header: '검증 상태', cell: (m) => <StatusPill tone={VAL_STATE[m.valState].tone as never}>{VAL_STATE[m.valState].label}</StatusPill> },
  { header: '배포 상태', cell: (m) => <StatusPill tone={DEPLOY_STATE[m.deployState].tone as never}>{DEPLOY_STATE[m.deployState].label}</StatusPill> },
  { header: '대표 성능', cell: (m) => <MetricValue name={m.metric.name} value={m.metric.value} /> },
  { header: '적용 대상', cell: (m) => <span className="whitespace-nowrap text-[0.82rem] text-[var(--fg-muted)]">{m.targetSummary}</span> },
  { header: '마지막 배포일', cell: (m) => <span className="tnum whitespace-nowrap text-[var(--fg-muted)]">{m.lastDeploy}</span> },
  { header: '담당자', cell: (m) => <span className="whitespace-nowrap text-[var(--fg-muted)]">{m.owner}</span> },
  { header: '액션', cell: () => <span className="inline-flex items-center gap-1 whitespace-nowrap text-[0.78rem] font-medium text-[var(--accent)]">상세<Icon name="chevron-right" size={13} /></span> },
];

/** 컴팩트 열 (KPI 목록 모달용) */
export const modelColumnsCompact: Column<Model>[] = [
  { header: '모델명', cell: (m) => <NameCell m={m} /> },
  { header: '버전', cell: (m) => <span className="tnum whitespace-nowrap font-semibold">v{m.version}</span> },
  { header: '도메인', cell: (m) => <DomainChip domain={m.domain} /> },
  { header: '유형', cell: (m) => <TypeBadge type={m.type} /> },
  { header: '개발 상태', cell: (m) => <StatusPill tone={DEV_STATE[m.devState].tone as never}>{DEV_STATE[m.devState].label}</StatusPill> },
  { header: '검증 상태', cell: (m) => <StatusPill tone={VAL_STATE[m.valState].tone as never}>{VAL_STATE[m.valState].label}</StatusPill> },
  { header: '배포 상태', cell: (m) => <StatusPill tone={DEPLOY_STATE[m.deployState].tone as never}>{DEPLOY_STATE[m.deployState].label}</StatusPill> },
  { header: '대표 성능', cell: (m) => <MetricValue name={m.metric.name} value={m.metric.value} /> },
  { header: '드리프트', cell: (m) => <span className="tnum whitespace-nowrap font-semibold" style={{ color: m.drift >= 5 ? 'var(--red)' : 'var(--fg)' }}>{m.drift.toFixed(1)}%</span> },
];

export function ModelTable() {
  const models = useModelStore((s) => s.data.models);
  const openModel = useModelStore((s) => s.openModel);
  const openRegister = useModelStore((s) => s.openRegister);
  const [domain, setDomain] = useState<'all' | Domain>('all');
  const [type, setType] = useState<'all' | ModelType>('all');
  const [deploy, setDeploy] = useState<'all' | DeployState>('all');
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    let list = models;
    if (domain !== 'all') list = list.filter((m) => m.domain === domain);
    if (type !== 'all') list = list.filter((m) => m.type === type);
    if (deploy !== 'all') list = list.filter((m) => m.deployState === deploy);
    return list;
  }, [models, domain, type, deploy]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pages - 1);
  const rows = filtered.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);
  const sel = 'h-8 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 text-[0.78rem] font-medium focus:outline-none';

  return (
    <Card className="flex flex-col">
      <CardHeader
        title={<span className="flex items-center gap-2">모델 목록<span className="tnum text-[0.78rem] font-normal text-[var(--fg-subtle)]">{filtered.length}개</span></span>}
        actions={
          <div className="flex flex-wrap items-center gap-1.5">
            <select value={domain} onChange={(e) => { setDomain(e.target.value as never); setPage(0); }} className={sel}>
              <option value="all">전체 도메인</option>
              {Object.entries(DOMAIN).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
            <select value={type} onChange={(e) => { setType(e.target.value as never); setPage(0); }} className={sel}>
              <option value="all">전체 유형</option>
              {Object.entries(MODEL_TYPE).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
            <select value={deploy} onChange={(e) => { setDeploy(e.target.value as never); setPage(0); }} className={sel}>
              <option value="all">전체 배포 상태</option>
              {Object.entries(DEPLOY_STATE).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
            <button onClick={openRegister} className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-[0.78rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>
              <Icon name="plus" size={13} />모델 등록
            </button>
          </div>
        }
      />
      <CardBody className="flex flex-col p-1">
        {rows.length === 0 ? (
          <div className="grid place-items-center gap-1 py-10 text-center">
            <Icon name="git-branch" size={22} className="mx-auto text-[var(--fg-subtle)]" />
            <span className="text-[0.86rem] font-medium">조건에 해당하는 모델이 없습니다.</span>
          </div>
        ) : (
          <>
            <DataTable columns={modelColumns} rows={rows} align="center" onRowClick={(m) => openModel(m.id)} />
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
