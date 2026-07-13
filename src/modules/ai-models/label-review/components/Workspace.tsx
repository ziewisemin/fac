/**
 * ============================================================================
 * 파일: src/modules/ai-models/label-review/components/Workspace.tsx
 * 목적: 검토 워크스페이스 (3영역: 검토 큐 · 이미지/영상 뷰어 · 라벨 편집)
 * 설명:
 *   - LEFT: 검토 큐 목록(현재 항목 강조) + 이전/다음 이동 + 필터 + 일괄 선택.
 *   - CENTER: 이미지/영상 뷰어(그라데이션 목업 + Bounding Box + ROI). 원본/AI 판정
 *     토글, 박스 on/off, 클래스 라벨 오버레이, 신뢰도, 확대·축소, 영상 프레임 슬라이더.
 *   - RIGHT: AI 판정 vs 실제 판정 비교, 클래스 선택, 라벨 추가/삭제·Bounding Box 수정,
 *     검토 사유·메모, 검토 완료 / 재학습 후보 등록.
 *   - 1클릭 라벨링: 정상/오탐/미탐/승인/보류 빠른 버튼 + 단축키(1·2·3·A·H·→·←)를
 *     window keydown으로 구현한다. 검토 완료 시 items 상태를 갱신하고 다음 항목으로 이동.
 * 주요 export: Workspace
 * ============================================================================
 */
import { useEffect, useMemo, useState } from 'react';
import { Modal } from '@/shared/ui/Modal';
import { Icon } from '@/shared/ui/Icon';
import { StatusPill } from '@/shared/ui/StatusPill';
import { BBoxEditor, shapeBBox, type EditorShape } from '@/shared/ui/BBoxEditor';
import { cn } from '@/shared/utils/cn';
import { useReviewStore } from '../store';
import {
  CLASS, CLASS_ORDER, KIND, MODEL, REVIEW_STATUS, OPEN_STATUS, FP_CAUSE, WS_FILTER_LABEL, matchWsFilter,
  type ReviewItem, type DetClass, type Box, type FpCause,
} from '../mock';
import { KindChip, ClassChip, Thumb } from './bits';

