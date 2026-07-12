/**
 * ============================================================================
 * 파일: src/modules/ai-models/datasets/components/SampleGallery.tsx
 * 목적: 데이터셋 샘플 미리보기 갤러리 (데이터셋 드로어의 "샘플" 탭)
 * 설명: 데이터셋의 실제 샘플을 썸네일 그리드로 보여준다. 이미지·영상은 목업 썸네일 +
 *       Bounding Box·클래스 라벨, 시계열은 파형 미리보기로 렌더링한다. 클래스·분할
 *       (학습/검증/테스트)로 필터하고, 샘플을 클릭하면 확대 + 메타데이터(클래스·분할·
 *       해상도·소스·라벨 상태·박스 좌표)를 보여준다. 실제 데이터가 없는 Mock 단계이므로
 *       썸네일은 결정적 목업이며, 실제 연결 시 객체 저장소 미리보기로 대체된다.
 * 주요 export: SampleGallery
 * ============================================================================
 */
import { useEffect, useMemo, useState } from 'react';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { BBoxEditor, type EditorShape, type ClassOpt } from '@/shared/ui/BBoxEditor';
import { useDatasetStore } from '../store';
import { genSamples, type Dataset, type DsSample } from '../mock';

const LABEL_TONES = ['red', 'amber', 'violet', 'blue', 'green'];

const SPLIT_LABEL: Record<DsSample['split'], { label: string; tone: string }> = {
  train: { label: '학습', tone: 'accent' },
  val: { label: '검증', tone: 'violet' },
  test: { label: '테스트', tone: 'blue' },
};

