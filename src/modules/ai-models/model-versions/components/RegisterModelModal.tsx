/**
 * ============================================================================
 * 파일: src/modules/ai-models/model-versions/components/RegisterModelModal.tsx
 * 목적: 모델 등록 모달 (신규 모델 / 기존 모델 새 버전)
 * 설명: 학습 완료된 모델을 레지스트리에 등록한다. 신규 모델 또는 기존 모델의 새 버전을
 *       선택하고, 모델명·표시명·버전·유형·도메인·프레임워크·학습 데이터셋·담당자·설명을
 *       입력받아 낙관적으로 추가한다. 등록된 모델은 "학습 완료·미검증·미배포" 상태로
 *       들어가며, 이후 검증·승인·배포 흐름을 탄다. Mock 단계이므로 실제 아티팩트
 *       업로드는 하지 않는다(모델 저장소 등록은 백엔드가 처리).
 * 주요 export: RegisterModelModal
 * ============================================================================
 */
import { useEffect, useMemo, useState } from 'react';
import { Modal } from '@/shared/ui/Modal';
import { Icon } from '@/shared/ui/Icon';
import { useModelStore } from '../store';
import { MODEL_TYPE, DOMAIN, buildNewModel, type ModelType, type Domain } from '../mock';

const OWNERS = ['김비전', '박안전', '이순환', '정품질', '한설비', '최환경'];
const FRAMEWORKS = ['PyTorch', 'TensorFlow', 'ONNX', 'Ultralytics YOLO', 'scikit-learn'];