/* ── 이미지/영상 뷰어 (FeedTile 기법 재사용) ─────────────────────────────── */
function Viewer({ item, boxes, showBoxes, showLabels, mode, zoom, fill }: {
  item: ReviewItem; boxes: Box[]; showBoxes: boolean; showLabels: boolean; mode: 'raw' | 'ai'; zoom: number; fill?: boolean;
}) {
  const overlayOn = showBoxes && mode === 'ai';
  return (
    <div className={cn('relative w-full overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface-2)]', fill ? 'aspect-video lg:aspect-auto lg:h-full' : 'aspect-video')}>
      <div className="absolute inset-0 origin-center transition-transform" style={{ transform: `scale(${zoom})` }}>
        <div className="absolute inset-0 bg-gradient-to-br" style={{ background: `linear-gradient(135deg, var(--${item.thumbnailTone}-soft), var(--surface-3) 70%, var(--surface))` }} />
        {/* ROI */}
        {overlayOn && item.roi ? (
          <div className="absolute rounded-md border-2 border-dashed" style={{ left: `${item.roi.x}%`, top: `${item.roi.y}%`, width: `${item.roi.w}%`, height: `${item.roi.h}%`, borderColor: 'var(--blue)', background: 'color-mix(in oklab, var(--blue) 6%, transparent)' }}>
            {showLabels ? <span className="absolute -top-5 left-0 rounded bg-black/65 px-1 py-0.5 text-[0.6rem] font-semibold text-white">{item.roi.label}</span> : null}
          </div>
        ) : null}
        {/* 폴리곤(세그멘테이션) 오버레이 */}
        {overlayOn && boxes.some((b) => b.points && b.points.length >= 3) ? (
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full">
            {boxes.filter((b) => b.points && b.points.length >= 3).map((b, i) => (
              <polygon key={i} points={b.points!.map((p) => `${p.x},${p.y}`).join(' ')} fill={`color-mix(in oklab, var(--${CLASS[b.cls].tone}) 18%, transparent)`} stroke={`var(--${CLASS[b.cls].tone})`} strokeWidth={1.5} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
            ))}
          </svg>
        ) : null}
        {overlayOn && showLabels ? boxes.filter((b) => b.points && b.points.length >= 3).map((b, i) => (
          <span key={`pl-${i}`} className="pointer-events-none absolute whitespace-nowrap rounded bg-black/70 px-1 py-0.5 text-[0.6rem] font-bold text-white" style={{ left: `${b.x}%`, top: `calc(${b.y}% - 15px)` }}>{CLASS[b.cls].label} · 폴리곤</span>
        )) : null}

        {/* 감지 박스 + 코너 브래킷 (폴리곤 제외) */}
        {overlayOn && boxes.map((b, i) => {
          if (b.points && b.points.length >= 3) return null;
          const bt = CLASS[b.cls].tone;
          return (
            <div key={i} className="absolute" style={{ left: `${b.x}%`, top: `${b.y}%`, width: `${b.w}%`, height: `${b.h}%` }}>
              <div className="absolute inset-0 rounded-[3px]" style={{ background: `color-mix(in oklab, var(--${bt}) 18%, transparent)`, boxShadow: `0 0 10px var(--${bt}), inset 0 0 0 1.5px var(--${bt})` }} />
              <span className="absolute -left-0.5 -top-0.5 h-2.5 w-2.5 rounded-tl-[3px] border-l-2 border-t-2" style={{ borderColor: `var(--${bt})` }} />
              <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-tr-[3px] border-r-2 border-t-2" style={{ borderColor: `var(--${bt})` }} />
              <span className="absolute -bottom-0.5 -left-0.5 h-2.5 w-2.5 rounded-bl-[3px] border-b-2 border-l-2" style={{ borderColor: `var(--${bt})` }} />
              <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-br-[3px] border-b-2 border-r-2" style={{ borderColor: `var(--${bt})` }} />
              {showLabels ? <span className="absolute -top-5 left-0 whitespace-nowrap rounded bg-black/70 px-1 py-0.5 text-[0.6rem] font-bold text-white">{CLASS[b.cls].label} {b.confidence}%</span> : null}
            </div>
          );
        })}
      </div>

      {/* 상단 상태 */}
      <div className="absolute inset-x-0 top-0 flex items-center justify-between p-2">
        <span className="inline-flex items-center gap-1 rounded bg-black/55 px-1.5 py-0.5 text-[0.6rem] font-bold text-white backdrop-blur-sm">
          {item.media === 'video' ? <><Icon name="play" size={10} />CLIP</> : <><Icon name="camera" size={10} />IMG</>}
        </span>
        <span className="rounded bg-black/55 px-1.5 py-0.5 text-[0.6rem] font-semibold text-white backdrop-blur-sm">{mode === 'raw' ? '원본' : 'AI 판정'}</span>
      </div>
      {/* 하단 카메라 정보 */}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent p-2">
        <div className="flex items-center justify-between">
          <span className="tnum text-[0.62rem] font-semibold text-white">{item.camera}</span>
          <span className="text-[0.6rem] text-white/80">{item.equip} · {item.line}</span>
        </div>
      </div>
    </div>
  );
}

/* ── 우측 라벨 편집: 클래스 선택 그리드 ─────────────────────────────────── */
function ClassPicker({ value, onPick }: { value: DetClass; onPick: (c: DetClass) => void }) {
  return (
    <div className="grid grid-cols-3 gap-1.5">
      {CLASS_ORDER.map((c) => (
        <button
          key={c}
          onClick={() => onPick(c)}
          className={cn(
            'rounded-lg border px-2 py-1.5 text-[0.74rem] font-medium transition-colors',
            value === c ? 'border-transparent text-[var(--accent-fg)]' : 'border-[var(--border)] hover:bg-[var(--surface-2)]',
          )}
          style={value === c ? { background: 'var(--accent)' } : undefined}
        >
          {CLASS[c].label}
        </button>
      ))}
    </div>
  );
}

