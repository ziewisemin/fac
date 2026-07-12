/**
 * ============================================================================
 * 파일: src/modules/ai-models/label-review/components/RetrainBatchModal.tsx
 * 목적: 재학습 배치 구성 모달 (오탐 학습 → 데이터셋 반영)
 * 설명: 특정 모델의 검토·수정된 오탐 후보를 하나의 재학습 배치로 묶는다. 포함 클래스
 *       선택, 후보 건수, 오탐 원인 구성, 클래스 균형·중복 점검, 배치 사유를 확인하고
 *       "학습 데이터 관리로 요청"하면 후보를 재학습 상태로 표시하고 학습 데이터 관리로
 *       이동한다. 오탐을 표적 재학습 데이터로 되돌리는 핵심 단계다.
 * 주요 export: RetrainBatchModal
 * ============================================================================
 */
import { useEffect, useMemo, useState } from 'react';
import { Modal } from '@/shared/ui/Modal';
import { Icon } from '@/shared/ui/Icon';
import { useNavStore } from '@/core/router/navStore';
import { useReviewStore } from '../store';
import { CLASS, FP_CAUSE, MODEL, type ReviewItem, type DetClass, type FpCause } from '../mock';
import { isRetrainReady } from './RetrainBoard';

function dist<T extends string>(items: ReviewItem[], pick: (i: ReviewItem) => T | undefined): [T, number][] {
  const m = new Map<T, number>();
  items.forEach((i) => { const k = pick(i); if (k) m.set(k, (m.get(k) ?? 0) + 1); });
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}

export function RetrainBatchModal() {
  const batch = useReviewStore((s) => s.batch);
  const close = useReviewStore((s) => s.closeBatch);
  const items = useReviewStore((s) => s.data.items);
  const markRetrain = useReviewStore((s) => s.markRetrain);
  const notify = useReviewStore((s) => s.notify);
  const navigate = useNavStore((s) => s.navigate);
  const [off, setOff] = useState<Record<string, boolean>>({}); // 제외 클래스

  const modelKey = batch?.modelKey;
  const candidates = useMemo(() => items.filter((i) => isRetrainReady(i) && i.modelKey === modelKey), [items, modelKey]);
  useEffect(() => { setOff({}); }, [modelKey]);
  if (!batch || !modelKey) return null;

  const model = MODEL[modelKey];
  const clsDist = dist<DetClass>(candidates, (i) => i.workerVerdict ?? i.classLabel);
  const causeDist = dist<FpCause>(candidates, (i) => i.fpCause);
  const included = candidates.filter((i) => !off[i.workerVerdict ?? i.classLabel]);
  const balanced = clsDist.filter(([c]) => !off[c]).length >= 2 ? '클래스 분포 양호' : '단일 클래스 편중 — 보강 권장';

  const submit = () => {
    markRetrain(included.map((i) => i.id));
    notify(`${model.name} 재학습 배치(${included.length}건) 구성 — 학습 데이터 관리로 요청. (Mock)`);
    close();
    navigate('datasets');
  };

  return (
    <Modal
      open onClose={close} widthClass="w-[560px]"
      title={<span className="flex items-center gap-2"><Icon name="layers" size={16} />재학습 배치 구성<span className="text-[0.8rem] font-normal text-[var(--fg-muted)]">{model.name}</span></span>}
      footer={
        <>
          <button onClick={close} className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-[0.84rem] font-medium hover:bg-[var(--surface-2)]">취소</button>
          <button onClick={submit} disabled={included.length === 0} className="inline-flex items-center gap-1 rounded-lg px-3.5 py-2 text-[0.84rem] font-semibold text-[var(--accent-fg)] disabled:opacity-40" style={{ background: 'var(--accent)' }}>학습 데이터 관리로 요청<Icon name="arrow-right" size={14} /></button>
        </>
      }
    >
      <div className="grid gap-3.5">
        <div className="grid grid-cols-2 gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-[0.82rem]">
          <div className="grid gap-0.5"><span className="text-[0.72rem] text-[var(--fg-subtle)]">대상 모델</span><span className="tnum font-medium">{model.version}</span></div>
          <div className="grid gap-0.5"><span className="text-[0.72rem] text-[var(--fg-subtle)]">연결 데이터셋</span><span className="tnum font-medium">{model.dataset}</span></div>
          <div className="grid gap-0.5"><span className="text-[0.72rem] text-[var(--fg-subtle)]">전체 후보</span><span className="tnum font-semibold">{candidates.length}건</span></div>
          <div className="grid gap-0.5"><span className="text-[0.72rem] text-[var(--fg-subtle)]">포함 건수</span><span className="tnum font-semibold text-[var(--accent)]">{included.length}건</span></div>
        </div>

        {/* 포함 클래스 (토글로 제외) */}
        <div className="grid gap-1.5">
          <span className="text-[0.78rem] font-medium text-[var(--fg-muted)]">포함 클래스 <span className="text-[0.7rem] text-[var(--fg-subtle)]">(클릭해 제외)</span></span>
          <div className="flex flex-wrap gap-1.5">
            {clsDist.map(([c, n]) => {
              const on = !off[c];
              return (
                <button key={c} onClick={() => setOff((p) => ({ ...p, [c]: !p[c] }))}
                  className={`tnum inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[0.74rem] font-semibold transition-colors ${on ? '' : 'opacity-40'}`}
                  style={{ borderColor: on ? `var(--${CLASS[c].tone})` : 'var(--border)', color: `var(--${CLASS[c].tone})`, background: on ? `var(--${CLASS[c].tone}-soft)` : 'transparent' }}>
                  {on ? <Icon name="check-circle" size={11} /> : null}{CLASS[c].label} {n}
                </button>
              );
            })}
          </div>
        </div>

        {/* 오탐 원인 구성 → 표적 재학습 근거 */}
        <div className="grid gap-1.5 rounded-lg bg-[var(--surface-2)] px-3 py-2.5">
          <span className="text-[0.74rem] font-semibold">오탐 원인 구성 (표적 재학습 근거)</span>
          <div className="grid gap-1">
            {causeDist.length ? causeDist.map(([c, n]) => (
              <div key={c} className="flex items-center justify-between text-[0.74rem]">
                <span style={{ color: `var(--${FP_CAUSE[c].tone})` }}>{FP_CAUSE[c].label} <span className="tnum text-[var(--fg-muted)]">{n}건</span></span>
                <span className="text-[0.7rem] text-[var(--fg-subtle)]">→ {FP_CAUSE[c].fix}</span>
              </div>
            )) : <span className="text-[0.72rem] text-[var(--fg-subtle)]">원인 미태깅 — 워크스페이스에서 오탐 원인을 태깅하면 표적 재학습이 쉬워집니다.</span>}
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-[var(--border)] px-3 py-2 text-[0.76rem]">
          <Icon name="info" size={13} className="shrink-0 text-[var(--fg-muted)]" />
          <span>{balanced} · 요청 시 후보가 <b>재학습 후보</b> 상태로 표시되고 학습 데이터 관리로 이관됩니다.</span>
        </div>
      </div>
    </Modal>
  );
}
