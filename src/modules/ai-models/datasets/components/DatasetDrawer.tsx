/**
 * ============================================================================
 * 파일: src/modules/ai-models/datasets/components/DatasetDrawer.tsx
 * 목적: 데이터셋 상세 드로어 (탭형)
 * 설명: 개요/데이터 구성/클래스 분포/품질/버전 이력/사용 모델/학습 작업 7개 탭으로
 *       구성한다. 데이터 구성은 Vision(이미지·영상) 또는 시계열 구성 필드를 조건부로
 *       렌더링한다. 클래스 분포는 클래스별 학습/검증/테스트 분할 막대와 부족·불균형
 *       배지를 보여주고, 검토 대기 데이터 라벨링(label-queue)으로 이동한다. 사용 모델은
 *       각 항목에서 모델 상세(model-registry)로 이동한다. 하단은 학습 작업 생성·검증셋
 *       동결·새 버전 액션을 제공한다.
 * 주요 export: DatasetDrawer
 * ============================================================================
 */
import { useState } from 'react';
import { Drawer } from '@/shared/ui/Drawer';
import { StatusPill } from '@/shared/ui/StatusPill';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { useNavStore } from '@/core/router/navStore';
import { useDatasetStore } from '../store';
import {
  DATASET_STATUS, DATA_TYPE, QUALITY_STATUS, JOB_STATUS, JOB_STAGE,
  type Dataset, type VisionComposition, type TsComposition,
} from '../mock';
import { DataTypeBadge } from './DatasetTable';
import { ClassBar } from './ClassDistribution';
import { ProgressBar } from './TrainingJobs';
import { SampleGallery } from './SampleGallery';

type Tab = 'overview' | 'samples' | 'composition' | 'classes' | 'quality' | 'version' | 'models' | 'jobs';
const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'overview', label: '개요', icon: 'list-checks' },
  { id: 'samples', label: '샘플', icon: 'camera' },
  { id: 'composition', label: '데이터 구성', icon: 'layers' },
  { id: 'classes', label: '클래스 분포', icon: 'bar-chart-3' },
  { id: 'quality', label: '품질', icon: 'shield-check' },
  { id: 'version', label: '버전 이력', icon: 'history' },
  { id: 'models', label: '사용 모델', icon: 'brain-circuit' },
  { id: 'jobs', label: '학습 작업', icon: 'cpu' },
];

function KV({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="grid gap-0.5">
      <span className="text-[0.72rem] text-[var(--fg-subtle)]">{label}</span>
      <span className="text-[0.84rem] font-medium" style={tone ? { color: `var(--${tone})` } : undefined}>{value}</span>
    </div>
  );
}

/** 분포 세그먼트 막대 (라벨 + 값) */
function DistBar({ items, unit = '' }: { items: { label: string; count: number }[]; unit?: string }) {
  const total = items.reduce((a, x) => a + x.count, 0) || 1;
  const tones = ['accent', 'violet', 'blue', 'green', 'amber'];
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface-2)]">
        {items.map((s, i) => <span key={s.label} className="block h-full" style={{ width: `${(s.count / total) * 100}%`, background: `var(--${tones[i % tones.length]})` }} title={`${s.label} ${s.count}`} />)}
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-1 text-[0.72rem]">
        {items.map((s, i) => (
          <span key={s.label} className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full" style={{ background: `var(--${tones[i % tones.length]})` }} />
            <span className="text-[var(--fg-muted)]">{s.label}</span>
            <span className="tnum font-semibold">{s.count.toLocaleString('en-US')}{unit}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

/** 정상/이상 비율 막대 */
function NormalAbnormal({ na }: { na: { normal: number; abnormal: number } }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface-2)]">
        <span className="block h-full" style={{ width: `${na.normal}%`, background: 'var(--green)' }} />
        <span className="block h-full" style={{ width: `${na.abnormal}%`, background: 'var(--red)' }} />
      </div>
      <div className="flex gap-3 text-[0.72rem]">
        <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full" style={{ background: 'var(--green)' }} />정상 <span className="tnum font-semibold">{na.normal}%</span></span>
        <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full" style={{ background: 'var(--red)' }} />이상 <span className="tnum font-semibold">{na.abnormal}%</span></span>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
      <div className="mb-2 text-[0.82rem] font-semibold">{title}</div>
      {children}
    </div>
  );
}

