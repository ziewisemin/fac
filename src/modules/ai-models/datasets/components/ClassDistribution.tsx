/**
 * ============================================================================
 * 파일: src/modules/ai-models/datasets/components/ClassDistribution.tsx
 * 목적: 데이터 부족·불균형 클래스 요약 카드 + 클래스 분포 막대 (공용)
 * 설명: 전체 데이터셋에서 데이터 부족(lack)·클래스 불균형(imbalance) 클래스를 모아
 *       데이터셋 맥락과 함께 강조 표시한다. 행 클릭 시 해당 데이터셋 드로어를 연다.
 *       ClassBar는 학습/검증/테스트 분할을 누적 막대로 보여주며 드로어의 클래스 분포
 *       탭에서 재사용한다. 하단에서 검토 대기 데이터 라벨링(label-queue)으로 이동한다.
 * 주요 export: ClassDistribution, ClassBar
 * ============================================================================
 */
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { Icon } from '@/shared/ui/Icon';
import { useNavStore } from '@/core/router/navStore';
import { useDatasetStore } from '../store';
import { LACK_REASON, type ClassStat } from '../mock';

/** 부족/불균형 배지 */
function LackBadge({ c }: { c: ClassStat }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      {c.lack ? (
        <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[0.68rem] font-semibold" style={{ background: 'var(--red-soft)', color: 'var(--red)' }}>
          <Icon name="battery-warning" size={11} />부족{c.lackReason ? ` · ${LACK_REASON[c.lackReason].label}` : ''}
        </span>
      ) : null}
      {c.imbalance ? (
        <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[0.68rem] font-semibold" style={{ background: 'var(--amber-soft)', color: 'var(--amber)' }}>
          <Icon name="shuffle" size={11} />불균형
        </span>
      ) : null}
    </span>
  );
}

/** 클래스 분포 막대 (학습/검증/테스트 누적 + 부족·불균형 배지) */
export function ClassBar({ c, maxTotal }: { c: ClassStat; maxTotal: number }) {
  const widthPct = maxTotal > 0 ? (c.total / maxTotal) * 100 : 0;
  const seg = (n: number) => (c.total > 0 ? (n / c.total) * 100 : 0);
  return (
    <div className={`rounded-lg border p-2.5 ${c.lack ? 'border-[var(--red)]/40 bg-[var(--red-soft)]' : c.imbalance ? 'border-[var(--amber)]/40 bg-[var(--amber-soft)]' : 'border-[var(--border)] bg-[var(--surface)]'}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-[0.82rem] font-medium">
          {c.name}
          {c.recentAdded > 0 ? <span className="tnum text-[0.68rem] text-[var(--green)]">+{c.recentAdded} 최근</span> : null}
        </span>
        <span className="tnum text-[0.8rem] font-semibold">{c.total.toLocaleString('en-US')}</span>
      </div>
      <div className="mt-1.5" style={{ width: `${Math.max(8, widthPct)}%` }}>
        <div className="flex h-2 w-full overflow-hidden rounded-full bg-[var(--surface-2)]">
          <span className="block h-full" style={{ width: `${seg(c.train)}%`, background: 'var(--accent)' }} title={`학습 ${c.train}`} />
          <span className="block h-full" style={{ width: `${seg(c.val)}%`, background: 'var(--violet)' }} title={`검증 ${c.val}`} />
          <span className="block h-full" style={{ width: `${seg(c.test)}%`, background: 'var(--blue)' }} title={`테스트 ${c.test}`} />
        </div>
      </div>
      <div className="mt-1.5 flex items-center justify-between gap-2">
        <span className="flex flex-wrap gap-x-2.5 text-[0.7rem] text-[var(--fg-muted)]">
          <span><span className="inline-block h-1.5 w-1.5 rounded-full align-middle" style={{ background: 'var(--accent)' }} /> 학습 <span className="tnum font-semibold text-[var(--fg)]">{c.train.toLocaleString('en-US')}</span></span>
          <span><span className="inline-block h-1.5 w-1.5 rounded-full align-middle" style={{ background: 'var(--violet)' }} /> 검증 <span className="tnum font-semibold text-[var(--fg)]">{c.val.toLocaleString('en-US')}</span></span>
          <span><span className="inline-block h-1.5 w-1.5 rounded-full align-middle" style={{ background: 'var(--blue)' }} /> 테스트 <span className="tnum font-semibold text-[var(--fg)]">{c.test.toLocaleString('en-US')}</span></span>
        </span>
        <LackBadge c={c} />
      </div>
    </div>
  );
}

export function ClassDistribution() {
  const datasets = useDatasetStore((s) => s.data.datasets);
  const openDrawer = useDatasetStore((s) => s.openDrawer);
  const navigate = useNavStore((s) => s.navigate);

  // 전체 데이터셋에서 부족·불균형 클래스 수집 (부족 우선)
  const flagged = datasets
    .flatMap((d) => d.classes.filter((c) => c.lack || c.imbalance).map((c) => ({ ds: d, c })))
    .sort((a, b) => Number(b.c.lack) - Number(a.c.lack) || a.c.total - b.c.total);
  const lackCount = flagged.filter((f) => f.c.lack).length;

  return (
    <Card className="flex flex-col">
      <CardHeader
        title={<span className="flex items-center gap-2"><Icon name="battery-warning" size={16} className="text-[var(--fg-muted)]" />데이터 부족·불균형 클래스<span className="tnum text-[0.78rem] font-normal text-[var(--fg-subtle)]">{flagged.length}건 · 부족 {lackCount}</span></span>}
        actions={<button onClick={() => navigate('label-queue')} className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 text-[0.78rem] font-medium hover:bg-[var(--surface-2)]"><Icon name="tags" size={13} />검토 대기 데이터 라벨링</button>}
      />
      <CardBody className="flex flex-col gap-2">
        {flagged.length === 0 ? (
          <div className="grid place-items-center gap-1 py-8 text-center">
            <Icon name="check-circle" size={22} className="text-[var(--green)]" />
            <span className="text-[0.86rem] font-medium">부족·불균형 클래스가 없습니다.</span>
          </div>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {flagged.slice(0, 8).map(({ ds, c }, i) => (
              <button key={`${ds.id}-${c.name}-${i}`} onClick={() => openDrawer(ds.id)} className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2.5 text-left hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)]">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-[0.8rem] font-medium">{c.name}</span>
                  <span className="tnum shrink-0 text-[0.78rem] font-semibold">{c.total.toLocaleString('en-US')}</span>
                </div>
                <div className="mt-0.5 truncate text-[0.72rem] text-[var(--fg-muted)]">{ds.name} · {ds.version}</div>
                <div className="mt-1.5"><LackBadge c={c} /></div>
              </button>
            ))}
          </div>
        )}
        {flagged.length > 8 ? <p className="text-center text-[0.72rem] text-[var(--fg-subtle)]">외 {flagged.length - 8}건 · 데이터셋 상세에서 전체 확인</p> : null}
      </CardBody>
    </Card>
  );
}
