/**
 * ============================================================================
 * 파일: src/modules/ai-models/label-review/components/KpiCards.tsx
 * 목적: 오탐 검토 핵심 현황 카드 6종
 * 설명: ①오탐 검토 대기 ②미탐 검토 대기 ③긴급 검토 ④담당자 미지정 ⑤동결 검증셋
 *       후보 ⑥주간 재발률. ①~⑤는 목록 모달(KpiModal)로, ⑥은 반복 오탐 분석으로
 *       연결한다. 값 파생은 store.data.kpi(단일 진실원본 파생)에서만 하여 카드 숫자 =
 *       목록 개수가 항상 일치하게 한다.
 * 주요 export: KpiCards
 * ============================================================================
 */
import type { ReactNode } from 'react';
import { Card } from '@/shared/ui/Card';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { useReviewStore } from '../store';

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

export function KpiCards() {
  const kpi = useReviewStore((s) => s.data.kpi);
  const setKpi = useReviewStore((s) => s.setKpiFilter);
  const openRepeat = useReviewStore((s) => s.openRepeat);

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">
      {/* ① 오탐 검토 대기 */}
      <KpiCard icon="thumbs-down" tone="amber" title="오탐 검토 대기" titleHint="AI가 정상을 이상으로 잘못 판정한 미검토 건" value={`${kpi.fpPending}`} unit="건" valueTone={kpi.fpPending > 0 ? 'amber' : undefined} onClick={() => setKpi('fpPending')}>
        <span className="text-[var(--fg-subtle)]">1클릭 라벨링 대상</span>
      </KpiCard>

      {/* ② 미탐 검토 대기 */}
      <KpiCard icon="alert-triangle" tone="red" title="미탐 검토 대기" titleHint="AI가 이상을 정상으로 놓친 미검토 건 — 우선 검토" value={`${kpi.fnPending}`} unit="건" valueTone={kpi.fnPending > 0 ? 'red' : undefined} onClick={() => setKpi('fnPending')}>
        <span className="text-[var(--fg-subtle)]">누락 위험 · 우선 검토</span>
      </KpiCard>

      {/* ③ 긴급 검토 */}
      <KpiCard icon="siren" tone="red" title="긴급 검토" titleHint="우선순위 긴급인 미검토 건" value={`${kpi.urgent}`} unit="건" valueTone={kpi.urgent > 0 ? 'red' : undefined} onClick={() => setKpi('urgent')}>
        <span className="text-[var(--fg-subtle)]">즉시 처리 필요</span>
      </KpiCard>

      {/* ④ 담당자 미지정 */}
      <KpiCard icon="user" tone="blue" title="담당자 미지정" titleHint="담당자가 배정되지 않은 미검토 건" value={`${kpi.unassigned}`} unit="건" valueTone={kpi.unassigned > 0 ? 'blue' : undefined} onClick={() => setKpi('unassigned')}>
        <span className="text-[var(--fg-subtle)]">배정 필요</span>
      </KpiCard>

      {/* ⑤ 동결 검증셋 후보 */}
      <KpiCard icon="lock" tone="violet" title="동결 검증셋 후보" titleHint="재발 차단용 고정 검증셋에 반영할 후보 건" value={`${kpi.freeze}`} unit="건" onClick={() => setKpi('freeze')}>
        <span className="text-[var(--fg-subtle)]">재발 차단 검증셋</span>
      </KpiCard>

      {/* ⑥ 주간 재발률 */}
      <KpiCard icon="history" tone="green" title="주간 재발률" titleHint="이전에 검토·수정한 오탐이 다시 발생한 비율" value={`${kpi.recurrence.pct}`} unit="%" valueTone={kpi.recurrence.pct >= 6 ? 'red' : kpi.recurrence.pct >= 4 ? 'amber' : 'green'} onClick={() => openRepeat()}>
        <span className="flex flex-wrap justify-center gap-x-3 gap-y-0.5">
          <Sub label="전주 대비" value={`${kpi.recurrence.deltaP > 0 ? '+' : ''}${kpi.recurrence.deltaP}%p`} tone={kpi.recurrence.deltaP <= 0 ? 'green' : 'red'} />
        </span>
      </KpiCard>
    </div>
  );
}