function VisionBody({ c }: { c: VisionComposition }) {
  return (
    <div className="grid gap-3">
      <Section title="구성 요약">
        <div className="grid grid-cols-3 gap-2.5">
          <KV label="이미지" value={c.images.toLocaleString('en-US')} />
          <KV label="영상 클립" value={c.clips.toLocaleString('en-US')} />
          <KV label="바운딩 박스" value={c.bboxes.toLocaleString('en-US')} />
        </div>
      </Section>
      <Section title="해상도 분포"><DistBar items={c.resolutionDist.map((r) => ({ label: r.label, count: r.pct }))} unit="%" /></Section>
      <Section title="주야간 비율"><NormalAbnormal na={{ normal: c.dayNight.day, abnormal: c.dayNight.night }} /><p className="mt-1.5 text-[0.7rem] text-[var(--fg-subtle)]">주간 {c.dayNight.day}% · 야간 {c.dayNight.night}%</p></Section>
      <Section title="카메라별 분포"><DistBar items={c.perCamera} /></Section>
      <Section title="공장별 분포"><DistBar items={c.perPlant} /></Section>
      <Section title="정상/이상 비율"><NormalAbnormal na={c.normalAbnormal} /></Section>
    </div>
  );
}

function TsBody({ c }: { c: TsComposition }) {
  return (
    <div className="grid gap-3">
      <Section title="구성 요약">
        <div className="grid grid-cols-2 gap-2.5">
          <KV label="설비 수" value={`${c.equipCount}대`} />
          <KV label="태그 수" value={`${c.tagCount}개`} />
          <KV label="수집 기간" value={c.period} />
          <KV label="샘플링 주기" value={c.samplingPeriod} />
          <KV label="결측률" value={`${c.missingRate}%`} tone={c.missingRate > 3 ? 'amber' : undefined} />
          <KV label="고장 사례" value={`${c.faultCases}건`} />
        </div>
      </Section>
      <Section title="설비군별 분포"><DistBar items={c.equipGroups} unit="대" /></Section>
      <Section title="정상/이상 비율"><NormalAbnormal na={c.normalAbnormal} /></Section>
    </div>
  );
}

/** 품질 조치 버튼 */
function FixBtn({ icon, label, disabled, onClick }: { icon: string; label: string; disabled?: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} disabled={disabled} className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-[0.76rem] font-medium hover:bg-[var(--surface-2)] disabled:opacity-40">
      <Icon name={icon} size={13} />{label}
    </button>
  );
}

/** 품질 지표 행 */
function QRow({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div className="flex items-center justify-between rounded-lg bg-[var(--surface-2)] px-2.5 py-1.5 text-[0.78rem]">
      <span className="text-[var(--fg-muted)]">{label}</span>
      <span className="tnum font-semibold" style={warn ? { color: 'var(--red)' } : undefined}>{value}</span>
    </div>
  );
}

