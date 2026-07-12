/**
 * ============================================================================
 * 파일: src/modules/ai-models/datasets/components/AssignIngestModal.tsx
 * 목적: 수집 데이터 → 데이터셋 배정 모달
 * 설명: 검수 대기(미배정) 상태의 반입 데이터를 학습 데이터셋에 배정한다. 대상
 *       데이터셋(기존 또는 신규 생성으로 연결)·클래스 매핑·검수 완료 여부를 확인한
 *       뒤 배정한다. 배정 시 수집 작업 상태가 "데이터셋 배정"으로 바뀐다. Mock
 *       단계이므로 실제 데이터 이동은 시뮬레이션이다.
 * 주요 export: AssignIngestModal
 * ============================================================================
 */
import { useEffect, useState } from 'react';
import { Modal } from '@/shared/ui/Modal';
import { Icon } from '@/shared/ui/Icon';
import { useDatasetStore } from '../store';
import { INGEST_SOURCE, DATA_TYPE } from '../mock';

export function AssignIngestModal() {
  const id = useDatasetStore((s) => s.assignIngestId);
  const close = useDatasetStore((s) => s.closeAssign);
  const ingestJobs = useDatasetStore((s) => s.data.ingestJobs);
  const datasets = useDatasetStore((s) => s.data.datasets);
  const assignIngest = useDatasetStore((s) => s.assignIngest);
  const openCreate = useDatasetStore((s) => s.openCreate);
  const notify = useDatasetStore((s) => s.notify);
  const [target, setTarget] = useState('');

  const job = ingestJobs.find((j) => j.id === id) ?? null;
  useEffect(() => { setTarget(''); }, [id]);

  if (!job) return null;

  // 유형이 맞는 데이터셋 우선 (이미지↔image 등)
  const compatible = datasets.filter((d) => d.dataType === job.dataType);
  const others = datasets.filter((d) => d.dataType !== job.dataType);

  const submit = () => {
    if (!target) return;
    assignIngest(job.id, target);
    notify(`${job.sampleCount.toLocaleString('en-US')} 샘플이 ${target}에 배정되었습니다. (Mock)`);
    close();
  };

  const input = 'h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[0.86rem] focus:border-[var(--accent)] focus:outline-none';

  return (
    <Modal
      open onClose={close} title={<span className="flex items-center gap-2"><Icon name="database" size={16} />데이터셋 배정</span>} widthClass="w-[560px]"
      footer={
        <>
          <button onClick={close} className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-[0.84rem] font-medium hover:bg-[var(--surface-2)]">취소</button>
          <button onClick={submit} disabled={!target} className="rounded-lg px-3.5 py-2 text-[0.84rem] font-semibold text-[var(--accent-fg)] disabled:opacity-40" style={{ background: 'var(--accent)' }}>배정</button>
        </>
      }
    >
      <div className="grid gap-3.5">
        {/* 반입 데이터 요약 */}
        <div className="grid grid-cols-2 gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-[0.82rem]">
          <div className="grid gap-0.5"><span className="text-[0.72rem] text-[var(--fg-subtle)]">반입 작업</span><span className="font-medium">{job.name}</span></div>
          <div className="grid gap-0.5"><span className="text-[0.72rem] text-[var(--fg-subtle)]">소스 · 유형</span><span className="font-medium">{INGEST_SOURCE[job.source].label} · {DATA_TYPE[job.dataType].label}</span></div>
          <div className="grid gap-0.5"><span className="text-[0.72rem] text-[var(--fg-subtle)]">샘플 수</span><span className="tnum font-semibold">{job.sampleCount.toLocaleString('en-US')}</span></div>
          <div className="grid gap-0.5"><span className="text-[0.72rem] text-[var(--fg-subtle)]">라벨 상태</span><span className="font-medium" style={{ color: job.labeled ? 'var(--green)' : 'var(--amber)' }}>{job.labeled ? '라벨 포함' : '미라벨'}</span></div>
        </div>

        {!job.labeled ? (
          <div className="flex items-start gap-2 rounded-lg border border-[var(--amber)]/40 bg-[var(--amber-soft)] px-3 py-2 text-[0.78rem]">
            <Icon name="alert-triangle" size={14} className="mt-0.5 shrink-0 text-[var(--amber)]" />
            <span>미라벨 데이터입니다. 배정 후 <b>오탐 검토·라벨링</b>에서 라벨을 확정해야 학습에 사용할 수 있습니다.</span>
          </div>
        ) : null}

        {/* 대상 데이터셋 */}
        <div className="grid gap-1.5">
          <span className="text-[0.78rem] font-medium text-[var(--fg-muted)]">대상 데이터셋</span>
          <select value={target} onChange={(e) => setTarget(e.target.value)} className={input}>
            <option value="">데이터셋 선택</option>
            {compatible.length > 0 ? (
              <optgroup label={`유형 일치 (${DATA_TYPE[job.dataType].label})`}>
                {compatible.map((d) => <option key={d.id} value={d.name}>{d.name} {d.version} · {d.samples.toLocaleString('en-US')} 샘플</option>)}
              </optgroup>
            ) : null}
            {others.length > 0 ? (
              <optgroup label="기타 데이터셋">
                {others.map((d) => <option key={d.id} value={d.name}>{d.name} {d.version}</option>)}
              </optgroup>
            ) : null}
          </select>
          <button onClick={() => { close(); openCreate(); }} className="mt-1 inline-flex w-fit items-center gap-1 text-[0.76rem] font-medium text-[var(--accent)] hover:underline">
            <Icon name="plus" size={12} />새 데이터셋으로 생성
          </button>
        </div>

        <label className="grid gap-1.5">
          <span className="text-[0.78rem] font-medium text-[var(--fg-muted)]">클래스 매핑 (선택)</span>
          <input className={input} placeholder="예: 스크래치 → scratch, 찍힘 → dent" />
        </label>
      </div>
    </Modal>
  );
}
