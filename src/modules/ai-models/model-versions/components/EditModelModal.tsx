/**
 * ============================================================================
 * 파일: src/modules/ai-models/model-versions/components/EditModelModal.tsx
 * 목적: 모델 메타데이터 편집 모달
 * 설명: 모델의 표시명·담당자·설명·적용 대상 요약 등 메타데이터를 편집한다. 성능·검증·
 *       배포 상태 같은 운영 값은 여기서 바꾸지 않고(각 흐름에서 처리), 관리용 메타만
 *       수정한다. 저장 시 모델을 낙관적으로 갱신한다.
 * 주요 export: EditModelModal
 * ============================================================================
 */
import { useEffect, useState } from 'react';
import { Modal } from '@/shared/ui/Modal';
import { Icon } from '@/shared/ui/Icon';
import { useModelStore } from '../store';

const OWNERS = ['김비전', '박안전', '이순환', '정품질', '한설비', '최환경'];

export function EditModelModal() {
  const id = useModelStore((s) => s.editModelId);
  const close = useModelStore((s) => s.closeEdit);
  const models = useModelStore((s) => s.data.models);
  const patchModel = useModelStore((s) => s.patchModel);
  const notify = useModelStore((s) => s.notify);
  const [f, setF] = useState<Record<string, string>>({});

  const m = models.find((x) => x.id === id);
  useEffect(() => {
    if (m) setF({ label: m.label, owner: m.owner, description: m.description, targetSummary: m.targetSummary });
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!m) return null;

  const set = (k: string, v: string) => setF((p) => ({ ...p, [k]: v }));
  const submit = () => {
    patchModel(m.id, { label: f.label || m.label, owner: f.owner || m.owner, description: f.description ?? m.description, targetSummary: f.targetSummary ?? m.targetSummary });
    notify('모델 정보가 수정되었습니다. (Mock)');
    close();
  };

  const input = 'h-10 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[0.86rem] focus:border-[var(--accent)] focus:outline-none';
  const Lbl = ({ text, children, wide }: { text: string; children: React.ReactNode; wide?: boolean }) => (
    <label className={wide ? 'grid gap-1.5 sm:col-span-2' : 'grid gap-1.5'}>
      <span className="text-[0.78rem] font-medium text-[var(--fg-muted)]">{text}</span>{children}
    </label>
  );

  return (
    <Modal
      open onClose={close} title={<span className="flex items-center gap-2"><Icon name="pencil" size={16} />모델 정보 편집<span className="tnum text-[0.8rem] font-normal text-[var(--fg-muted)]">{m.fullId}</span></span>} widthClass="w-[560px]"
      footer={
        <>
          <button onClick={close} className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-[0.84rem] font-medium hover:bg-[var(--surface-2)]">취소</button>
          <button onClick={submit} className="rounded-lg px-3.5 py-2 text-[0.84rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>저장</button>
        </>
      }
    >
      <div className="grid gap-3.5 sm:grid-cols-2">
        <Lbl text="표시명"><input value={f.label ?? ''} onChange={(e) => set('label', e.target.value)} className={input} /></Lbl>
        <Lbl text="담당자">
          <select value={f.owner ?? ''} onChange={(e) => set('owner', e.target.value)} className={input}>
            {OWNERS.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        </Lbl>
        <Lbl text="적용 대상 요약" wide><input value={f.targetSummary ?? ''} onChange={(e) => set('targetSummary', e.target.value)} className={input} placeholder="예: 2공장 포장 1·2라인 · CAM-L1~L4" /></Lbl>
        <Lbl text="설명" wide>
          <textarea value={f.description ?? ''} onChange={(e) => set('description', e.target.value)} rows={3} className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[0.86rem] focus:border-[var(--accent)] focus:outline-none" />
        </Lbl>
        <p className="flex items-center gap-1.5 sm:col-span-2 text-[0.72rem] text-[var(--fg-subtle)]"><Icon name="info" size={12} className="shrink-0" />성능·검증·배포 상태는 여기서 변경하지 않습니다. 관리용 메타데이터만 수정됩니다.</p>
      </div>
    </Modal>
  );
}