export function DatasetDrawer() {
  const id = useDatasetStore((s) => s.drawerId);
  const datasets = useDatasetStore((s) => s.data.datasets);
  const close = useDatasetStore((s) => s.closeDrawer);
  const openJobCreate = useDatasetStore((s) => s.openJobCreate);
  const openJob = useDatasetStore((s) => s.openJob);
  const openFreeze = useDatasetStore((s) => s.openFreeze);
  const openUnfreeze = useDatasetStore((s) => s.openUnfreeze);
  const openAugment = useDatasetStore((s) => s.openAugment);
  const openExport = useDatasetStore((s) => s.openExport);
  const remediateQuality = useDatasetStore((s) => s.remediateQuality);
  const notify = useDatasetStore((s) => s.notify);
  const navigate = useNavStore((s) => s.navigate);
  const [tab, setTab] = useState<Tab>('overview');

  const d = datasets.find((x) => x.id === id) as Dataset | undefined;
  if (!d) return null;
  const st = DATASET_STATUS[d.status];
  const q = QUALITY_STATUS[d.qualityStatus];
  const maxTotal = Math.max(...d.classes.map((c) => c.total), 1);
  const qWarn = d.qualityStatus === 'needsFix' || d.qualityStatus === 'unusable';

  return (
    <Drawer
      open onClose={close} widthClass="w-[600px]"
      title={
        <span className="flex items-center gap-2">
          <Icon name={DATA_TYPE[d.dataType].icon} size={17} className="text-[var(--fg-muted)]" />
          {d.name}
          <StatusPill tone={st.tone as never}>{st.label}</StatusPill>
        </span>
      }
      subtitle={<span className="flex flex-wrap items-center gap-1.5">{d.version} · {d.domain} · <DataTypeBadge type={d.dataType} /> · 샘플 {d.samples.toLocaleString('en-US')}</span>}
      footer={
        <div className="grid grid-cols-3 gap-2">
          <button onClick={() => { openJobCreate(); }} className="inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-[0.8rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}><Icon name="brain-circuit" size={14} />학습 작업 생성</button>
          {d.frozen ? (
            <button onClick={() => openUnfreeze(d.id)} className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--amber)]/50 px-2.5 py-2 text-[0.8rem] font-medium text-[var(--amber)] hover:bg-[var(--amber-soft)]"><Icon name="shield-off" size={14} />동결 해제</button>
          ) : (
            <button onClick={() => openFreeze(d.id)} className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border)] px-2.5 py-2 text-[0.8rem] font-medium hover:bg-[var(--surface-2)]"><Icon name="lock" size={14} />검증셋 동결</button>
          )}
          <button onClick={() => openAugment(d.id)} className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border)] px-2.5 py-2 text-[0.8rem] font-medium hover:bg-[var(--surface-2)]"><Icon name="shuffle" size={14} />증강 설정</button>
          <button onClick={() => openExport(d.id)} className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border)] px-2.5 py-2 text-[0.8rem] font-medium hover:bg-[var(--surface-2)]"><Icon name="download" size={14} />내보내기</button>
          <button onClick={() => notify('새 버전 생성 화면으로 이동합니다. (Mock)')} className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border)] px-2.5 py-2 text-[0.8rem] font-medium hover:bg-[var(--surface-2)]"><Icon name="git-branch" size={14} />새 버전</button>
        </div>
      }
    >
      {/* 탭 */}
      <div className="mb-3 flex flex-wrap gap-1">
        {TABS.map((tb) => (
          <button key={tb.id} onClick={() => setTab(tb.id)} className={cn('inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[0.76rem] font-medium transition-colors', tab === tb.id ? 'bg-[var(--accent-soft)] text-[var(--accent)]' : 'text-[var(--fg-muted)] hover:bg-[var(--surface-2)]')}>
            <Icon name={tb.icon} size={13} />{tb.label}
          </button>
        ))}
      </div>

      {/* 개요 */}
      {tab === 'overview' ? (
        <div className="grid gap-3">
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
            <KV label="적용 도메인" value={d.domain} />
            <KV label="데이터 유형" value={DATA_TYPE[d.dataType].label} />
            <KV label="샘플 수" value={d.samples.toLocaleString('en-US')} />
            <KV label="클래스 수" value={`${d.classCount}개`} />
            <KV label="데이터 기간" value={d.period} />
            <KV label="품질 점수" value={`${d.qualityScore} · ${q.label}`} tone={d.qualityScore >= 85 ? 'green' : d.qualityScore >= 70 ? 'amber' : 'red'} />
            <KV label="검증셋 동결" value={d.frozen ? `동결 (${d.freeze.version})` : '미동결'} tone={d.frozen ? 'violet' : undefined} />
            <KV label="사용 모델 수" value={`${d.usedModels}개`} />
            <KV label="담당자" value={d.owner} />
            <KV label="생성 · 수정" value={`${d.createdAt} · ${d.updatedAt}`} />
          </div>
          <Section title="설명"><p className="text-[0.82rem] text-[var(--fg-muted)]">{d.description}</p></Section>
          <Section title="데이터 분할">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div><div className="tnum text-[1rem] font-semibold text-[var(--accent)]">{d.split.train}%</div><div className="text-[0.7rem] text-[var(--fg-subtle)]">학습</div></div>
              <div><div className="tnum text-[1rem] font-semibold text-[var(--violet)]">{d.split.val}%</div><div className="text-[0.7rem] text-[var(--fg-subtle)]">검증</div></div>
              <div><div className="tnum text-[1rem] font-semibold text-[var(--blue)]">{d.split.test}%</div><div className="text-[0.7rem] text-[var(--fg-subtle)]">테스트</div></div>
            </div>
            <div className="mt-2 grid gap-1 text-[0.74rem] text-[var(--fg-muted)]">
              <span>분할 기준: {d.split.splitBasis}</span>
              <span className="flex items-center gap-1.5">데이터 누수 검사: {d.split.leakageChecked ? <span className="text-[var(--green)]">통과</span> : <span className="text-[var(--amber)]">미검증</span>}</span>
            </div>
          </Section>
        </div>
      ) : null}

      {/* 샘플 미리보기 */}
      {tab === 'samples' ? <SampleGallery d={d} /> : null}

      {/* 데이터 구성 */}
      {tab === 'composition' ? (
        d.composition.kind === 'vision' ? <VisionBody c={d.composition} /> : <TsBody c={d.composition} />
      ) : null}

      {/* 클래스 분포 */}
      {tab === 'classes' ? (
        <div className="grid gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[0.78rem] text-[var(--fg-muted)]">클래스 {d.classes.length}개 · 학습/검증/테스트 분할</span>
            <button onClick={() => { close(); navigate('label-queue'); }} className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] px-2 py-1 text-[0.72rem] font-medium hover:bg-[var(--surface-2)]"><Icon name="tags" size={12} />검토 대기 데이터 → 오탐 검토·라벨링</button>
          </div>
          {d.classes.map((c) => <ClassBar key={c.name} c={c} maxTotal={maxTotal} />)}
        </div>
      ) : null}

      {/* 품질 */}
      {tab === 'quality' ? (
        <div className="grid gap-3">
          <div className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
            <div>
              <div className="text-[0.72rem] text-[var(--fg-subtle)]">품질 점수</div>
              <div className="tnum text-[1.4rem] font-semibold" style={{ color: d.qualityScore >= 85 ? 'var(--green)' : d.qualityScore >= 70 ? 'var(--amber)' : 'var(--red)' }}>{d.qualityScore}</div>
            </div>
            <StatusPill tone={q.tone as never}>{q.label}</StatusPill>
          </div>
          {qWarn ? (
            <div className="flex items-center gap-2 rounded-lg border border-[var(--red)]/40 bg-[var(--red-soft)] px-3 py-2 text-[0.8rem] font-medium text-[var(--red)]">
              <Icon name="alert-triangle" size={14} className="shrink-0" />품질 보완이 필요합니다 — 라벨 누락·손상·저해상도·시각 동기 오류를 정리한 뒤 학습에 사용하세요.
            </div>
          ) : null}
          <div className="grid grid-cols-2 gap-1.5">
            <QRow label="라벨 누락률" value={`${d.quality.labelMissingRate}%`} warn={d.quality.labelMissingRate > 3} />
            <QRow label="중복 샘플" value={`${d.quality.duplicate}건`} warn={d.quality.duplicate > 20} />
            <QRow label="손상 파일" value={`${d.quality.corrupt}건`} warn={d.quality.corrupt > 5} />
            <QRow label="저해상도" value={`${d.quality.lowRes}건`} warn={d.quality.lowRes > 50} />
            <QRow label="영상 길이 이상" value={`${d.quality.videoLenAnomaly}건`} warn={d.quality.videoLenAnomaly > 5} />
            <QRow label="시계열 결측률" value={`${d.quality.tsMissingRate}%`} warn={d.quality.tsMissingRate > 3} />
            <QRow label="품질 코드 불량" value={`${d.quality.qualityCodeBad}건`} warn={d.quality.qualityCodeBad > 10} />
            <QRow label="시각 동기 오류" value={`${d.quality.timeSyncIssue}건`} warn={d.quality.timeSyncIssue > 10} />
            <QRow label="클래스 불균형 지수" value={`${d.quality.imbalance}:1`} warn={d.quality.imbalance > 20} />
            <QRow label="데이터 드리프트" value={`${d.quality.drift}%`} warn={d.quality.drift > 8} />
          </div>

          {/* 품질 이슈 조치 */}
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
            <div className="mb-2 text-[0.82rem] font-semibold">품질 이슈 조치</div>
            <div className="flex flex-wrap gap-1.5">
              <FixBtn icon="copy" label={`중복 제거${d.quality.duplicate > 0 ? ` (${d.quality.duplicate})` : ''}`} disabled={d.quality.duplicate === 0} onClick={() => { remediateQuality(d.id, 'dedup'); notify(`중복 샘플 ${d.quality.duplicate}건을 제거했습니다. (Mock)`); }} />
              <FixBtn icon="trash-2" label={`손상 파일 제외${d.quality.corrupt > 0 ? ` (${d.quality.corrupt})` : ''}`} disabled={d.quality.corrupt === 0} onClick={() => { remediateQuality(d.id, 'dropCorrupt'); notify(`손상 파일 ${d.quality.corrupt}건을 제외했습니다. (Mock)`); }} />
              <FixBtn icon="upload" label={`저해상도 재수집${d.quality.lowRes > 0 ? ` (${d.quality.lowRes})` : ''}`} disabled={d.quality.lowRes === 0} onClick={() => { remediateQuality(d.id, 'lowResRecollect'); notify('저해상도 샘플 재수집을 요청했습니다. (Mock)'); }} />
              <FixBtn icon="tags" label="라벨 누락 재검수" disabled={d.quality.labelMissingRate === 0} onClick={() => { remediateQuality(d.id, 'reReview'); notify('라벨 누락 샘플 재검수를 요청했습니다. (Mock)'); }} />
              <FixBtn icon="refresh-cw" label="품질 재검사" onClick={() => { remediateQuality(d.id, 'recheck'); notify('품질 재검사를 실행했습니다. (Mock)'); }} />
            </div>
            <p className="mt-2 flex items-center gap-1.5 text-[0.7rem] text-[var(--fg-subtle)]"><Icon name="info" size={11} className="shrink-0" />조치 시 해당 지표와 품질 점수가 갱신됩니다. 대규모 라벨 수정은 오탐 검토·라벨링에서 진행합니다.</p>
          </div>
        </div>
      ) : null}

      {/* 버전 이력 */}
      {tab === 'version' ? (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
          <div className="mb-2 text-[0.82rem] font-semibold">버전 이력</div>
          <ul className="grid gap-0.5">
            {d.versionHistory.map((v, i) => {
              const first = i === 0;
              return (
                <li key={v.version} className="flex gap-2.5">
                  <div className="flex flex-col items-center">
                    <span className={cn('mt-1 h-2 w-2 shrink-0 rounded-full', first ? 'bg-[var(--accent)]' : 'bg-[var(--fg-subtle)]')} />
                    {i < d.versionHistory.length - 1 ? <span className="w-px flex-1 bg-[var(--border)]" /> : null}
                  </div>
                  <div className="pb-3 text-[0.8rem]">
                    <div className="flex items-center gap-2">
                      <span className={cn('tnum font-semibold', first && 'text-[var(--accent)]')}>{v.version}</span>
                      <span className="tnum text-[0.72rem] text-[var(--fg-subtle)]">{v.date} · {v.by} · 샘플 {v.samples.toLocaleString('en-US')}</span>
                    </div>
                    <div className="mt-0.5 text-[0.78rem] text-[var(--fg-muted)]">{v.change}</div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      {/* 사용 모델 */}
      {tab === 'models' ? (
        d.usedModelsList.length ? (
          <div className="grid gap-2">
            {d.usedModelsList.map((m) => (
              <div key={m.id} className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
                <div>
                  <div className="flex items-center gap-2 text-[0.84rem] font-medium"><Icon name="brain-circuit" size={14} className="text-[var(--fg-muted)]" />{m.name} <span className="tnum text-[var(--fg-muted)]">{m.version}</span></div>
                  <div className="mt-0.5 text-[0.74rem] text-[var(--fg-muted)]">{m.stage} · {m.metric}</div>
                </div>
                <button onClick={() => { close(); navigate('model-registry'); }} className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] px-2 py-1 text-[0.74rem] font-medium hover:bg-[var(--surface-2)]">모델 상세로 이동 <Icon name="arrow-right" size={12} /></button>
              </div>
            ))}
          </div>
        ) : <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center text-[0.82rem] text-[var(--fg-muted)]">이 데이터셋으로 학습된 모델이 아직 없습니다.</div>
      ) : null}

      {/* 학습 작업 */}
      {tab === 'jobs' ? (
        d.jobs.length ? (
          <div className="grid gap-2">
            {d.jobs.map((j) => (
              <button key={j.id} onClick={() => { close(); openJob(j.id); }} className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-left hover:bg-[var(--surface-2)]">
                <div className="flex items-center justify-between gap-2">
                  <span className="tnum text-[0.84rem] font-medium">{j.name}</span>
                  <StatusPill tone={JOB_STATUS[j.status].tone as never}>{JOB_STATUS[j.status].label}</StatusPill>
                </div>
                <div className="mt-1 text-[0.74rem] text-[var(--fg-muted)]">{j.targetModel} · {j.modelType} · 단계 {JOB_STAGE[j.stage].label}</div>
                <div className="mt-2"><ProgressBar value={j.progress} tone={j.status === 'failed' ? 'red' : j.status === 'done' ? 'green' : 'accent'} /></div>
              </button>
            ))}
          </div>
        ) : <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center text-[0.82rem] text-[var(--fg-muted)]">이 데이터셋의 학습 작업이 없습니다.</div>
      ) : null}
    </Drawer>
  );
}
