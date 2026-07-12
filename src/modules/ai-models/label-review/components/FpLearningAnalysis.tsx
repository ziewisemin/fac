/**
 * ============================================================================
 * 파일: src/modules/ai-models/label-review/components/FpLearningAnalysis.tsx
 * 목적: 오탐 원인·클래스 혼동·재학습 우선순위 분석 (무엇을 재학습할지)
 * 설명: 오탐이 "왜" 나는지(원인 유형 분포), AI가 어떤 클래스를 무엇으로 오인하는지
 *       (클래스 혼동 상위), 어떤 클래스를 먼저 재학습해야 하는지(우선순위)를 파생해
 *       보여준다. 검토·수정 데이터를 근거로 표적 재학습 방향을 제시하는, "오탐 학습"의
 *       분석 축이다. 반복 발생 카메라·구역은 반복 오탐 분석 카드에서 다룬다.
 * 주요 export: FpLearningAnalysis
 * ============================================================================
 */
import { useMemo } from 'react';
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { Icon } from '@/shared/ui/Icon';
import { useReviewStore } from '../store';
import { CLASS, FP_CAUSE, type ReviewItem, type FpCause, type DetClass } from '../mock';

/** 오탐 학습 대상: 오탐·불일치 (원인·혼동 분석 모집단) */
const isFp = (i: ReviewItem) => i.kind === 'fp' || i.kind === 'mismatch';

function Bar({ label, count, max, tone, sub }: { label: string; count: number; max: number; tone: string; sub?: string }) {
  return (
    <div className="grid gap-1">
      <div className="flex items-center justify-between text-[0.76rem]">
        <span className="flex items-center gap-1.5"><span style={{ color: `var(--${tone})` }}>{label}</span>{sub ? <span className="text-[0.68rem] text-[var(--fg-subtle)]">{sub}</span> : null}</span>
        <span className="tnum font-semibold">{count}건</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-[var(--surface-2)]"><div className="h-full rounded-full" style={{ width: `${(count / max) * 100}%`, background: `var(--${tone})` }} /></div>
    </div>
  );
}

export function FpLearningAnalysis() {
  const items = useReviewStore((s) => s.data.items);
  const fps = useMemo(() => items.filter(isFp), [items]);

  // 오탐 원인 분포
  const causeDist = useMemo(() => {
    const m = new Map<FpCause, number>();
    fps.forEach((i) => { if (i.fpCause) m.set(i.fpCause, (m.get(i.fpCause) ?? 0) + 1); });
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [fps]);

  // 클래스 혼동: AI 판정 → 실제 판정 (다를 때)
  const confusion = useMemo(() => {
    const m = new Map<string, { ai: DetClass; real: DetClass; n: number }>();
    fps.forEach((i) => {
      const real = i.workerVerdict ?? i.classLabel;
      if (i.aiVerdict === real) return;
      const key = `${i.aiVerdict}>${real}`;
      const cur = m.get(key) ?? { ai: i.aiVerdict, real, n: 0 };
      cur.n += 1; m.set(key, cur);
    });
    return [...m.values()].sort((a, b) => b.n - a.n).slice(0, 5);
  }, [fps]);

  // 재학습 우선순위: 오탐이 많은 실제 클래스 순 (많을수록 우선 보강)
  const priority = useMemo(() => {
    const m = new Map<DetClass, number>();
    fps.forEach((i) => { const real = i.workerVerdict ?? i.classLabel; m.set(real, (m.get(real) ?? 0) + 1); });
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
  }, [fps]);

  const causeMax = Math.max(1, ...causeDist.map(([, n]) => n));

  return (
    <Card className="flex flex-col">
      <CardHeader
        title={<span className="flex items-center gap-2"><Icon name="scan-search" size={16} className="text-[var(--fg-muted)]" />오탐 원인·재학습 분석<span className="tnum text-[0.78rem] font-normal text-[var(--fg-subtle)]">{fps.length}건</span></span>}
      />
      <CardBody className="grid gap-4">
        {fps.length === 0 ? (
          <div className="py-8 text-center text-[0.84rem] text-[var(--fg-muted)]">분석할 오탐 항목이 없습니다.</div>
        ) : (
          <>
            {/* 오탐 원인 분포 */}
            <div className="grid gap-2">
              <span className="text-[0.8rem] font-semibold">오탐 원인 분포</span>
              {causeDist.length ? causeDist.map(([c, n]) => (
                <Bar key={c} label={FP_CAUSE[c].label} count={n} max={causeMax} tone={FP_CAUSE[c].tone} sub={`→ ${FP_CAUSE[c].fix}`} />
              )) : <span className="text-[0.74rem] text-[var(--fg-subtle)]">원인 태깅된 오탐이 없습니다. 워크스페이스에서 오탐 원인을 태깅하세요.</span>}
            </div>

            {/* 클래스 혼동 */}
            <div className="grid gap-2">
              <span className="text-[0.8rem] font-semibold">클래스 혼동 상위 <span className="text-[0.7rem] font-normal text-[var(--fg-subtle)]">(AI 오인 → 실제)</span></span>
              {confusion.length ? (
                <div className="grid gap-1.5">
                  {confusion.map((c) => (
                    <div key={`${c.ai}-${c.real}`} className="flex items-center gap-2 rounded-lg bg-[var(--surface-2)] px-2.5 py-1.5 text-[0.76rem]">
                      <span className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[0.7rem] font-semibold" style={{ background: `var(--${CLASS[c.ai].tone}-soft)`, color: `var(--${CLASS[c.ai].tone})` }}>{CLASS[c.ai].label}</span>
                      <Icon name="arrow-right" size={12} className="text-[var(--fg-subtle)]" />
                      <span className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[0.7rem] font-semibold" style={{ background: `var(--${CLASS[c.real].tone}-soft)`, color: `var(--${CLASS[c.real].tone})` }}>{CLASS[c.real].label}</span>
                      <span className="tnum ml-auto font-semibold text-[var(--fg-muted)]">{c.n}건</span>
                    </div>
                  ))}
                </div>
              ) : <span className="text-[0.74rem] text-[var(--fg-subtle)]">AI 판정과 실제 판정이 다른 사례가 없습니다.</span>}
            </div>

            {/* 재학습 우선순위 */}
            <div className="grid gap-2">
              <span className="text-[0.8rem] font-semibold">재학습 우선순위 <span className="text-[0.7rem] font-normal text-[var(--fg-subtle)]">(오탐 밀도 기준)</span></span>
              <div className="flex flex-wrap gap-1.5">
                {priority.map(([c, n], i) => (
                  <span key={c} className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] px-2.5 py-1 text-[0.76rem] font-medium">
                    <span className="tnum text-[var(--fg-subtle)]">{i + 1}</span>
                    <span style={{ color: `var(--${CLASS[c].tone})` }}>{CLASS[c].label}</span>
                    <span className="tnum text-[var(--fg-muted)]">{n}</span>
                  </span>
                ))}
              </div>
              <p className="flex items-center gap-1.5 text-[0.7rem] text-[var(--fg-subtle)]"><Icon name="info" size={11} className="shrink-0" />상위 클래스일수록 재학습 데이터 보강 효과가 큽니다. 재학습 기여 현황에서 배치를 구성하세요.</p>
            </div>
          </>
        )}
      </CardBody>
    </Card>
  );
}
