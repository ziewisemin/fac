/**
 * ============================================================================
 * 파일: src/modules/ai-models/datasets/components/ExportModal.tsx
 * 목적: 데이터셋 내보내기 모달
 * 설명: 데이터셋을 학습 프레임워크가 사용할 수 있는 형식(COCO·YOLO·Pascal VOC·CSV
 *       manifest)으로 내보낼 준비를 한다. 포함 분할(학습/검증/테스트)·라벨 포함 여부·
 *       압축 여부를 선택한다. Mock 단계에서는 실제 파일을 생성·다운로드하지 않고 내보
 *       내기 준비만 안내한다. (실제 연결 시 백엔드가 객체 저장소에서 내보내기 패키지를
 *       생성한다.)
 * 주요 export: ExportModal
 * ============================================================================
 */
import { useEffect, useState } from 'react';
import { Modal } from '@/shared/ui/Modal';
import { Icon } from '@/shared/ui/Icon';
import { useDatasetStore } from '../store';

const FORMATS = [
  { key: 'coco', label: 'COCO', desc: '객체 탐지 · JSON 주석' },
  { key: 'yolo', label: 'YOLO', desc: '객체 탐지 · txt 라벨' },
  { key: 'voc', label: 'Pascal VOC', desc: '객체 탐지 · XML 주석' },
  { key: 'csv', label: 'CSV manifest', desc: '분류·시계열 · 파일 목록' },
];

export function ExportModal() {
  const id = useDatasetStore((s) => s.exportId);
  const close = useDatasetStore((s) => s.closeExport);
  const datasets = useDatasetStore((s) => s.data.datasets);
  const notify = useDatasetStore((s) => s.notify);
  const [fmt, setFmt] = useState('coco');
  const [splits, setSplits] = useState<Record<string, boolean>>({ train: true, val: true, test: true });
  const [labels, setLabels] = useState(true);
  const [zip, setZip] = useState(true);

  const d = datasets.find((x) => x.id === id);
  useEffect(() => { setFmt(d?.dataType === 'timeseries' ? 'csv' : 'coco'); setSplits({ train: true, val: true, test: true }); setLabels(true); setZip(true); }, [id, d?.dataType]);
  if (!d) return null;

  const chosenSplits = Object.entries(splits).filter(([, v]) => v).map(([k]) => k);
  const submit = () => {
    notify(`${d.name} ${FORMATS.find((f) => f.key === fmt)?.label} 내보내기를 준비합니다 — 완료 시 다운로드 링크가 제공됩니다. (Mock)`);
    close();
  };

  return (
    <Modal
      open onClose={close} title={<span className="flex items-center gap-2"><Icon name="download" size={16} />데이터셋 내보내기<span className="text-[0.8rem] font-normal text-[var(--fg-muted)]">{d.name} {d.version}</span></span>} widthClass="w-[560px]"
      footer={
        <>
          <button onClick={close} className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-[0.84rem] font-medium hover:bg-[var(--surface-2)]">취소</button>
          <button onClick={submit} disabled={chosenSplits.length === 0} className="rounded-lg px-3.5 py-2 text-[0.84rem] font-semibold text-[var(--accent-fg)] disabled:opacity-40" style={{ background: 'var(--accent)' }}>내보내기 준비</button>
        </>
      }
    >
      <div className="grid gap-3.5">
        <div className="grid gap-1.5">
          <span className="text-[0.78rem] font-medium text-[var(--fg-muted)]">내보내기 형식</span>
          <div className="grid grid-cols-2 gap-2">
            {FORMATS.map((f) => (
              <button key={f.key} onClick={() => setFmt(f.key)} className={`grid gap-0.5 rounded-lg border px-3 py-2 text-left transition-colors ${fmt === f.key ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : 'border-[var(--border)] hover:bg-[var(--surface-2)]'}`}>
                <span className="text-[0.82rem] font-semibold" style={{ color: fmt === f.key ? 'var(--accent)' : undefined }}>{f.label}</span>
                <span className="text-[0.7rem] text-[var(--fg-muted)]">{f.desc}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="grid gap-1.5">
          <span className="text-[0.78rem] font-medium text-[var(--fg-muted)]">포함 분할</span>
          <div className="flex gap-2">
            {[['train', '학습'], ['val', '검증'], ['test', '테스트']].map(([k, lbl]) => (
              <button key={k} onClick={() => setSplits((p) => ({ ...p, [k]: !p[k] }))} className={`flex-1 rounded-lg border px-2 py-1.5 text-[0.78rem] font-medium transition-colors ${splits[k] ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]' : 'border-[var(--border)] hover:bg-[var(--surface-2)]'}`}>{lbl}</button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-4">
          <label className="flex items-center gap-2 text-[0.82rem]"><input type="checkbox" checked={labels} onChange={(e) => setLabels(e.target.checked)} className="h-4 w-4 accent-[var(--accent)]" />라벨·주석 포함</label>
          <label className="flex items-center gap-2 text-[0.82rem]"><input type="checkbox" checked={zip} onChange={(e) => setZip(e.target.checked)} className="h-4 w-4 accent-[var(--accent)]" />압축(zip)으로 패키징</label>
        </div>
        <p className="flex items-center gap-1.5 text-[0.72rem] text-[var(--fg-subtle)]"><Icon name="info" size={12} className="shrink-0" />동결 검증셋은 내보내기 시에도 구성이 고정되어 재현 가능한 평가를 보장합니다. Mock 단계에서는 실제 파일을 생성하지 않습니다.</p>
      </div>
    </Modal>
  );
}