export function RegisterModelModal() {
  const open = useModelStore((s) => s.registerOpen);
  const close = useModelStore((s) => s.closeRegister);
  const models = useModelStore((s) => s.data.models);
  const addModel = useModelStore((s) => s.addModel);
  const notify = useModelStore((s) => s.notify);
  const [mode, setMode] = useState<'new' | 'version'>('new');
  const [f, setF] = useState<Record<string, string>>({});

  useEffect(() => { if (open) { setMode('new'); setF({ type: 'detection', domain: 'quality', version: '1', framework: 'PyTorch' }); } }, [open]);

  // 기존 모델명(중복 제거) — 새 버전 등록 시 선택
  const baseModels = useMemo(() => {
    const seen = new Map<string, { id: string; label: string; type: string; domain: string; maxV: number }>();
    models.forEach((m) => {
      const key = m.fullId.split(':')[0];
      const cur = seen.get(key);
      if (!cur || m.version > cur.maxV) seen.set(key, { id: key, label: m.label, type: m.type, domain: m.domain, maxV: m.version });
    });
    return [...seen.values()];
  }, [models]);

  if (!open) return null;
  const set = (k: string, v: string) => setF((p) => ({ ...p, [k]: v }));

  const pickBase = (key: string) => {
    const b = baseModels.find((x) => x.id === key);
    if (b) setF((p) => ({ ...p, baseId: key, name: key, label: b.label, type: b.type, domain: b.domain, version: String(b.maxV + 1) }));
  };

  const canSubmit = (f.name?.trim() || '') !== '' && (f.label?.trim() || '') !== '' && Number(f.version) > 0;

  const submit = () => {
    const m = buildNewModel({
      mode,
      id: f.name!.trim(),
      label: f.label!.trim(),
      version: Number(f.version) || 1,
      type: (f.type as ModelType) || 'detection',
      domain: (f.domain as Domain) || 'quality',
      owner: f.owner || OWNERS[0],
      framework: f.framework,
      datasetName: f.datasetName,
      datasetVersion: f.datasetVersion,
      description: f.description,
    });
    addModel(m);
    notify(`${m.label} v${m.version} 모델이 등록되었습니다 — 검증 대기. (Mock)`);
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
      open onClose={close} title={<span className="flex items-center gap-2"><Icon name="plus" size={16} />모델 등록</span>} widthClass="w-[640px]"
      footer={
        <>
          <button onClick={close} className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-[0.84rem] font-medium hover:bg-[var(--surface-2)]">취소</button>
          <button onClick={submit} disabled={!canSubmit} className="rounded-lg px-3.5 py-2 text-[0.84rem] font-semibold text-[var(--accent-fg)] disabled:opacity-40" style={{ background: 'var(--accent)' }}>등록</button>
        </>
      }
    >
      <div className="grid gap-3.5">
        {/* 등록 방식 */}
        <div className="grid gap-1.5">
          <span className="text-[0.78rem] font-medium text-[var(--fg-muted)]">등록 방식</span>
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => setMode('new')} className={`rounded-lg border px-3 py-2 text-[0.8rem] font-medium transition-colors ${mode === 'new' ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]' : 'border-[var(--border)] hover:bg-[var(--surface-2)]'}`}>신규 모델</button>
            <button onClick={() => setMode('version')} className={`rounded-lg border px-3 py-2 text-[0.8rem] font-medium transition-colors ${mode === 'version' ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]' : 'border-[var(--border)] hover:bg-[var(--surface-2)]'}`}>기존 모델 새 버전</button>
          </div>
        </div>

        {mode === 'version' ? (
          <Lbl text="기존 모델 선택" wide>
            <select value={f.baseId ?? ''} onChange={(e) => pickBase(e.target.value)} className={input}>
              <option value="">모델 선택</option>
              {baseModels.map((b) => <option key={b.id} value={b.id}>{b.label} ({b.id}) · 최신 v{b.maxV}</option>)}
            </select>
          </Lbl>
        ) : null}

        <div className="grid gap-3.5 sm:grid-cols-2">
          <Lbl text="모델명 (기술)"><input value={f.name ?? ''} onChange={(e) => set('name', e.target.value)} disabled={mode === 'version'} className={`${input} disabled:opacity-60`} placeholder="예: weld-defect-det" /></Lbl>
          <Lbl text="버전"><input value={f.version ?? ''} onChange={(e) => set('version', e.target.value)} inputMode="numeric" className={input} placeholder="예: 1" /></Lbl>
          <Lbl text="표시명"><input value={f.label ?? ''} onChange={(e) => set('label', e.target.value)} className={input} placeholder="예: 용접 결함 탐지" /></Lbl>
          <Lbl text="모델 유형">
            <select value={f.type ?? ''} onChange={(e) => set('type', e.target.value)} disabled={mode === 'version'} className={`${input} disabled:opacity-60`}>
              {Object.entries(MODEL_TYPE).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          </Lbl>
          <Lbl text="적용 도메인">
            <select value={f.domain ?? ''} onChange={(e) => set('domain', e.target.value)} className={input}>
              {Object.entries(DOMAIN).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          </Lbl>
          <Lbl text="프레임워크">
            <select value={f.framework ?? ''} onChange={(e) => set('framework', e.target.value)} className={input}>
              {FRAMEWORKS.map((x) => <option key={x} value={x}>{x}</option>)}
            </select>
          </Lbl>
          <Lbl text="학습 데이터셋"><input value={f.datasetName ?? ''} onChange={(e) => set('datasetName', e.target.value)} className={input} placeholder="예: 용접 결함 이미지셋" /></Lbl>
          <Lbl text="데이터셋 버전"><input value={f.datasetVersion ?? ''} onChange={(e) => set('datasetVersion', e.target.value)} className={input} placeholder="예: v3" /></Lbl>
          <Lbl text="담당자">
            <select value={f.owner ?? ''} onChange={(e) => set('owner', e.target.value)} className={input}>
              <option value="">선택</option>
              {OWNERS.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          </Lbl>
          <Lbl text="설명" wide>
            <textarea value={f.description ?? ''} onChange={(e) => set('description', e.target.value)} rows={2} className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[0.86rem] focus:border-[var(--accent)] focus:outline-none" />
          </Lbl>
        </div>
        <p className="flex items-center gap-1.5 text-[0.72rem] text-[var(--fg-subtle)]"><Icon name="info" size={12} className="shrink-0" />등록 시 학습 완료·미검증·미배포 상태로 추가되며, 검증 → 승인 → 배포 순으로 진행합니다.</p>
      </div>
    </Modal>
  );
}
