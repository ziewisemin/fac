/**
 * ============================================================================
 * 파일: src/modules/ai-models/datasets/components/AugmentModal.tsx
 * 목적: 데이터 증강 설정 모달
 * 설명: 학습 전 데이터 증강(좌우·상하 반전, 회전, 밝기·대비, 노이즈, 크롭, Mixup 등)을
 *       설정한다. 증강 기법을 선택하고 증강 배수를 지정하면 예상 증강 후 샘플 수를
 *       계산해 보여준다. 저장 시 설정을 적용한다(Mock: 토스트로 안내). 실제 연결 시
 *       학습 파이프라인 전처리 설정으로 전달된다.
 * 주요 export: AugmentModal
 * ============================================================================
 */
import { useEffect, useState } from 'react';
import { Modal } from '@/shared/ui/Modal';
import { Icon } from '@/shared/ui/Icon';
import { useDatasetStore } from '../store';

const TECHNIQUES = [
  { key: 'flipH', label: '좌우 반전' },
  { key: 'flipV', label: '상하 반전' },
  { key: 'rotate', label: '회전 (±15°)' },
  { key: 'bright', label: '밝기·대비' },
  { key: 'noise', label: '노이즈 추가' },
  { key: 'crop', label: '랜덤 크롭' },
  { key: 'blur', label: '블러' },
  { key: 'mixup', label: 'Mixup / CutMix' },
];

export function AugmentModal() {
  const id = useDatasetStore((s) => s.augmentId);
  const close = useDatasetStore((s) => s.closeAugment);
  const datasets = useDatasetStore((s) => s.data.datasets);
  const notify = useDatasetStore((s) => s.notify);
  const [on, setOn] = useState<Record<string, boolean>>({});
  const [mult, setMult] = useState('2');

  const d = datasets.find((x) => x.id === id);
  useEffect(() => { setOn({ flipH: true, rotate: true, bright: true }); setMult('2'); }, [id]);
  if (!d) return null;

  const selected = TECHNIQUES.filter((t) => on[t.key]);
  const estimated = Math.round(d.samples * Number(mult || 1));

  const submit = () => {
    notify(`증강 설정 저장 — ${selected.length}개 기법 · 예상 ${estimated.toLocaleString('en-US')} 샘플. (Mock)`);
    close();
  };

  return (
    <Modal
      open onClose={close} title={<span className="flex items-center gap-2"><Icon name="shuffle" size={16} />데이터 증강 설정<span className="text-[0.8rem] font-normal text-[var(--fg-muted)]">{d.name}</span></span>} widthClass="w-[580px]"
      footer={
        <>
          <button onClick={close} className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-[0.84rem] font-medium hover:bg-[var(--surface-2)]">취소</button>
          <button onClick={submit} disabled={selected.length === 0} className="rounded-lg px-3.5 py-2 text-[0.84rem] font-semibold text-[var(--accent-fg)] disabled:opacity-40" style={{ background: 'var(--accent)' }}>설정 저장</button>
        </>
      }
    >
      <div className="grid gap-3.5">
        <div className="grid gap-1.5">
          <span className="text-[0.78rem] font-medium text-[var(--fg-muted)]">증강 기법</span>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {TECHNIQUES.map((t) => (
              <button key={t.key} onClick={() => setOn((p) => ({ ...p, [t.key]: !p[t.key] }))}
                className={`flex items-center justify-center gap-1 rounded-lg border px-2 py-2 text-[0.74rem] font-medium transition-colors ${on[t.key] ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]' : 'border-[var(--border)] hover:bg-[var(--surface-2)]'}`}>
                {on[t.key] ? <Icon name="check-circle" size={12} /> : null}{t.label}
              </button>
            ))}
          </div>
        </div>
        <label className="grid gap-1.5">
          <span className="text-[0.78rem] font-medium text-[var(--fg-muted)]">증강 배수</span>
          <select value={mult} onChange={(e) => setMult(e.target.value)} className="h-10 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[0.86rem] focus:outline-none">
            <option value="2">2배</option>
            <option value="3">3배</option>
            <option value="5">5배</option>
          </select>
        </label>
        <div className="flex items-center justify-between rounded-lg bg-[var(--surface-2)] px-3.5 py-2.5 text-[0.82rem]">
          <span className="text-[var(--fg-muted)]">원본 <b className="tnum font-semibold text-[var(--fg)]">{d.samples.toLocaleString('en-US')}</b> → 예상 증강 후</span>
          <span className="tnum text-[1rem] font-bold text-[var(--accent)]">{estimated.toLocaleString('en-US')} 샘플</span>
        </div>
        <p className="flex items-center gap-1.5 text-[0.72rem] text-[var(--fg-subtle)]"><Icon name="info" size={12} className="shrink-0" />증강은 학습 데이터에만 적용되며, 검증·테스트 셋에는 적용하지 않아 평가 신뢰도를 유지합니다.</p>
      </div>
    </Modal>
  );
}
