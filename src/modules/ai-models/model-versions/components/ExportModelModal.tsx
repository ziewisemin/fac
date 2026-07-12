/**
 * ============================================================================
 * 파일: src/modules/ai-models/model-versions/components/ExportModelModal.tsx
 * 목적: 모델 아티팩트 내보내기 모달
 * 설명: 모델을 추론 서버·엣지에 배포할 수 있는 형식(ONNX·TensorRT·TorchScript·저장소
 *       링크)으로 내보낼 준비를 한다. 포함 항목(가중치·설정·전처리 파이프라인·모델 카드)
 *       과 대상(다운로드·엣지 디바이스·추론 서버)을 선택한다. Mock 단계에서는 실제 파일을
 *       생성·다운로드하지 않고 준비만 안내한다(백엔드가 모델 저장소에서 패키지 생성).
 * 주요 export: ExportModelModal
 * ============================================================================
 */
import { useEffect, useState } from 'react';
import { Modal } from '@/shared/ui/Modal';
import { Icon } from '@/shared/ui/Icon';
import { useModelStore } from '../store';

const FORMATS = [
  { key: 'onnx', label: 'ONNX', desc: '범용 추론 · 크로스 플랫폼' },
  { key: 'tensorrt', label: 'TensorRT', desc: 'NVIDIA GPU 가속' },
  { key: 'torchscript', label: 'TorchScript', desc: 'PyTorch 서빙' },
  { key: 'link', label: '저장소 링크', desc: '모델 저장소 참조 URI' },
];
const TARGETS = ['다운로드', '엣지 디바이스', '추론 서버'];

export function ExportModelModal() {
  const id = useModelStore((s) => s.exportModelId);
  const close = useModelStore((s) => s.closeExport);
  const models = useModelStore((s) => s.data.models);
  const notify = useModelStore((s) => s.notify);
  const [fmt, setFmt] = useState('onnx');
  const [target, setTarget] = useState('다운로드');
  const [inc, setInc] = useState<Record<string, boolean>>({});

  const m = models.find((x) => x.id === id);
  useEffect(() => { setFmt('onnx'); setTarget('다운로드'); setInc({ weights: true, config: true, preprocess: true, card: true }); }, [id]);
  if (!m) return null;

  const submit = () => {
    notify(`${m.label} v${m.version} ${FORMATS.find((x) => x.key === fmt)?.label} 내보내기를 준비합니다 — ${target}. (Mock)`);
    close();
  };

  const Chk = ({ k, label }: { k: string; label: string }) => (
    <label className="flex items-center gap-2 text-[0.82rem]"><input type="checkbox" checked={!!inc[k]} onChange={(e) => setInc((p) => ({ ...p, [k]: e.target.checked }))} className="h-4 w-4 accent-[var(--accent)]" />{label}</label>
  );

  return (
    <Modal
      open onClose={close} title={<span className="flex items-center gap-2"><Icon name="download" size={16} />모델 내보내기<span className="tnum text-[0.8rem] font-normal text-[var(--fg-muted)]">{m.fullId}</span></span>} widthClass="w-[560px]"
      footer={
        <>
          <button onClick={close} className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-[0.84rem] font-medium hover:bg-[var(--surface-2)]">취소</button>
          <button onClick={submit} className="rounded-lg px-3.5 py-2 text-[0.84rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>내보내기 준비</button>
        </>
      }
    >
      <div className="grid gap-3.5">
        <div className="grid gap-1.5">
          <span className="text-[0.78rem] font-medium text-[var(--fg-muted)]">내보내기 형식</span>
          <div className="grid grid-cols-2 gap-2">
            {FORMATS.map((x) => (
              <button key={x.key} onClick={() => setFmt(x.key)} className={`grid gap-0.5 rounded-lg border px-3 py-2 text-left transition-colors ${fmt === x.key ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : 'border-[var(--border)] hover:bg-[var(--surface-2)]'}`}>
                <span className="text-[0.82rem] font-semibold" style={{ color: fmt === x.key ? 'var(--accent)' : undefined }}>{x.label}</span>
                <span className="text-[0.7rem] text-[var(--fg-muted)]">{x.desc}</span>
              </button>
            ))}
          </div>
        </div>
        <label className="grid gap-1.5">
          <span className="text-[0.78rem] font-medium text-[var(--fg-muted)]">대상</span>
          <select value={target} onChange={(e) => setTarget(e.target.value)} className="h-10 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[0.86rem] focus:outline-none">
            {TARGETS.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
        <div className="grid gap-1.5">
          <span className="text-[0.78rem] font-medium text-[var(--fg-muted)]">포함 항목</span>
          <div className="flex flex-wrap gap-x-5 gap-y-2 rounded-lg border border-[var(--border)] px-3 py-2.5">
            <Chk k="weights" label="모델 가중치" />
            <Chk k="config" label="모델 설정" />
            <Chk k="preprocess" label="전처리 파이프라인" />
            <Chk k="card" label="모델 카드(문서)" />
          </div>
        </div>
        <p className="flex items-center gap-1.5 text-[0.72rem] text-[var(--fg-subtle)]"><Icon name="info" size={12} className="shrink-0" />내보내기는 백엔드 모델 저장소에서 패키지를 생성합니다. Mock 단계에서는 실제 파일을 생성하지 않습니다.</p>
      </div>
    </Modal>
  );
}
