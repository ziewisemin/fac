/**
 * ============================================================================
 * 파일: src/modules/ai-models/datasets/components/UploadModal.tsx
 * 목적: 데이터 업로드 모달 (학습 데이터 반입)
 * 설명: 이미지·영상·시계열 등 원시 데이터를 업로드해 학습 데이터로 반입한다. 드래그
 *       앤드롭(목업) 영역에서 파일을 추가하고, 데이터 유형·대상 데이터셋(기존 또는
 *       신규)·클래스 배정·라벨 포함 여부·담당자를 지정한다. 제출 시 수집·업로드 작업
 *       (IngestJob)을 낙관적으로 추가한다. Mock 단계이므로 실제 파일 전송은 하지
 *       않으며, 파일 선택은 시뮬레이션이다. (실제 연결 시 객체 저장소 업로드로 대체)
 * 주요 export: UploadModal
 * ============================================================================
 */
import { useEffect, useMemo, useState } from 'react';
import { Modal } from '@/shared/ui/Modal';
import { Icon } from '@/shared/ui/Icon';
import { useDatasetStore } from '../store';
import { DATA_TYPE, type DataType, type IngestJob } from '../mock';

const OWNERS = ['김비전', '박안전', '이순환', '정품질', '한설비', '최환경'];
/** 목업 파일 이름 풀 (드롭존 클릭 시 추가) */
const MOCK_FILES = ['IMG_0421.jpg', 'IMG_0422.jpg', 'CAM-L1_0837.png', 'defect_scratch_12.jpg', 'clip_2211.mp4', 'sensor_vib_0712.csv', 'night_0032.jpg', 'batch_88.png'];

interface MockFile { name: string; sizeMB: number }

