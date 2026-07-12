/**
 * ============================================================================
 * 파일: src/modules/ai-models/datasets/components/CollectModal.tsx
 * 목적: 소스에서 데이터 수집 모달 (카메라·이벤트 저장소·현장·DCS TAG)
 * 설명: 파일 업로드 외의 소스에서 학습 데이터를 자동 수집하는 작업을 생성한다. 소스
 *       유형·대상(공장·라인·카메라·설비)·수집 기간·수집 조건(정상/이상·신뢰도)·예상
 *       수집량·대상 데이터셋·담당자를 지정한다. 제출 시 수집 작업(IngestJob)을 낙관적
 *       으로 추가한다. Mock 단계이므로 실제 수집은 시뮬레이션이다.
 * 주요 export: CollectModal
 * ============================================================================
 */
import { useEffect, useState } from 'react';
import { Modal } from '@/shared/ui/Modal';
import { DateField } from '@/shared/ui/DateField';
import { Icon } from '@/shared/ui/Icon';
import { useDatasetStore } from '../store';
import { INGEST_SOURCE, DATA_TYPE, type IngestSource, type DataType, type IngestJob } from '../mock';

const OWNERS = ['김비전', '박안전', '이순환', '정품질', '한설비', '최환경'];
/** 수집 소스별 기본 데이터 유형 */
const SOURCE_TYPE: Record<Exclude<IngestSource, 'upload'>, DataType> = {
  camera: 'image', eventStore: 'clip', field: 'image', dcs: 'timeseries',
};

export function CollectModal() {
  const open = useDatasetStore((s) => s.collectOpen);
  const close = useDatasetStore((s) => s.closeCollect);
  const datasets = useDatasetStore((s) => s.data.datasets);
  const addIngestJob = useDatasetStore((s) => s.addIngestJob);
  const notify = useDatasetStore((s) => s.notify);
  const [f, setF] = useState<Record<string, string>>({});

  useEffect(() => { if (open) setF({ source: 'camera', cond: 'all', target: '', owner: '' }); }, [open]);

  if (!open) return null;
  const set = (k: string, v: string) => setF((p) => ({ ...p, [k]: v }));
  const src = (f.source as Exclude<IngestSource, 'upload'>) || 'camera';

  const submit = () => {
    const count = Number(f.count) || 500;
    const target = f.target || undefined;
    const job: IngestJob = {
      id: `IN-${9000 + Math.floor(Math.random() * 900)}`,
      source: src,
      dataType: SOURCE_TYPE[src],
      name: f.name || `${INGEST_SOURCE[src].label} · ${f.scope || '전체'} 수집`,
      sampleCount: count,
      sizeMB: count * (SOURCE_TYPE[src] === 'clip' ? 16 : SOURCE_TYPE[src] === 'timeseries' ? 2 : 3),
      progress: 0,
      status: 'collecting',
      labeled: false,
      targetDataset: target,
      startedBy: f.owner || OWNERS[0],
      startedAt: '방금',
    };
    addIngestJob(job);
    notify('수집 작업이 시작되었습니다. 완료 후 검수 대기로 반입됩니다. (Mock)');
    close();
  };

  const input = 'h-10 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[0.86rem] focus:border-[var(--accent)] focus:outline-none';

  return (
    <Modal
      open onClose={close} title={<span className="flex items-center gap-2"><Icon name="camera" size={16} />소스에서 데이터 수집</span>} widthClass="w-[600px]"
      footer={
        <>
          <button onClick={close} className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-[0.84rem] font-medium hover:bg-[var(--surface-2)]">취소</button>
          <button onClick={submit} className="rounded-lg px-3.5 py-2 text-[0.84rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>수집 시작</button>
        </>
      }
    >
      <div className="grid gap-3.5">
        {/* 소스 선택 (파일 업로드 제외) */}
        <div className="grid gap-1.5">
          <span className="text-[0.78rem] font-medium text-[var(--fg-muted)]">수집 소스</span>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {(Object.keys(SOURCE_TYPE) as Array<keyof typeof SOURCE_TYPE>).map((k) => (
              <button key={k} onClick={() => set('source', k)} className={`flex flex-col items-center gap-1 rounded-lg border px-2 py-2.5 text-[0.76rem] font-medium transition-colors ${src === k ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]' : 'border-[var(--border)] hover:bg-[var(--surface-2)]'}`}>
                <Icon name={INGEST_SOURCE[k].icon} size={16} />
                {INGEST_SOURCE[k].label}
              </button>
            ))}
          </div>
          <span className="text-[0.72rem] text-[var(--fg-subtle)]">데이터 유형: {DATA_TYPE[SOURCE_TYPE[src]].label} (소스에 따라 자동 결정)</span>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2">
          <label className="grid gap-1.5">
            <span className="text-[0.78rem] font-medium text-[var(--fg-muted)]">수집 대상 (공장·라인·카메라·설비)</span>
            <input value={f.scope ?? ''} onChange={(e) => set('scope', e.target.value)} className={input} placeholder="예: 2공장 · 포장 2라인 · CAM-L2" />
          </label>
          <label className="grid gap-1.5">
            <span className="text-[0.78rem] font-medium text-[var(--fg-muted)]">수집 조건</span>
            <select value={f.cond ?? ''} onChange={(e) => set('cond', e.target.value)} className={input}>
              <option value="all">전체</option>
              <option value="abnormal">이상 이벤트만</option>
              <option value="normal">정상 샘플만</option>
              <option value="lowConf">저신뢰 판정만</option>
            </select>
          </label>
          <label className="grid gap-1.5">
            <span className="text-[0.78rem] font-medium text-[var(--fg-muted)]">수집 시작일</span>
            <DateField type="date" value={f.from ?? ''} onChange={(v) => set('from', v)} />
          </label>
          <label className="grid gap-1.5">
            <span className="text-[0.78rem] font-medium text-[var(--fg-muted)]">수집 종료일</span>
            <DateField type="date" value={f.to ?? ''} onChange={(v) => set('to', v)} />
          </label>
          <label className="grid gap-1.5">
            <span className="text-[0.78rem] font-medium text-[var(--fg-muted)]">예상 수집량 (샘플)</span>
            <input value={f.count ?? ''} onChange={(e) => set('count', e.target.value)} inputMode="numeric" className={input} placeholder="예: 800" />
          </label>
          <label className="grid gap-1.5">
            <span className="text-[0.78rem] font-medium text-[var(--fg-muted)]">대상 데이터셋</span>
            <select value={f.target ?? ''} onChange={(e) => set('target', e.target.value)} className={input}>
              <option value="">미배정 (검수 대기로 반입)</option>
              {datasets.map((d) => <option key={d.id} value={d.name}>{d.name} {d.version}</option>)}
            </select>
          </label>
          <label className="grid gap-1.5">
            <span className="text-[0.78rem] font-medium text-[var(--fg-muted)]">담당자</span>
            <select value={f.owner ?? ''} onChange={(e) => set('owner', e.target.value)} className={input}>
              <option value="">선택</option>
              {OWNERS.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          </label>
        </div>

        <p className="flex items-center gap-1.5 text-[0.72rem] text-[var(--fg-subtle)]">
          <Icon name="info" size={12} className="shrink-0" />프론트엔드는 카메라·저장소에 직접 접근하지 않고 백엔드 수집 API로 요청합니다. 수집 완료 후 검수·라벨링을 거쳐 데이터셋에 배정됩니다.
        </p>
      </div>
    </Modal>
  );
}
