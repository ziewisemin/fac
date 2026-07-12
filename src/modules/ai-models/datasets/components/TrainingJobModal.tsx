/**
 * ============================================================================
 * 파일: src/modules/ai-models/datasets/components/TrainingJobModal.tsx
 * 목적: 학습 작업 상세 모달 + 학습 작업 생성 모달
 * 설명: 상세 모드는 단계 타임라인(준비→완료), 진행률, 시뮬레이션 로그를 보여준다.
 *       생성 모드는 대상 모델·데이터셋·모델 기본 설정·학습 파라미터·GPU 자원·우선순위·
 *       시작 시각(DateField)·담당자를 입력받아 확인 메시지를 띄운다. 학습 진행/로그는
 *       Mock 시뮬레이션이며 실제 학습을 돌리지 않는다.
 * 주요 export: TrainingJobModal
 * ============================================================================
 */
import { useEffect, useState } from 'react';
import { Modal } from '@/shared/ui/Modal';
import { DateField } from '@/shared/ui/DateField';
import { StatusPill } from '@/shared/ui/StatusPill';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { useDatasetStore } from '../store';
import { JOB_STATUS, JOB_STAGE, STAGE_ORDER } from '../mock';
import { ProgressBar } from './TrainingJobs';

const OWNERS = ['김비전', '박안전', '이순환', '정품질', '한설비', '최환경'];
const MODEL_TYPES = ['Object Detection', 'Image Classification', 'Video Classification', 'Time-Series Anomaly', 'Segmentation'];
const PRIORITY = ['긴급', '높음', '보통', '낮음'];
const GPU_OPTS = ['A100 80G x2', 'A100 80G x1', 'L40S 48G x2', 'L40S 48G x1'];

