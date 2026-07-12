/**
 * ============================================================================
 * 파일: src/modules/ai-models/datasets/components/FreezeModal.tsx
 * 목적: 검증셋 동결 모달
 * 설명: 대상 데이터셋의 검증셋 버전·동결일(DateField)·동결 담당자·포함 샘플 수·변경
 *       가능 여부·동결 해제 승인 조건을 입력받아 낙관적으로 데이터셋을 동결 상태로
 *       전환하고 확인 메시지를 띄운다. 동결된 검증셋은 학습 비교의 기준선이 된다.
 * 주요 export: FreezeModal
 * ============================================================================
 */
import { useEffect, useState } from 'react';
import { Modal } from '@/shared/ui/Modal';
import { DateField } from '@/shared/ui/DateField';
import { Icon } from '@/shared/ui/Icon';
import { useDatasetStore } from '../store';

const OWNERS = ['김비전', '박안전', '이순환', '정품질', '한설비', '최환경'];

export function FreezeModal() {
  const id = useDatasetStore((s) => s.freezeId);
  const datasets = useDatasetStore((s) => s.data.datasets);
  const close = useDatasetStore((s) => s.closeFreeze);
  const freezeDataset = useDatasetStore((s) => s.freezeDataset);
  const notify = useDatasetStore((s) => s.notify);
  const [f, setF] = useState<Record<string, string>>({});

  const d = datasets.find((x) => x.id === id);
  useEffect(() => {
    if (d) setF({ version: d.freeze.version, date: '2026-07-12', by: d.owner, samples: String(d.freeze.samples), changeable: '불가', approval: '필요' });
  }, [d]);

  if (!d) return null;
  const set = (k: string, v: string) => setF((p) => ({ ...p, [k]: v }));

  const submit = () => {
    freezeDataset(d.id, f.by || d.owner);
    notify('검증셋이 동결되었습니다. (Mock)');
    close();
  };

  const input = 'h-10 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[0.86rem] focus:border-[var(--accent)] focus:outline-none';
  const Lbl = ({ text, children, wide }: { text: string; children: React.ReactNode; wide?: boolean }) => (
    <label className={wide ? 'grid gap-1.5 sm:col-span-2' : 'grid gap-1.5'}>
      <span className="text-[0.78rem] font-medium text-[var(--fg-muted)]">{text}</span>
      {children}
    </label>
  );

  return (
    <Modal
      open onClose={close} widthClass="w-[560px]"
      title={<span className="flex items-center gap-2"><Icon name="lock" size={16} />검증셋 동결 · {d.name}</span>}
      footer={
        <>
          <button onClick={close} className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-[0.84rem] font-medium hover:bg-[var(--surface-2)]">취소</button>
          <button onClick={submit} className="rounded-lg px-3.5 py-2 text-[0.84rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>동결</button>
        </>
      }
    >
      <div className="mb-3 flex items-start gap-2 rounded-lg border border-[var(--violet)]/40 bg-[var(--violet-soft)] px-3 py-2 text-[0.78rem]">
        <Icon name="info" size={14} className="mt-0.5 shrink-0 text-[var(--violet)]" />
        검증셋을 동결하면 이후 학습·모델 비교의 기준선이 고정됩니다. 데이터 누수 방지를 위해 동결 후에는 검증 샘플을 변경하지 않도록 권장합니다.
      </div>
      <div className="grid gap-3.5 sm:grid-cols-2">
        <Lbl text="검증셋 버전"><input value={f.version ?? ''} onChange={(e) => set('version', e.target.value)} className={input} /></Lbl>
        <Lbl text="동결일"><DateField value={f.date ?? ''} onChange={(v) => set('date', v)} /></Lbl>
        <Lbl text="동결 담당자">
          <select value={f.by ?? ''} onChange={(e) => set('by', e.target.value)} className={input}>
            {OWNERS.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        </Lbl>
        <Lbl text="포함 샘플 수"><input value={f.samples ?? ''} onChange={(e) => set('samples', e.target.value)} className={input} inputMode="numeric" /></Lbl>
        <Lbl text="변경 가능 여부">
          <select value={f.changeable ?? ''} onChange={(e) => set('changeable', e.target.value)} className={input}>
            <option value="불가">불가 (권장)</option>
            <option value="승인 시 가능">승인 시 가능</option>
          </select>
        </Lbl>
        <Lbl text="동결 해제 승인">
          <select value={f.approval ?? ''} onChange={(e) => set('approval', e.target.value)} className={input}>
            <option value="필요">필요 (책임자 승인)</option>
            <option value="불필요">불필요</option>
          </select>
        </Lbl>
      </div>
    </Modal>
  );
}
