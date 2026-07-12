/**
 * ============================================================================
 * 파일: src/modules/ai-models/label-review/components/ModelImprovement.tsx
 * 목적: 오탐 학습 개선 추적 (재학습 전/후 오탐률)
 * 설명: 검토·재학습 반영이 실제로 오탐률을 낮췄는지 모델별로 추적한다. 재학습 전/후
 *       오탐률, 개선 폭, 반영된 검토 샘플 수, 누적 재학습 횟수, 마지막 재학습일을
 *       보여줘 "오탐 학습 루프"가 닫히는지 확인한다. 모델 버전 관리로 이동해 성능을
 *       더 확인할 수 있다. (재학습 전/후는 배포된 버전의 현장 운영 오탐률 기준)
 * 주요 export: ModelImprovement
 * ============================================================================
 */
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { Icon } from '@/shared/ui/Icon';
import { useNavStore } from '@/core/router/navStore';
import { useReviewStore } from '../store';
import { MODEL, type FpImprove } from '../mock';

function Row({ imp }: { imp: FpImprove }) {
  const model = MODEL[imp.modelKey];
  const delta = Math.round((imp.fpBefore - imp.fpAfter) * 10) / 10;
  const improved = delta > 0;
  return (
    <div className="flex flex-col gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[0.84rem] font-semibold">{model.name}</div>
          <div className="tnum mt-0.5 text-[0.7rem] text-[var(--fg-subtle)]">{model.version} · 재학습 {imp.cycles}회 · {imp.lastRetrain}</div>
        </div>
        <span className="inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[0.7rem] font-bold" style={{ background: improved ? 'var(--green-soft)' : 'var(--red-soft)', color: improved ? 'var(--green)' : 'var(--red)' }}>
          <Icon name={improved ? 'trending-down' : 'trending-up'} size={11} strokeWidth={2.5} />{improved ? '-' : '+'}{Math.abs(delta)}%p
        </span>
      </div>

      {/* 재학습 전 → 후 오탐률 */}
      <div className="flex items-center gap-2">
        <div className="flex-1 text-center">
          <div className="tnum text-[1.05rem] font-bold text-[var(--fg-muted)]">{imp.fpBefore}%</div>
          <div className="text-[0.64rem] text-[var(--fg-subtle)]">재학습 전</div>
        </div>
        <Icon name="arrow-right" size={14} className="text-[var(--fg-subtle)]" />
        <div className="flex-1 text-center">
          <div className="tnum text-[1.05rem] font-bold" style={{ color: 'var(--green)' }}>{imp.fpAfter}%</div>
          <div className="text-[0.64rem] text-[var(--fg-subtle)]">재학습 후</div>
        </div>
      </div>

      {/* 오탐률 막대 */}
      <div className="grid gap-1">
        <div className="h-1.5 overflow-hidden rounded-full bg-[var(--surface-2)]"><div className="h-full rounded-full bg-[var(--fg-subtle)]" style={{ width: `${Math.min(100, imp.fpBefore * 6)}%` }} /></div>
        <div className="h-1.5 overflow-hidden rounded-full bg-[var(--surface-2)]"><div className="h-full rounded-full bg-[var(--green)]" style={{ width: `${Math.min(100, imp.fpAfter * 6)}%` }} /></div>
      </div>

      <div className="flex items-center justify-between text-[0.72rem] text-[var(--fg-muted)]">
        <span>반영 샘플 <b className="tnum font-semibold text-[var(--fg)]">{imp.contributed.toLocaleString('en-US')}</b></span>
      </div>
    </div>
  );
}

export function ModelImprovement() {
  const fpImprovement = useReviewStore((s) => s.data.fpImprovement);
  const navigate = useNavStore((s) => s.navigate);

  return (
    <Card className="flex flex-col">
      <CardHeader
        title={<span className="flex items-center gap-2"><Icon name="trending-down" size={16} className="text-[var(--fg-muted)]" />오탐 학습 개선 추적<span className="text-[0.72rem] font-normal text-[var(--fg-subtle)]">재학습 전/후 오탐률</span></span>}
        actions={<button onClick={() => navigate('model-registry')} className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] px-2 py-1 text-[0.72rem] font-medium hover:bg-[var(--surface-2)]">모델 버전 관리 <Icon name="arrow-right" size={12} /></button>}
      />
      <CardBody className="grid gap-3 sm:grid-cols-3">
        {fpImprovement.length === 0 ? (
          <div className="py-8 text-center text-[0.84rem] text-[var(--fg-muted)] sm:col-span-3">개선 추적 데이터가 없습니다.</div>
        ) : fpImprovement.map((imp) => <Row key={imp.modelKey} imp={imp} />)}
      </CardBody>
    </Card>
  );
}
