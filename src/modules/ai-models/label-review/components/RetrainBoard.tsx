/**
 * ============================================================================
 * 파일: src/modules/ai-models/label-review/components/RetrainBoard.tsx
 * 목적: 재학습 기여 현황 보드 (오탐 학습 루프의 중심)
 * 설명: 검토·수정된 오탐(False-Positive)이 모델 재학습 데이터로 어떻게 쌓이는지를
 *       모델별로 집계한다. 모델마다 재학습 후보 건수·클래스 구성·오탐 원인 구성·예상
 *       학습 기여를 보여주고, "재학습 배치 구성"으로 검토 결과를 학습 데이터 관리에
 *       반영하도록 연결한다. 오탐을 "확인하고 끝"이 아니라 "학습으로 되돌리는" 흐름의
 *       진입점이다.
 * 주요 export: RetrainBoard, isRetrainReady
 * ============================================================================
 */
import { useMemo, useState } from 'react';
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { useReviewStore } from '../store';
import { CLASS, FP_CAUSE, MODEL, type ReviewItem, type ModelKey, type DetClass, type FpCause } from '../mock';

/** 재학습에 쓸 수 있는(검토로 확정된) 오탐·불일치·미탐 항목 */
export function isRetrainReady(i: ReviewItem): boolean {
  const reviewed = i.retrainCandidate || ['done', 'retrain', 'validated'].includes(i.status);
  return reviewed && (i.kind === 'fp' || i.kind === 'mismatch' || i.kind === 'fn');
}

function topDist<T extends string>(items: ReviewItem[], pick: (i: ReviewItem) => T | undefined): [T, number][] {
  const m = new Map<T, number>();
  items.forEach((i) => { const k = pick(i); if (k) m.set(k, (m.get(k) ?? 0) + 1); });
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}

function ModelCard({ modelKey, items }: { modelKey: ModelKey; items: ReviewItem[] }) {
  const openBatch = useReviewStore((s) => s.openBatch);
  const model = MODEL[modelKey];
  const clsDist = topDist<DetClass>(items, (i) => i.workerVerdict ?? i.classLabel);
  const causeDist = topDist<FpCause>(items, (i) => i.fpCause);
  const has = items.length > 0;

  return (
    <div className="flex flex-col gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[0.86rem] font-semibold"><Icon name="brain-circuit" size={14} className="text-[var(--fg-muted)]" />{model.name}</div>
          <div className="tnum mt-0.5 text-[0.72rem] text-[var(--fg-subtle)]">{model.version}</div>
        </div>
        <div className="text-right">
          <div className="tnum text-[1.3rem] font-bold leading-none" style={{ color: has ? 'var(--accent)' : 'var(--fg-subtle)' }}>{items.length}</div>
          <div className="text-[0.66rem] text-[var(--fg-subtle)]">재학습 후보</div>
        </div>
      </div>

      {has ? (
        <>
          <div className="grid gap-1.5">
            <span className="text-[0.7rem] font-medium text-[var(--fg-muted)]">클래스 구성</span>
            <div className="flex flex-wrap gap-1">
              {clsDist.slice(0, 4).map(([c, n]) => (
                <span key={c} className="tnum inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[0.68rem] font-semibold" style={{ background: `var(--${CLASS[c].tone}-soft)`, color: `var(--${CLASS[c].tone})` }}>{CLASS[c].label} {n}</span>
              ))}
            </div>
          </div>
          <div className="grid gap-1.5">
            <span className="text-[0.7rem] font-medium text-[var(--fg-muted)]">오탐 원인 구성</span>
            <div className="flex flex-wrap gap-1">
              {causeDist.length ? causeDist.slice(0, 3).map(([c, n]) => (
                <span key={c} className="tnum inline-flex items-center gap-1 rounded-md border border-[var(--border)] px-1.5 py-0.5 text-[0.68rem] font-medium" style={{ color: `var(--${FP_CAUSE[c].tone})` }}>{FP_CAUSE[c].label} {n}</span>
              )) : <span className="text-[0.68rem] text-[var(--fg-subtle)]">원인 미태깅</span>}
            </div>
          </div>
          <button onClick={() => openBatch(modelKey)} className="mt-auto inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-[0.78rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>
            <Icon name="layers" size={13} />재학습 배치 구성
          </button>
        </>
      ) : (
        <div className="grid flex-1 place-items-center py-4 text-center text-[0.74rem] text-[var(--fg-subtle)]">검토 완료된 재학습 후보가 없습니다.</div>
      )}
    </div>
  );
}

const PER_PAGE = 4; // 재학습 기여 현황: 페이지당 모델 4개

export function RetrainBoard() {
  const items = useReviewStore((s) => s.data.items);
  const [page, setPage] = useState(1);
  const ready = useMemo(() => items.filter(isRetrainReady), [items]);

  // 모델 수에 무관하게 등록된 모든 모델을 카드로 집계한다.
  const byModel = useMemo(() => {
    const m = {} as Record<ModelKey, ReviewItem[]>;
    (Object.keys(MODEL) as ModelKey[]).forEach((k) => { m[k] = []; });
    ready.forEach((i) => m[i.modelKey].push(i));
    return m;
  }, [ready]);

  const modelKeys = Object.keys(byModel) as ModelKey[];
  const totalPages = Math.max(1, Math.ceil(modelKeys.length / PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * PER_PAGE;
  const view = modelKeys.slice(start, start + PER_PAGE);

  return (
    <Card className="flex flex-col">
      <CardHeader
        title={<span className="flex items-center gap-2"><Icon name="brain-circuit" size={16} className="text-[var(--fg-muted)]" />재학습 기여 현황<span className="tnum text-[0.78rem] font-normal text-[var(--fg-subtle)]">후보 {ready.length}건</span></span>}
        actions={<span className="hidden text-[0.72rem] text-[var(--fg-subtle)] sm:inline">검토·수정된 오탐이 모델 재학습 데이터로 반영됩니다</span>}
      />
      <CardBody className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {view.map((k) => <ModelCard key={k} modelKey={k} items={byModel[k]} />)}
      </CardBody>
      {modelKeys.length > PER_PAGE ? (
        <div className="flex items-center justify-between gap-2 border-t border-[var(--border)] px-4 py-2.5">
          <span className="tnum text-[0.74rem] text-[var(--fg-subtle)]">총 {modelKeys.length}개 모델 중 <span className="font-medium text-[var(--fg-muted)]">{start + 1}–{Math.min(start + PER_PAGE, modelKeys.length)}</span></span>
          <div className="flex items-center gap-1">
            <PageBtn disabled={safePage === 1} onClick={() => setPage(safePage - 1)}><Icon name="chevron-right" size={15} className="rotate-180" /></PageBtn>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <PageBtn key={p} active={p === safePage} onClick={() => setPage(p)}>{p}</PageBtn>
            ))}
            <PageBtn disabled={safePage === totalPages} onClick={() => setPage(safePage + 1)}><Icon name="chevron-right" size={15} /></PageBtn>
          </div>
        </div>
      ) : null}
    </Card>
  );
}

function PageBtn({ active, disabled, onClick, children }: { active?: boolean; disabled?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled}
      className={cn('inline-flex h-8 min-w-[2rem] items-center justify-center rounded-md px-2 text-[0.78rem] font-medium tabular-nums transition-colors',
        active ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'text-[var(--fg-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--fg)]',
        disabled && 'cursor-not-allowed opacity-40 hover:bg-transparent')}>
      {children}
    </button>
  );
}
