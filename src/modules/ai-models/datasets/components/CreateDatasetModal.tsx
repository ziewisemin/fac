/**
 * ============================================================================
 * 파일: src/modules/ai-models/datasets/components/CreateDatasetModal.tsx
 * 목적: 데이터셋 생성 모달
 * 설명: 이름·버전·적용 도메인·데이터 유형·소스 데이터·클래스(쉼표 구분)·데이터 기간·
 *       학습/검증/테스트 비율·담당자·설명을 입력받아 낙관적으로 데이터셋을 추가하고
 *       확인 메시지를 띄운다. Mock 단계이므로 실제 수집·업로드는 하지 않는다.
 * 주요 export: CreateDatasetModal
 * ============================================================================
 */
import { useEffect, useState } from 'react';
import { Modal } from '@/shared/ui/Modal';
import { useDatasetStore } from '../store';
import {
  DATA_TYPE, type DataType, type Dataset, type ClassStat, type VisionComposition,
} from '../mock';

const OWNERS = ['김비전', '박안전', '이순환', '정품질', '한설비', '최환경'];
const DOMAINS = ['공정 이상 탐지', '작업자 안전', '품질 검사', '자원 순환', '설비 예지보전', '환경 안전'];

export function CreateDatasetModal() {
  const open = useDatasetStore((s) => s.createOpen);
  const close = useDatasetStore((s) => s.closeCreate);
  const addDataset = useDatasetStore((s) => s.addDataset);
  const notify = useDatasetStore((s) => s.notify);
  const [f, setF] = useState<Record<string, string>>({});

  useEffect(() => { if (open) setF({ version: 'v0.1', type: 'image', train: '70', val: '15', test: '15' }); }, [open]);

  if (!open) return null;
  const set = (k: string, v: string) => setF((p) => ({ ...p, [k]: v }));

  const submit = () => {
    const names = (f.classes ?? '').split(',').map((s) => s.trim()).filter(Boolean);
    const classes: ClassStat[] = names.length
      ? names.map((n, i) => ({ name: n, total: 0, train: 0, val: 0, test: 0, recentAdded: 0, lack: i > 0, lackReason: 'lowData', imbalance: false }))
      : [];
    const comp: VisionComposition = {
      kind: 'vision', images: 0, clips: 0, bboxes: 0,
      resolutionDist: [{ label: '1080p', pct: 100 }], dayNight: { day: 100, night: 0 },
      perCamera: [{ label: '미지정', count: 0 }], perPlant: [{ label: '미지정', count: 0 }], normalAbnormal: { normal: 100, abnormal: 0 },
    };
    const ds: Dataset = {
      id: `DS-${9000 + Math.floor(Math.random() * 900)}`,
      name: f.name || '새 데이터셋',
      version: f.version || 'v0.1',
      domain: f.domain || DOMAINS[0],
      dataType: (f.type as DataType) || 'image',
      samples: 0,
      classCount: classes.length,
      period: f.period || '진행 중',
      qualityScore: 0,
      qualityStatus: 'review',
      frozen: false,
      usedModels: 0,
      status: 'creating',
      owner: f.owner || OWNERS[0],
      createdAt: '2026-07-12',
      updatedAt: '2026-07-12',
      description: f.description || `${f.source ?? '신규 소스'} 기반 데이터셋 (생성 중).`,
      composition: comp,
      classes,
      quality: { labelMissingRate: 0, duplicate: 0, corrupt: 0, lowRes: 0, videoLenAnomaly: 0, tsMissingRate: 0, qualityCodeBad: 0, timeSyncIssue: 0, imbalance: 0, drift: 0, status: 'review' },
      split: { train: Number(f.train) || 70, val: Number(f.val) || 15, test: Number(f.test) || 15, splitBasis: '미확정 (생성 중)', leakageChecked: false, frozen: false },
      freeze: { version: `val-${f.version || 'v0.1'}`, frozenAt: '—', frozenBy: '—', samples: 0, changeable: true },
      versionHistory: [{ version: f.version || 'v0.1', date: '2026-07-12', by: f.owner || OWNERS[0], samples: 0, change: '데이터셋 생성' }],
      usedModelsList: [],
      jobs: [],
    };
    addDataset(ds);
    notify('데이터셋이 생성되었습니다. (Mock)');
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
      open onClose={close} title="데이터셋 생성" widthClass="w-[620px]"
      footer={
        <>
          <button onClick={close} className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-[0.84rem] font-medium hover:bg-[var(--surface-2)]">취소</button>
          <button onClick={submit} className="rounded-lg px-3.5 py-2 text-[0.84rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>생성</button>
        </>
      }
    >
      <div className="grid gap-3.5 sm:grid-cols-2">
        <Lbl text="데이터셋 이름"><input value={f.name ?? ''} onChange={(e) => set('name', e.target.value)} className={input} placeholder="예: 공정 이상 탐지 이미지셋" /></Lbl>
        <Lbl text="버전"><input value={f.version ?? ''} onChange={(e) => set('version', e.target.value)} className={input} /></Lbl>
        <Lbl text="적용 도메인">
          <select value={f.domain ?? ''} onChange={(e) => set('domain', e.target.value)} className={input}>
            <option value="">선택</option>
            {DOMAINS.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </Lbl>
        <Lbl text="데이터 유형">
          <select value={f.type ?? ''} onChange={(e) => set('type', e.target.value)} className={input}>
            {Object.entries(DATA_TYPE).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </Lbl>
        <Lbl text="소스 데이터" wide><input value={f.source ?? ''} onChange={(e) => set('source', e.target.value)} className={input} placeholder="예: CAM-L1 · CAM-L2 · 2공장 CCTV" /></Lbl>
        <Lbl text="클래스 (쉼표로 구분)" wide><input value={f.classes ?? ''} onChange={(e) => set('classes', e.target.value)} className={input} placeholder="예: 정상, 스크래치, 찍힘, 이물" /></Lbl>
        <Lbl text="데이터 기간"><input value={f.period ?? ''} onChange={(e) => set('period', e.target.value)} className={input} placeholder="예: 2026-01 ~ 진행 중" /></Lbl>
        <Lbl text="담당자">
          <select value={f.owner ?? ''} onChange={(e) => set('owner', e.target.value)} className={input}>
            <option value="">선택</option>
            {OWNERS.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        </Lbl>
        <Lbl text="학습/검증/테스트 비율 (%)" wide>
          <div className="grid grid-cols-3 gap-2">
            <input value={f.train ?? ''} onChange={(e) => set('train', e.target.value)} className={input} inputMode="numeric" placeholder="학습" />
            <input value={f.val ?? ''} onChange={(e) => set('val', e.target.value)} className={input} inputMode="numeric" placeholder="검증" />
            <input value={f.test ?? ''} onChange={(e) => set('test', e.target.value)} className={input} inputMode="numeric" placeholder="테스트" />
          </div>
        </Lbl>
        <Lbl text="설명" wide>
          <textarea value={f.description ?? ''} onChange={(e) => set('description', e.target.value)} rows={2} className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[0.86rem] focus:border-[var(--accent)] focus:outline-none" />
        </Lbl>
      </div>
    </Modal>
  );
}