/* ── 메인 워크스페이스 ───────────────────────────────────────────────────── */
export function Workspace() {
  const workspaceId = useReviewStore((s) => s.workspaceId);
  const items = useReviewStore((s) => s.data.items);
  const openWorkspace = useReviewStore((s) => s.openWorkspace);
  const close = useReviewStore((s) => s.closeWorkspace);
  const notify = useReviewStore((s) => s.notify);
  const updateItem = useReviewStore((s) => s.updateItem);
  const completeReview = useReviewStore((s) => s.completeReview);
  const openRetrain = useReviewStore((s) => s.openRetrain);
  const selected = useReviewStore((s) => s.selected);
  const toggleSelect = useReviewStore((s) => s.toggleSelect);
  const wsFilter = useReviewStore((s) => s.wsFilter);
  const clearWsFilter = useReviewStore((s) => s.clearWsFilter);

  const [onlyOpen, setOnlyOpen] = useState(true);
  const [workerClass, setWorkerClass] = useState<DetClass>('normal');
  const [fpCause, setFpCauseLocal] = useState<FpCause | undefined>(undefined);
  const [reason, setReason] = useState('');
  const [memo, setMemo] = useState('');
  const [showBoxes, setShowBoxes] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [mode, setMode] = useState<'raw' | 'ai'>('ai');
  const [zoom, setZoom] = useState(1);
  const [frame, setFrame] = useState(30);
  const [labelEdit, setLabelEdit] = useState(false);
  const [editShapes, setEditShapes] = useState<EditorShape[]>([]);

  // 라벨링용 클래스 목록 (정상 제외 — 정상은 박스 없음)
  const editorClasses = useMemo(
    () => CLASS_ORDER.filter((c) => c !== 'normal').map((c) => ({ value: c, label: CLASS[c].label, tone: CLASS[c].tone })),
    [],
  );

  const item = useMemo(() => items.find((i) => i.id === workspaceId) ?? null, [items, workspaceId]);
  // 반복 오탐 분석 그룹 필터가 있으면 그 그룹 전체(상태 무관)를 큐로, 없으면 미검토/전체 필터.
  const navList = useMemo(() => (
    wsFilter ? items.filter((i) => matchWsFilter(i, wsFilter))
      : onlyOpen ? items.filter((i) => OPEN_STATUS.includes(i.status)) : items
  ), [items, onlyOpen, wsFilter]);
  const idx = navList.findIndex((i) => i.id === workspaceId);

  // 항목 전환 시 로컬 편집 상태 초기화
  useEffect(() => {
    if (!item) return;
    setWorkerClass(item.workerVerdict ?? item.classLabel);
    setFpCauseLocal(item.fpCause);
    setReason(item.reason ?? '');
    setMemo(item.memo ?? '');
    setEditShapes(item.boxes.map((b, i) => (
      b.points && b.points.length >= 3
        ? { id: `${item.id}-S${i}`, kind: 'polygon' as const, cls: b.cls, points: b.points, confidence: b.confidence }
        : { id: `${item.id}-S${i}`, kind: 'box' as const, cls: b.cls, x: b.x, y: b.y, w: b.w, h: b.h, confidence: b.confidence }
    )));
    setLabelEdit(false);
    setShowBoxes(true); setShowLabels(true); setMode('ai'); setZoom(1); setFrame(30);
  }, [workspaceId, item]);

  const go = (delta: number) => {
    if (navList.length === 0) return;
    const base = idx < 0 ? 0 : idx;
    const next = navList[(base + delta + navList.length) % navList.length];
    if (next) openWorkspace(next.id);
  };
  const goNextAfterAction = () => {
    const remaining = navList.filter((i) => i.id !== workspaceId);
    if (remaining.length === 0) { close(); return; }
    const next = navList[(Math.max(0, idx) + 1) % navList.length];
    if (next && next.id !== workspaceId) openWorkspace(next.id);
    else if (remaining[0]) openWorkspace(remaining[0].id);
  };

  const quickComplete = (cls: DetClass, r: string, msg: string) => {
    if (!item) return;
    completeReview(item.id, cls, r);
    notify(msg);
    goNextAfterAction();
  };

  // 1클릭 라벨링 / 단축키 액션
  const actNormal = () => item && quickComplete('normal', '정상 확정', `${item.id} 정상 확정 · 검토 완료`);
  const actFp = () => item && quickComplete('normal', 'AI 오탐 확정 (실제 정상)', `${item.id} 오탐 확정 · 검토 완료`);
  const actFn = () => item && quickComplete(item.classLabel, `미탐 확정 — 실제 ${CLASS[item.classLabel].label}`, `${item.id} 미탐 확정 · 검토 완료`);
  const actApprove = () => item && quickComplete(item.aiVerdict, 'AI 판정 승인', `${item.id} AI 판정 승인 · 검토 완료`);
  const actHold = () => { if (!item) return; updateItem(item.id, { status: 'hold' }); notify(`${item.id} 보류 처리`); };

  // window keydown 단축키 (입력 필드 포커스 시 제외)
  useEffect(() => {
    if (!workspaceId) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
      switch (e.key) {
        case '1': e.preventDefault(); actNormal(); break;
        case '2': e.preventDefault(); actFp(); break;
        case '3': e.preventDefault(); actFn(); break;
        case 'a': case 'A': e.preventDefault(); actApprove(); break;
        case 'h': case 'H': e.preventDefault(); actHold(); break;
        case 'ArrowRight': e.preventDefault(); go(1); break;
        case 'ArrowLeft': e.preventDefault(); go(-1); break;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceId, item, navList, idx]);

  if (!workspaceId || !item) return null;

  // 오탐 원인 태깅 노출 조건: 오탐/불일치이거나, 실제 판정을 정상으로 수정(=오탐 확정)한 경우
  const showFpCause = item.kind === 'fp' || item.kind === 'mismatch' || (workerClass === 'normal' && item.aiVerdict !== 'normal');

  // 편집한 도형(박스/폴리곤)을 항목 Box[]로 변환해 저장 (폴리곤은 경계상자 + points)
  const persistBoxes = () => {
    const boxes: Box[] = editShapes.map((s) => {
      const bb = shapeBBox(s);
      const base = { label: CLASS[s.cls as DetClass]?.label ?? s.cls, cls: s.cls as DetClass, x: bb.x, y: bb.y, w: bb.w, h: bb.h, confidence: s.confidence ?? 100 };
      return s.kind === 'polygon' ? { ...base, points: s.points } : base;
    });
    updateItem(item.id, { boxes });
  };

  const polyCount = editShapes.filter((s) => s.kind === 'polygon').length;
  const submit = () => {
    persistBoxes();
    completeReview(item.id, workerClass, reason || undefined, memo || undefined, showFpCause ? fpCause : undefined);
    notify(`${item.id} 검토 완료 · 실제 클래스 ${CLASS[workerClass].label} · 도형 ${editShapes.length}개${polyCount ? ` (폴리곤 ${polyCount})` : ''}`);
    goNextAfterAction();
  };
  const registerRetrain = () => {
    updateItem(item.id, { retrainCandidate: true });
    openRetrain('retrain', [item.id]);
  };

  const kbd = 'inline-flex h-4 min-w-4 items-center justify-center rounded border border-[var(--border)] bg-[var(--surface-2)] px-1 text-[0.6rem] font-bold text-[var(--fg-muted)]';
  const quickBtn = 'inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-[0.78rem] font-semibold hover:bg-[var(--surface-2)]';
  const toggleBtn = (on: boolean) => cn('inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[0.72rem] font-medium', on ? 'border-[var(--accent)] text-[var(--accent)]' : 'border-[var(--border)] text-[var(--fg-muted)] hover:bg-[var(--surface-2)]');

  return (
    <Modal
      open onClose={close} widthClass="w-[1500px]" bodyMaxHeight="88vh"
      title={
        <span className="flex items-center gap-2">
          <Icon name="scan-search" size={16} />
          검토 워크스페이스
          <span className="tnum font-medium text-[var(--fg-muted)]">{item.id}</span>
          <KindChip kind={item.kind} />
        </span>
      }
    >
      {/* 모달 높이를 중앙 영상 기준으로 고정하고, 좌·우 컬럼은 각자 내부 스크롤한다(lg+). */}
      <div className="grid gap-3 lg:h-[74vh] lg:max-h-[780px] lg:grid-cols-[240px_1fr_320px]">
        {/* ── LEFT: 검토 큐 목록 ── */}
        <div className="flex min-h-0 flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[0.78rem] font-semibold text-[var(--fg-muted)]">검토 큐 <span className="tnum">{navList.length}</span></span>
            {wsFilter ? (
              <button onClick={clearWsFilter} className="inline-flex items-center gap-1 rounded-md bg-[var(--accent-soft)] px-2 py-1 text-[0.72rem] font-medium text-[var(--accent)] hover:opacity-90" title="필터 해제">
                {WS_FILTER_LABEL[wsFilter.by]}{wsFilter.value ? `: ${wsFilter.value}` : ''}<Icon name="x" size={12} />
              </button>
            ) : (
              <select value={onlyOpen ? 'open' : 'all'} onChange={(e) => setOnlyOpen(e.target.value === 'open')} className="h-7 rounded-md border border-[var(--border)] bg-[var(--surface)] px-1.5 text-[0.72rem] font-medium">
                <option value="open">미검토</option>
                <option value="all">전체</option>
              </select>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <button onClick={() => go(-1)} className="flex-1 rounded-md border border-[var(--border)] px-2 py-1 text-[0.74rem] font-medium hover:bg-[var(--surface-2)]">← 이전</button>
            <button onClick={() => go(1)} className="flex-1 rounded-md border border-[var(--border)] px-2 py-1 text-[0.74rem] font-medium hover:bg-[var(--surface-2)]">다음 →</button>
          </div>
          <div className="min-h-0 flex-1 space-y-1 overflow-y-auto pr-0.5 max-lg:max-h-[64vh]">
            {navList.map((n) => (
              <button
                key={n.id}
                onClick={() => openWorkspace(n.id)}
                className={cn('flex w-full items-center gap-2 rounded-lg border px-2 py-1.5 text-left transition-colors', n.id === workspaceId ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : 'border-[var(--border)] hover:bg-[var(--surface-2)]')}
              >
                <input
                  type="checkbox"
                  checked={selected.includes(n.id)}
                  onChange={() => toggleSelect(n.id)}
                  onClick={(e) => e.stopPropagation()}
                  className="h-3.5 w-3.5 shrink-0 cursor-pointer accent-[var(--accent)]"
                  aria-label={`${n.id} 선택`}
                />
                <Thumb tone={n.thumbnailTone} box={n.boxes[0]} media={n.media} className="h-7 w-11 shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1">
                    <span className="tnum truncate text-[0.72rem] font-semibold">{n.id}</span>
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="text-[0.64rem] text-[var(--fg-muted)]">{KIND[n.kind].label}</span>
                    <span className="text-[0.64rem] text-[var(--fg-subtle)]">· {REVIEW_STATUS[n.status].label}</span>
                  </span>
                </span>
              </button>
            ))}
            {navList.length === 0 ? <div className="py-6 text-center text-[0.76rem] text-[var(--fg-muted)]">항목이 없습니다.</div> : null}
          </div>
        </div>

        {/* ── CENTER: 이미지/영상 뷰어 ── */}
        <div className="flex min-h-0 min-w-0 flex-col gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="inline-flex overflow-hidden rounded-md border border-[var(--border)]">
              <button onClick={() => setMode('raw')} className={cn('px-2.5 py-1 text-[0.74rem] font-medium', mode === 'raw' ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'hover:bg-[var(--surface-2)]')}>원본</button>
              <button onClick={() => setMode('ai')} className={cn('px-2.5 py-1 text-[0.74rem] font-medium', mode === 'ai' ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'hover:bg-[var(--surface-2)]')}>AI 판정</button>
            </div>
            <button onClick={() => setShowBoxes((v) => !v)} disabled={labelEdit} className={cn(toggleBtn(showBoxes), labelEdit && 'opacity-40')}><Icon name="square-dashed" size={12} />박스</button>
            <button onClick={() => setShowLabels((v) => !v)} disabled={labelEdit} className={cn(toggleBtn(showLabels), labelEdit && 'opacity-40')}><Icon name="tags" size={12} />라벨</button>
            <button onClick={() => setLabelEdit((v) => !v)} className={toggleBtn(labelEdit)}><Icon name="pencil" size={12} />라벨 편집</button>
            <div className="ml-auto inline-flex items-center gap-1">
              <button onClick={() => setZoom((z) => Math.max(1, Math.round((z - 0.2) * 10) / 10))} className="grid h-7 w-7 place-items-center rounded-md border border-[var(--border)] hover:bg-[var(--surface-2)]" aria-label="축소"><Icon name="minus" size={13} /></button>
              <span className="tnum w-10 text-center text-[0.72rem] text-[var(--fg-muted)]">{Math.round(zoom * 100)}%</span>
              <button onClick={() => setZoom((z) => Math.min(2.5, Math.round((z + 0.2) * 10) / 10))} className="grid h-7 w-7 place-items-center rounded-md border border-[var(--border)] hover:bg-[var(--surface-2)]" aria-label="확대"><Icon name="plus" size={13} /></button>
            </div>
          </div>

          <div className="min-h-0 lg:flex-1">
            {labelEdit ? (
              <BBoxEditor fill shapes={editShapes} classes={editorClasses} defaultClass={workerClass !== 'normal' ? workerClass : 'scratch'} onChange={setEditShapes} imageTone={item.thumbnailTone} />
            ) : (
              <Viewer fill item={item} boxes={item.boxes} showBoxes={showBoxes} showLabels={showLabels} mode={mode} zoom={zoom} />
            )}
          </div>

          {/* 영상 프레임 이동 (video kind) */}
          {item.media === 'video' ? (
            <div className="flex items-center gap-2 rounded-lg border border-[var(--border)] px-3 py-2">
              <Icon name="play" size={13} className="text-[var(--fg-muted)]" />
              <input type="range" min={0} max={100} value={frame} onChange={(e) => setFrame(Number(e.target.value))} className="flex-1 accent-[var(--accent)]" aria-label="영상 프레임" />
              <span className="tnum w-16 text-right text-[0.72rem] text-[var(--fg-muted)]">프레임 {frame}%</span>
            </div>
          ) : null}

          {/* 1클릭 라벨링 바 */}
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <button onClick={actNormal} className={quickBtn} style={{ color: 'var(--green)' }}><Icon name="check-circle" size={13} />정상</button>
              <button onClick={actFp} className={quickBtn} style={{ color: 'var(--amber)' }}><Icon name="thumbs-down" size={13} />오탐</button>
              <button onClick={actFn} className={quickBtn} style={{ color: 'var(--red)' }}><Icon name="alert-triangle" size={13} />미탐</button>
              <button onClick={actApprove} className={quickBtn}><Icon name="thumbs-up" size={13} />승인</button>
              <button onClick={actHold} className={quickBtn}><Icon name="pause" size={13} />보류</button>
              <div className="ml-auto flex items-center gap-1.5">
                <button onClick={() => go(-1)} className={quickBtn}><Icon name="chevron-right" size={13} className="rotate-180" />이전</button>
                <button onClick={() => go(1)} className={quickBtn}>다음<Icon name="chevron-right" size={13} /></button>
              </div>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.68rem] text-[var(--fg-subtle)]">
              <span className="font-semibold text-[var(--fg-muted)]">단축키</span>
              <span className="inline-flex items-center gap-1"><span className={kbd}>1</span>정상</span>
              <span className="inline-flex items-center gap-1"><span className={kbd}>2</span>오탐</span>
              <span className="inline-flex items-center gap-1"><span className={kbd}>3</span>미탐</span>
              <span className="inline-flex items-center gap-1"><span className={kbd}>A</span>승인</span>
              <span className="inline-flex items-center gap-1"><span className={kbd}>H</span>보류</span>
              <span className="inline-flex items-center gap-1"><span className={kbd}>→</span>다음</span>
              <span className="inline-flex items-center gap-1"><span className={kbd}>←</span>이전</span>
            </div>
          </div>
        </div>

        {/* ── RIGHT: 판정 비교 + 라벨 편집 (설정 스크롤 + 하단 버튼 고정) ── */}
        <div className="flex min-h-0 min-w-0 flex-col">
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-1 max-lg:overflow-visible">
          {/* AI vs 실제 비교 */}
          <div className="rounded-xl border border-[var(--border)] p-3">
            <div className="mb-2 text-[0.78rem] font-semibold">AI 판정 vs 실제 판정</div>
            <div className="grid grid-cols-2 gap-2 text-center">
              <div className="rounded-lg bg-[var(--surface-2)] p-2">
                <div className="text-[0.68rem] text-[var(--fg-muted)]">AI 판정</div>
                <div className="mt-1 flex flex-col items-center gap-1">
                  <ClassChip cls={item.aiVerdict} />
                  <span className="tnum text-[0.72rem] text-[var(--fg-subtle)]">신뢰도 {item.aiConfidence}%</span>
                </div>
              </div>
              <div className="rounded-lg bg-[var(--accent-soft)] p-2">
                <div className="text-[0.68rem] text-[var(--fg-muted)]">실제 판정</div>
                <div className="mt-1 flex flex-col items-center gap-1">
                  <ClassChip cls={workerClass} />
                  <span className="text-[0.72rem] text-[var(--fg-subtle)]">{workerClass === item.aiVerdict ? '판정 일치' : '수정됨'}</span>
                </div>
              </div>
            </div>
            <div className="mt-2 flex items-center justify-between text-[0.72rem] text-[var(--fg-muted)]">
              <span>모델 {MODEL[item.modelKey].version}</span>
              <StatusPill tone={REVIEW_STATUS[item.status].tone as never}>{REVIEW_STATUS[item.status].label}</StatusPill>
            </div>
          </div>

          {/* 클래스 선택 */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-[0.78rem] font-semibold">실제 클래스 선택</span>
              <button onClick={() => { setWorkerClass(item.aiVerdict); notify('AI 제안 라벨 적용'); }} className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] px-2 py-0.5 text-[0.7rem] font-medium hover:bg-[var(--surface-2)]"><Icon name="sparkles" size={11} />AI 제안 적용</button>
            </div>
            <ClassPicker value={workerClass} onPick={setWorkerClass} />
          </div>

          {/* 오탐 원인 태깅 (표적 재학습용) */}
          {showFpCause ? (
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[0.78rem] font-semibold">오탐 원인</span>
                <span className="text-[0.68rem] text-[var(--fg-subtle)]">표적 재학습 근거</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {(Object.keys(FP_CAUSE) as FpCause[]).map((c) => {
                  const on = fpCause === c;
                  return (
                    <button key={c} onClick={() => setFpCauseLocal(on ? undefined : c)} title={FP_CAUSE[c].hint}
                      className={cn('rounded-md border px-2 py-1 text-[0.7rem] font-medium transition-colors', on ? '' : 'border-[var(--border)] text-[var(--fg-muted)] hover:bg-[var(--surface-2)]')}
                      style={on ? { borderColor: `var(--${FP_CAUSE[c].tone})`, color: `var(--${FP_CAUSE[c].tone})`, background: `var(--${FP_CAUSE[c].tone}-soft)` } : undefined}>
                      {FP_CAUSE[c].label}
                    </button>
                  );
                })}
              </div>
              {fpCause ? <p className="mt-1 text-[0.68rem] text-[var(--fg-subtle)]">→ 재학습 방향: {FP_CAUSE[fpCause].fix}</p> : null}
            </div>
          ) : null}

          {/* 라벨 도형 (박스 · 폴리곤) */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-[0.78rem] font-semibold">라벨 도형 <span className="tnum text-[var(--fg-subtle)]">{editShapes.length}</span></span>
              <button onClick={() => setLabelEdit((v) => !v)} className={cn('inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[0.7rem] font-medium', labelEdit ? 'border-[var(--accent)] text-[var(--accent)]' : 'border-[var(--border)] hover:bg-[var(--surface-2)]')}>
                <Icon name="pencil" size={11} />{labelEdit ? '편집 종료' : '라벨 편집'}
              </button>
            </div>
            {labelEdit ? (
              <div className="rounded-lg border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-2.5 py-2 text-[0.72rem] text-[var(--fg-muted)]">
                중앙 캔버스에서 <b>박스</b>(드래그) 또는 <b>폴리곤</b>(형태 주변 클릭)으로 라벨을 그리고, 도형을 클릭해 이동·리사이즈·클래스 지정·삭제할 수 있습니다.
              </div>
            ) : editShapes.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[var(--border)] py-3 text-center text-[0.72rem] text-[var(--fg-muted)]">감지 도형 없음 (정상 판정) · 라벨 편집으로 추가</div>
            ) : (
              <div className="space-y-1">
                {editShapes.map((s) => (
                  <div key={s.id} className="flex items-center gap-1.5 rounded-lg border border-[var(--border)] px-2 py-1.5 text-[0.72rem]">
                    <ClassChip cls={s.cls as DetClass} />
                    <span className="rounded bg-[var(--surface-2)] px-1 py-0.5 text-[0.64rem] font-medium text-[var(--fg-muted)]">{s.kind === 'polygon' ? `폴리곤 ${s.points.length}점` : '박스'}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 검토 사유 · 메모 */}
          <div className="space-y-2">
            <div>
              <label className="mb-1 block text-[0.74rem] font-semibold">검토 사유</label>
              <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="예) 반사광을 스크래치로 오인" className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-[0.78rem] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/40" />
            </div>
            <div>
              <label className="mb-1 block text-[0.74rem] font-semibold">메모</label>
              <textarea value={memo} onChange={(e) => setMemo(e.target.value)} rows={2} placeholder="추가 메모 (선택)" className="w-full resize-none rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-[0.78rem] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/40" />
            </div>
          </div>

          </div>
          {/* 액션 버튼 (하단 고정) */}
          <div className="flex shrink-0 flex-col gap-2 border-t border-[var(--border)] pt-2.5 mt-2.5">
            <button onClick={submit} className="w-full rounded-lg px-3.5 py-2 text-[0.84rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>검토 완료</button>
            <button onClick={registerRetrain} className="w-full rounded-lg border border-[var(--border)] px-3.5 py-2 text-[0.84rem] font-medium hover:bg-[var(--surface-2)]">재학습 후보 등록</button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