/** 시계열 파형 미리보기 (결정적 SVG) */
function Waveform({ seed, tone }: { seed: number; tone: string }) {
  const pts = Array.from({ length: 24 }, (_, i) => {
    const v = 50 + Math.sin((i + seed) * 0.6) * 22 + ((i * (seed + 3)) % 11) - 5;
    return `${(i / 23) * 100},${100 - Math.max(6, Math.min(94, v))}`;
  }).join(' ');
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full">
      <polyline points={pts} fill="none" stroke={`var(--${tone})`} strokeWidth={2.4} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** 단일 샘플 썸네일 */
function Thumb({ s, isTs, size = 'sm', active, onClick }: { s: DsSample; isTs: boolean; size?: 'sm' | 'lg'; active?: boolean; onClick?: () => void }) {
  const Wrapper: 'button' | 'div' = onClick ? 'button' : 'div';
  return (
    <Wrapper
      onClick={onClick}
      className={cn('group relative aspect-video w-full overflow-hidden rounded-lg border bg-[var(--surface-2)] text-left transition-all',
        active ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]/40' : 'border-[var(--border)]', onClick && 'hover:brightness-105')}
    >
      {isTs ? (
        <div className="absolute inset-0 bg-gradient-to-br from-[var(--surface-3)] to-[var(--surface)] p-1.5"><Waveform seed={s.id.length + s.cls.length} tone={s.tone} /></div>
      ) : (
        <div className="absolute inset-0" style={{ background: `linear-gradient(135deg, color-mix(in oklab, var(--${s.tone}) 22%, var(--surface-3)), var(--surface))` }} />
      )}

      {/* Bounding Box */}
      {s.hasBox && s.box ? (
        <div className="absolute" style={{ left: `${s.box.x}%`, top: `${s.box.y}%`, width: `${s.box.w}%`, height: `${s.box.h}%` }}>
          <div className="absolute inset-0 rounded-[2px]" style={{ boxShadow: `inset 0 0 0 1.5px var(--${s.tone})`, background: `color-mix(in oklab, var(--${s.tone}) 12%, transparent)` }} />
          {size === 'lg' ? <span className="absolute -top-4 left-0 rounded bg-black/70 px-1 text-[0.58rem] font-bold text-white">{s.cls}</span> : null}
        </div>
      ) : null}

      {/* 상단 분할 배지 + 미라벨 표시 */}
      <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-1 p-1">
        <span className="rounded px-1 py-0.5 text-[0.54rem] font-bold text-white" style={{ background: `color-mix(in oklab, var(--${SPLIT_LABEL[s.split].tone}) 85%, black)` }}>{SPLIT_LABEL[s.split].label}</span>
        {!s.labeled ? <span className="rounded bg-black/55 px-1 py-0.5 text-[0.52rem] font-bold text-[var(--amber)] backdrop-blur-sm">미라벨</span> : null}
      </div>

      {/* 하단 클래스 라벨 */}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent px-1.5 py-1">
        <span className="truncate text-[0.6rem] font-semibold text-white">{s.cls}</span>
      </div>
    </Wrapper>
  );
}

export function SampleGallery({ d }: { d: Dataset }) {
  const isTs = d.dataType === 'timeseries' || d.dataType === 'event';
  const all = useMemo(() => genSamples(d, 24), [d]);
  const [cls, setCls] = useState('all');
  const [split, setSplit] = useState<'all' | DsSample['split']>('all');
  const [sel, setSel] = useState<string | null>(null);
  const [labeling, setLabeling] = useState(false);
  const [labelShapes, setLabelShapes] = useState<EditorShape[]>([]);
  const [labeledIds, setLabeledIds] = useState<Set<string>>(new Set());
  const notify = useDatasetStore((s) => s.notify);

  const classes = useMemo(() => [...new Set(all.map((s) => s.cls))], [all]);
  // 라벨링용 클래스(정상 제외) → 편집기 옵션
  const editorClasses = useMemo<ClassOpt[]>(
    () => classes.filter((c) => c !== '정상' && c !== 'normal').map((c, i) => ({ value: c, label: c, tone: LABEL_TONES[i % LABEL_TONES.length] })),
    [classes],
  );
  const filtered = all.filter((s) => (cls === 'all' || s.cls === cls) && (split === 'all' || s.split === split));
  const selected = sel ? all.find((s) => s.id === sel) : null;
  const isLabeled = (s: DsSample) => s.labeled || labeledIds.has(s.id);
  const sel2 = 'h-8 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 text-[0.76rem] font-medium focus:outline-none';

  // 선택 샘플 변경 시 라벨링 초기화 (기존 박스 있으면 편집기에 반영)
  useEffect(() => {
    setLabeling(false);
    setLabelShapes(selected?.box ? [{ id: `${selected.id}-S0`, kind: 'box', cls: selected.cls, x: selected.box.x, y: selected.box.y, w: selected.box.w, h: selected.box.h }] : []);
  }, [sel]); // eslint-disable-line react-hooks/exhaustive-deps

  if (d.samples === 0) {
    return <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center text-[0.82rem] text-[var(--fg-muted)]">아직 반입된 샘플이 없습니다. 데이터 업로드·수집으로 데이터를 반입하세요.</div>;
  }

  return (
    <div className="grid gap-3">
      {/* 필터 */}
      <div className="flex flex-wrap items-center gap-1.5">
        <select value={cls} onChange={(e) => setCls(e.target.value)} className={sel2}>
          <option value="all">전체 클래스</option>
          {classes.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={split} onChange={(e) => setSplit(e.target.value as never)} className={sel2}>
          <option value="all">전체 분할</option>
          <option value="train">학습</option>
          <option value="val">검증</option>
          <option value="test">테스트</option>
        </select>
        <span className="tnum ml-auto text-[0.74rem] text-[var(--fg-subtle)]">미리보기 {filtered.length} / 전체 {d.samples.toLocaleString('en-US')} 샘플</span>
      </div>

      {/* 선택 샘플 상세 / 라벨링 */}
      {selected ? (
        <div className="grid gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
          <div className="flex items-center justify-between">
            <span className="tnum flex items-center gap-2 text-[0.8rem] font-semibold">{selected.id}{labeling ? <span className="rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[0.66rem] font-medium text-[var(--accent)]">라벨링 중</span> : null}</span>
            <button onClick={() => setSel(null)} className="grid h-6 w-6 place-items-center rounded-md text-[var(--fg-muted)] hover:bg-[var(--surface-2)]"><Icon name="x" size={14} /></button>
          </div>

          {labeling && !isTs ? (
            <>
              <BBoxEditor shapes={labelShapes} classes={editorClasses} defaultClass={editorClasses[0]?.value ?? selected.cls} onChange={setLabelShapes} imageTone={selected.tone} />
              <div className="flex items-center justify-end gap-2">
                <button onClick={() => setLabeling(false)} className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-[0.8rem] font-medium hover:bg-[var(--surface-2)]">취소</button>
                <button onClick={() => { setLabeledIds((p) => new Set(p).add(selected.id)); setLabeling(false); const poly = labelShapes.filter((s) => s.kind === 'polygon').length; notify(`${selected.id} 라벨 저장 — 도형 ${labelShapes.length}개${poly ? ` (폴리곤 ${poly})` : ''}. (Mock)`); }} className="rounded-lg px-3 py-1.5 text-[0.8rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>라벨 저장</button>
              </div>
            </>
          ) : (
            <>
              <div className="mx-auto w-full max-w-[360px]"><Thumb s={selected} isTs={isTs} size="lg" /></div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[0.76rem]">
                <span className="flex justify-between"><span className="text-[var(--fg-subtle)]">클래스</span><b className="font-semibold">{selected.cls}</b></span>
                <span className="flex justify-between"><span className="text-[var(--fg-subtle)]">분할</span><b className="font-semibold" style={{ color: `var(--${SPLIT_LABEL[selected.split].tone})` }}>{SPLIT_LABEL[selected.split].label}</b></span>
                <span className="flex justify-between"><span className="text-[var(--fg-subtle)]">{isTs ? '샘플링' : '해상도'}</span><b className="tnum font-semibold">{isTs ? d.composition.kind === 'timeseries' ? d.composition.samplingPeriod : '—' : selected.resolution}</b></span>
                <span className="flex justify-between"><span className="text-[var(--fg-subtle)]">소스</span><b className="font-semibold">{selected.source}</b></span>
                <span className="flex justify-between"><span className="text-[var(--fg-subtle)]">라벨 상태</span><b className="font-semibold" style={{ color: isLabeled(selected) ? 'var(--green)' : 'var(--amber)' }}>{isLabeled(selected) ? '라벨 확정' : '미라벨'}</b></span>
                {selected.box ? <span className="flex justify-between"><span className="text-[var(--fg-subtle)]">박스</span><b className="tnum font-semibold">x{selected.box.x} y{selected.box.y} {selected.box.w}×{selected.box.h}</b></span> : null}
              </div>
              {!isTs ? (
                <button onClick={() => setLabeling(true)} className="inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-[0.8rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>
                  <Icon name="pencil" size={13} />{isLabeled(selected) ? '라벨 수정' : '수동 라벨링'}
                </button>
              ) : (
                <div className="rounded-lg bg-[var(--surface-2)] px-3 py-2 text-[0.72rem] text-[var(--fg-muted)]">시계열 샘플은 구간 라벨링 도구로 처리합니다 (Bounding Box 미해당).</div>
              )}
            </>
          )}
        </div>
      ) : null}

      {/* 썸네일 그리드 */}
      {filtered.length === 0 ? (
        <div className="py-8 text-center text-[0.82rem] text-[var(--fg-muted)]">조건에 해당하는 샘플이 없습니다.</div>
      ) : (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {filtered.map((s) => <Thumb key={s.id} s={labeledIds.has(s.id) ? { ...s, labeled: true } : s} isTs={isTs} active={s.id === sel} onClick={() => setSel(s.id === sel ? null : s.id)} />)}
        </div>
      )}
      <p className="flex items-center gap-1.5 text-[0.7rem] text-[var(--fg-subtle)]"><Icon name="info" size={11} className="shrink-0" />Mock 단계에서는 라벨이 세션에만 저장됩니다. 실제 연결 시 객체 저장소·라벨 저장 API로 대체됩니다.</p>
    </div>
  );
}