export function UploadModal() {
  const open = useDatasetStore((s) => s.uploadOpen);
  const close = useDatasetStore((s) => s.closeUpload);
  const datasets = useDatasetStore((s) => s.data.datasets);
  const addIngestJob = useDatasetStore((s) => s.addIngestJob);
  const notify = useDatasetStore((s) => s.notify);

  const [files, setFiles] = useState<MockFile[]>([]);
  const [f, setF] = useState<Record<string, string>>({});

  useEffect(() => {
    if (open) { setFiles([]); setF({ type: 'image', label: 'unlabeled', target: '', owner: '' }); }
  }, [open]);

  const totalMB = useMemo(() => files.reduce((a, x) => a + x.sizeMB, 0), [files]);

  if (!open) return null;
  const set = (k: string, v: string) => setF((p) => ({ ...p, [k]: v }));

  // 드롭존 클릭/드롭 → 목업 파일 추가 (실제 파일 접근 없음)
  const addMockFiles = () => {
    const n = 2 + Math.floor(files.length % 3);
    const added: MockFile[] = Array.from({ length: n }, (_, i) => ({
      name: MOCK_FILES[(files.length + i) % MOCK_FILES.length],
      sizeMB: 2 + ((files.length + i) % 5) * 3,
    }));
    setFiles((p) => [...p, ...added]);
  };

  const submit = () => {
    const count = files.length || Number(f.count) || 0;
    const labeled = f.label === 'labeled';
    const target = f.target || undefined;
    const job: IngestJob = {
      id: `IN-${9000 + Math.floor(Math.random() * 900)}`,
      source: 'upload',
      dataType: (f.type as DataType) || 'image',
      name: f.name || `업로드 배치 (${DATA_TYPE[(f.type as DataType) || 'image'].label})`,
      sampleCount: count,
      sizeMB: Math.round(totalMB) || count * 3,
      progress: 100,
      // 대상 데이터셋을 지정하면 바로 배정, 아니면 검수 대기(미배정) 풀로
      status: target ? 'assigned' : 'pendingReview',
      labeled,
      targetDataset: target,
      startedBy: f.owner || OWNERS[0],
      startedAt: '방금',
    };
    addIngestJob(job);
    notify(target ? `업로드 완료 — ${target}에 배정되었습니다. (Mock)` : '업로드 완료 — 검수 대기로 반입되었습니다. (Mock)');
    close();
  };

  const input = 'h-10 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[0.86rem] focus:border-[var(--accent)] focus:outline-none';
  const canSubmit = files.length > 0 || Number(f.count) > 0;

  return (
    <Modal
      open onClose={close} title={<span className="flex items-center gap-2"><Icon name="upload" size={16} />데이터 업로드</span>} widthClass="w-[620px]"
      footer={
        <>
          <button onClick={close} className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-[0.84rem] font-medium hover:bg-[var(--surface-2)]">취소</button>
          <button onClick={submit} disabled={!canSubmit} className="rounded-lg px-3.5 py-2 text-[0.84rem] font-semibold text-[var(--accent-fg)] disabled:opacity-40" style={{ background: 'var(--accent)' }}>업로드</button>
        </>
      }
    >
      <div className="grid gap-3.5">
        {/* 드롭존 (목업) */}
        <button
          type="button" onClick={addMockFiles}
          className="grid place-items-center gap-1.5 rounded-xl border-2 border-dashed border-[var(--border-strong)] bg-[var(--surface-2)]/50 px-4 py-6 text-center transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]"
        >
          <Icon name="upload" size={22} className="text-[var(--fg-muted)]" />
          <span className="text-[0.84rem] font-medium">파일을 드래그하거나 클릭해 선택하세요</span>
          <span className="text-[0.72rem] text-[var(--fg-subtle)]">이미지·영상·시계열(CSV) 지원 · Mock 단계에서는 파일 선택이 시뮬레이션됩니다</span>
        </button>

        {/* 선택 파일 목록 */}
        {files.length > 0 ? (
          <div className="rounded-lg border border-[var(--border)] p-2">
            <div className="mb-1 flex items-center justify-between px-1 text-[0.74rem]">
              <span className="font-semibold">선택된 파일 <span className="tnum text-[var(--fg-muted)]">{files.length}개 · {totalMB} MB</span></span>
              <button onClick={() => setFiles([])} className="text-[var(--fg-subtle)] hover:text-[var(--red)]">모두 지우기</button>
            </div>
            <div className="max-h-[120px] overflow-y-auto">
              {files.map((x, i) => (
                <div key={i} className="flex items-center justify-between px-1 py-0.5 text-[0.78rem]">
                  <span className="flex items-center gap-1.5 truncate"><Icon name="file-text" size={12} className="shrink-0 text-[var(--fg-subtle)]" />{x.name}</span>
                  <span className="tnum shrink-0 text-[var(--fg-subtle)]">{x.sizeMB} MB</span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <label className="grid gap-1.5">
            <span className="text-[0.78rem] font-medium text-[var(--fg-muted)]">또는 샘플 수 직접 입력</span>
            <input value={f.count ?? ''} onChange={(e) => set('count', e.target.value)} inputMode="numeric" className={input} placeholder="예: 1200" />
          </label>
        )}

        <div className="grid gap-3.5 sm:grid-cols-2">
          <label className="grid gap-1.5">
            <span className="text-[0.78rem] font-medium text-[var(--fg-muted)]">배치명</span>
            <input value={f.name ?? ''} onChange={(e) => set('name', e.target.value)} className={input} placeholder="예: 포장 2라인 스크래치 배치" />
          </label>
          <label className="grid gap-1.5">
            <span className="text-[0.78rem] font-medium text-[var(--fg-muted)]">데이터 유형</span>
            <select value={f.type ?? ''} onChange={(e) => set('type', e.target.value)} className={input}>
              {Object.entries(DATA_TYPE).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          </label>
          <label className="grid gap-1.5">
            <span className="text-[0.78rem] font-medium text-[var(--fg-muted)]">대상 데이터셋</span>
            <select value={f.target ?? ''} onChange={(e) => set('target', e.target.value)} className={input}>
              <option value="">미배정 (검수 대기로 반입)</option>
              {datasets.map((d) => <option key={d.id} value={d.name}>{d.name} {d.version}</option>)}
            </select>
          </label>
          <label className="grid gap-1.5">
            <span className="text-[0.78rem] font-medium text-[var(--fg-muted)]">라벨 상태</span>
            <select value={f.label ?? ''} onChange={(e) => set('label', e.target.value)} className={input}>
              <option value="unlabeled">미라벨 (검수·라벨링 필요)</option>
              <option value="labeled">라벨 포함</option>
            </select>
          </label>
          <label className="grid gap-1.5">
            <span className="text-[0.78rem] font-medium text-[var(--fg-muted)]">클래스 배정 (선택)</span>
            <input value={f.classes ?? ''} onChange={(e) => set('classes', e.target.value)} className={input} placeholder="예: 스크래치, 찍힘" />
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
          <Icon name="info" size={12} className="shrink-0" />대상 데이터셋을 지정하지 않으면 검수 대기(미배정)로 반입되어 검수·라벨링 후 배정됩니다.
        </p>
      </div>
    </Modal>
  );
}
