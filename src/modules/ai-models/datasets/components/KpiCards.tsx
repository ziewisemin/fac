/**
 * ============================================================================
 * 파일: src/modules/ai-models/datasets/components/KpiCards.tsx
 * 목적: 학습 데이터 관리 핵심 현황 카드 6종
 * 설명: ①전체 데이터셋 ②사용 가능 데이터 ③검수 대기 데이터 ④데이터 부족 클래스
 *       ⑤진행 중 학습 ⑥GPU 사용 상태. 전부 클릭 가능하며 숫자·보조 정보는 가운데
 *       정렬. 값 파생은 store.data.kpi(단일 진실원본 파생)에서만 하여 카드 숫자 =
 *       목록 개수/합계가 항상 일치하게 한다. 클릭 시 KpiModal(동일 술어 목록)을 연다.
 * 주요 export: KpiCards
 * ============================================================================
 */
import type { ReactNode } from 'react';
import { Card } from '@/shared/ui/Card';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { useDatasetStore, type KpiFilter } from '../store';

function KpiCard({ icon, tone, title, titleHint, value, unit, valueTone, children, onClick }: {
  icon: string; tone: string; title: string; titleHint?: string; value: string; unit?: string; valueTone?: string; children: ReactNode; onClick?: () => void;
}) {
  return (
    <Card onClick={onClick} className={cn('flex flex-col p-4 transition-colors', onClick && 'cursor-pointer hover:border-[var(--border-strong)]')}>
      <div className="flex items-center gap-2">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg" style={{ background: `var(--${tone}-soft)`, color: `var(--${tone})` }}>
          <Icon name={icon} size={16} strokeWidth={2} />
        </span>
        <span className="break-keep text-[0.8rem] font-medium text-[var(--fg-muted)]" title={titleHint}>{title}</span>
      </div>
      <div className="mt-3 flex items-baseline justify-center gap-1">
        <span className="tnum text-[1.6rem] font-semibold leading-none tracking-tight" style={valueTone ? { color: `var(--${valueTone})` } : undefined}>{value}</span>
        {unit ? <span className="text-[0.82rem] font-medium text-[var(--fg-muted)]">{unit}</span> : null}
      </div>
      <div className="mt-2 text-center text-[0.74rem] text-[var(--fg-muted)]">{children}</div>
    </Card>
  );
}

function Sub({ label, value, tone }: { label: string; value: string | number; tone: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: `var(--${tone})` }} />
      {label} <span className="tnum font-semibold text-[var(--fg)]">{value}</span>
    </span>
  );
}

function fmt(n: number): string {
  return n.toLocaleString('en-US');
}

export function KpiCards() {
  const kpi = useDatasetStore((s) => s.data.kpi);
  const setKpi = useDatasetStore((s) => s.setKpiFilter);
  const open = (k: KpiFilter) => setKpi(k);

  const gpuTone = kpi.gpu.usedPct >= 90 ? 'red' : kpi.gpu.usedPct >= 75 ? 'amber' : 'green';

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      {/* ① 전체 데이터셋 */}
      <KpiCard icon="database" tone="accent" title="전체 데이터셋" titleHint="등록된 전체 학습 데이터셋 수" value={fmt(kpi.total)} unit="개" onClick={() => open('all')}>
        <span className="flex flex-wrap justify-center gap-x-3 gap-y-0.5">
          <Sub label="사용 가능" value={kpi.available} tone="green" />
          <Sub label="검수 중" value={kpi.reviewing.count} tone="amber" />
        </span>
      </KpiCard>

      {/* ② 사용 가능 데이터 */}
      <KpiCard icon="check-circle" tone="green" title="사용 가능 데이터" titleHint="학습에 바로 사용 가능한 데이터셋(사용 가능 상태)" value={fmt(kpi.available)} unit="개" valueTone={kpi.available > 0 ? 'green' : undefined} onClick={() => open('available')}>
        <span className="flex flex-wrap justify-center gap-x-3 gap-y-0.5">
          <Sub label="전체 대비" value={`${kpi.total ? Math.round((kpi.available / kpi.total) * 100) : 0}%`} tone="green" />
        </span>
      </KpiCard>

      {/* ③ 검수 대기 데이터 */}
      <KpiCard icon="clipboard-list" tone="amber" title="검수 대기 데이터" titleHint="검수 중 상태인 데이터셋 건수와 샘플 합계" value={fmt(kpi.reviewing.count)} unit="개" valueTone={kpi.reviewing.count > 0 ? 'amber' : undefined} onClick={() => open('reviewing')}>
        <span className="flex flex-wrap justify-center gap-x-3 gap-y-0.5">
          <Sub label="샘플 합" value={`${fmt(kpi.reviewing.samples)}`} tone="amber" />
        </span>
      </KpiCard>

      {/* ④ 데이터 부족 클래스 */}
      <KpiCard icon="battery-warning" tone="red" title="데이터 부족 클래스" titleHint="샘플이 부족한 클래스 수 (전체 데이터셋 합)" value={fmt(kpi.lackClass)} unit="개" valueTone={kpi.lackClass > 0 ? 'red' : undefined} onClick={() => open('lackClass')}>
        <span className="flex flex-wrap justify-center gap-x-3 gap-y-0.5">
          <span className="break-keep text-[var(--fg-subtle)]">보강·수집 필요</span>
        </span>
      </KpiCard>

      {/* ⑤ 진행 중 학습 */}
      <KpiCard icon="brain-circuit" tone="violet" title="진행 중 학습" titleHint="현재 실행 중인 학습 작업 수" value={fmt(kpi.running)} unit="건" valueTone={kpi.running > 0 ? 'violet' : undefined} onClick={() => open('running')}>
        <span className="flex flex-wrap justify-center gap-x-3 gap-y-0.5">
          <Sub label="GPU 노드" value={`${kpi.gpu.usedGpus}/${kpi.gpu.totalGpus}`} tone="violet" />
        </span>
      </KpiCard>

      {/* ⑥ GPU 사용 상태 */}
      <KpiCard icon="cpu" tone={gpuTone} title="GPU 사용 상태" titleHint="학습 서버 GPU 평균 사용률" value={`${kpi.gpu.usedPct}`} unit="%" valueTone={gpuTone} onClick={() => open('gpu')}>
        <span className="flex flex-wrap justify-center gap-x-3 gap-y-0.5">
          <Sub label="가동" value={`${kpi.gpu.usedGpus}/${kpi.gpu.totalGpus}`} tone={gpuTone} />
        </span>
      </KpiCard>
    </div>
  );
}