/** 단계 타임라인 */
function StageTimeline({ current, status }: { current: string; status: string }) {
  const idx = STAGE_ORDER.indexOf(current as never);
  return (
    <ul className="grid gap-0.5">
      {STAGE_ORDER.map((s, i) => {
        const done = i < idx || status === 'done';
        const active = i === idx && status !== 'done';
        const failed = active && status === 'failed';
        return (
          <li key={s} className="flex gap-2.5">
            <div className="flex flex-col items-center">
              <span className={cn('mt-1 grid h-4 w-4 shrink-0 place-items-center rounded-full text-[8px] text-white',
                failed ? 'bg-[var(--red)]' : done ? 'bg-[var(--green)]' : active ? 'bg-[var(--accent)]' : 'bg-[var(--surface-3)]')}>
                {done ? '✓' : failed ? '!' : ''}
              </span>
              {i < STAGE_ORDER.length - 1 ? <span className={cn('w-px flex-1', done ? 'bg-[var(--green)]' : 'bg-[var(--border)]')} /> : null}
            </div>
            <div className="pb-2 text-[0.8rem]">
              <span className={cn(active && 'font-semibold', (active || done) ? 'text-[var(--fg)]' : 'text-[var(--fg-subtle)]')}>{JOB_STAGE[s].label}</span>
              {active ? <span className="ml-1.5 text-[0.72rem] text-[var(--accent)]">{failed ? '실패' : '진행 중'}</span> : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function JobDetail({ jobId }: { jobId: string }) {
  const jobs = useDatasetStore((s) => s.data.trainingJobs);
  const notify = useDatasetStore((s) => s.notify);
  const close = useDatasetStore((s) => s.closeJob);
  const j = jobs.find((x) => x.id === jobId);
  if (!j) return null;
  const st = JOB_STATUS[j.status];
  const running = j.status === 'running';

  return (
    <Modal
      open onClose={close} widthClass="w-[720px]"
      title={<span className="flex items-center gap-2"><Icon name="cpu" size={16} />{j.name}<StatusPill tone={st.tone as never}>{st.label}</StatusPill></span>}
      footer={
        <>
          <button onClick={close} className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-[0.84rem] font-medium hover:bg-[var(--surface-2)]">닫기</button>
          {running ? <button onClick={() => { notify('학습 작업을 일시 정지했습니다. (Mock)'); close(); }} className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-[0.84rem] font-medium hover:bg-[var(--surface-2)]">일시 정지</button> : null}
          {j.status === 'failed' ? <button onClick={() => { notify('학습 작업을 재시작했습니다. (Mock)'); close(); }} className="rounded-lg px-3.5 py-2 text-[0.84rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>재시작</button> : null}
        </>
      }
    >
      <div className="grid gap-4">
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2.5 text-center"><div className="text-[0.7rem] text-[var(--fg-subtle)]">대상 모델</div><div className="mt-0.5 text-[0.82rem] font-semibold">{j.targetModel}</div></div>
          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2.5 text-center"><div className="text-[0.7rem] text-[var(--fg-subtle)]">모델 유형</div><div className="mt-0.5 text-[0.82rem] font-semibold">{j.modelType}</div></div>
          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2.5 text-center"><div className="text-[0.7rem] text-[var(--fg-subtle)]">GPU 사용률</div><div className="tnum mt-0.5 text-[0.82rem] font-semibold">{j.gpuPct > 0 ? `${j.gpuPct}%` : '—'}</div></div>
          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2.5 text-center"><div className="text-[0.7rem] text-[var(--fg-subtle)]">예상 완료</div><div className="tnum mt-0.5 text-[0.82rem] font-semibold">{j.eta}</div></div>
        </div>

        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
          <div className="mb-2 flex items-center justify-between text-[0.82rem] font-semibold">진행률<span className="text-[0.74rem] font-normal text-[var(--fg-muted)]">데이터셋 {j.datasetName} · {j.datasetVersion}</span></div>
          <ProgressBar value={j.progress} tone={j.status === 'failed' ? 'red' : j.status === 'done' ? 'green' : 'accent'} />
          {j.note ? <div className="mt-2 flex items-center gap-1.5 text-[0.76rem] font-medium text-[var(--red)]"><Icon name="alert-triangle" size={13} />{j.note}</div> : null}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
            <div className="mb-2 text-[0.82rem] font-semibold">단계 진행</div>
            <StageTimeline current={j.stage} status={j.status} />
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
            <div className="mb-2 flex items-center gap-1.5 text-[0.82rem] font-semibold"><Icon name="scroll-text" size={14} />학습 로그</div>
            <div className="grid gap-1 rounded-lg bg-[var(--surface-2)] p-2.5 font-mono text-[0.72rem] text-[var(--fg-muted)]">
              {j.logs.map((l, i) => <div key={i} className="whitespace-pre-wrap break-all">{l}</div>)}
            </div>
            <p className="mt-1.5 text-[0.7rem] text-[var(--fg-subtle)]">시뮬레이션 로그 (실제 학습 미실행)</p>
          </div>
        </div>
      </div>
    </Modal>
  );
}

function JobCreate() {
  const close = useDatasetStore((s) => s.closeJob);
  const datasets = useDatasetStore((s) => s.data.datasets);
  const notify = useDatasetStore((s) => s.notify);
  const [f, setF] = useState<Record<string, string>>({});
  useEffect(() => { setF({ modelType: MODEL_TYPES[0], priority: '보통', epochs: '40', batch: '32', lr: '0.001', gpu: GPU_OPTS[0] }); }, []);
  const set = (k: string, v: string) => setF((p) => ({ ...p, [k]: v }));

  const submit = () => { notify('학습 작업이 생성되었습니다. (Mock)'); close(); };
  const input = 'h-10 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[0.86rem] focus:border-[var(--accent)] focus:outline-none';
  const Lbl = ({ text, children, wide }: { text: string; children: React.ReactNode; wide?: boolean }) => (
    <label className={wide ? 'grid gap-1.5 sm:col-span-2' : 'grid gap-1.5'}>
      <span className="text-[0.78rem] font-medium text-[var(--fg-muted)]">{text}</span>
      {children}
    </label>
  );

  return (
    <Modal
      open onClose={close} title="학습 작업 생성" widthClass="w-[640px]"
      footer={
        <>
          <button onClick={close} className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-[0.84rem] font-medium hover:bg-[var(--surface-2)]">취소</button>
          <button onClick={submit} className="rounded-lg px-3.5 py-2 text-[0.84rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>학습 시작</button>
        </>
      }
    >
      <div className="grid gap-3.5 sm:grid-cols-2">
        <Lbl text="대상 모델"><input value={f.model ?? ''} onChange={(e) => set('model', e.target.value)} className={input} placeholder="예: vision-process v14" /></Lbl>
        <Lbl text="모델 유형">
          <select value={f.modelType ?? ''} onChange={(e) => set('modelType', e.target.value)} className={input}>
            {MODEL_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </Lbl>
        <Lbl text="데이터셋" wide>
          <select value={f.dataset ?? ''} onChange={(e) => set('dataset', e.target.value)} className={input}>
            <option value="">선택</option>
            {datasets.map((d) => <option key={d.id} value={d.id}>{d.name} · {d.version}</option>)}
          </select>
        </Lbl>
        <Lbl text="Epochs"><input value={f.epochs ?? ''} onChange={(e) => set('epochs', e.target.value)} className={input} inputMode="numeric" /></Lbl>
        <Lbl text="Batch Size"><input value={f.batch ?? ''} onChange={(e) => set('batch', e.target.value)} className={input} inputMode="numeric" /></Lbl>
        <Lbl text="Learning Rate"><input value={f.lr ?? ''} onChange={(e) => set('lr', e.target.value)} className={input} /></Lbl>
        <Lbl text="GPU 자원">
          <select value={f.gpu ?? ''} onChange={(e) => set('gpu', e.target.value)} className={input}>
            {GPU_OPTS.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
        </Lbl>
        <Lbl text="우선순위">
          <select value={f.priority ?? ''} onChange={(e) => set('priority', e.target.value)} className={input}>
            {PRIORITY.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </Lbl>
        <Lbl text="시작 시각"><DateField type="datetime-local" value={f.start ?? ''} onChange={(v) => set('start', v)} /></Lbl>
        <Lbl text="담당자">
          <select value={f.owner ?? ''} onChange={(e) => set('owner', e.target.value)} className={input}>
            <option value="">선택</option>
            {OWNERS.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        </Lbl>
        <Lbl text="비고 (모델 기본 설정)" wide>
          <textarea value={f.note ?? ''} onChange={(e) => set('note', e.target.value)} rows={2} className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[0.86rem] focus:border-[var(--accent)] focus:outline-none" placeholder="예: 사전학습 가중치, 증강 파이프라인 등" />
        </Lbl>
      </div>
    </Modal>
  );
}

export function TrainingJobModal() {
  const jobModal = useDatasetStore((s) => s.jobModal);
  if (!jobModal) return null;
  if (jobModal.jobId) return <JobDetail jobId={jobModal.jobId} />;
  return <JobCreate />;
}
