/**
 * ============================================================================
 * 파일: src/shared/ui/BBoxEditor.tsx
 * 목적: 수동 라벨링용 인터랙티브 어노테이션 편집 캔버스 (박스 + 폴리곤)
 * 설명:
 *   - 두 가지 라벨링 방식을 지원한다.
 *     ① 박스(Bounding Box): 빈 영역을 드래그해 사각형을 그리고 이동·리사이즈.
 *     ② 폴리곤(다각형/세그멘테이션): 형태 주변을 클릭해 점을 찍고 점끼리 선으로 이어
 *        윤곽을 딴다(불필요한 배경 제외). 시작점 클릭 또는 "완료"로 닫는다.
 *   - 도형을 선택해 클래스 지정·삭제, 폴리곤은 꼭짓점 개별 이동도 가능하다.
 *   - 좌표는 0~100(%) 기준이라 오탐 검토·데이터셋 라벨링 양쪽에서 재사용한다.
 *     (실제 연결 시 이미지 스트림·라벨 저장 API로 대체)
 * 주요 export: BBoxEditor, type EditorShape, type ClassOpt, shapeBBox
 * ============================================================================
 */
import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';

export interface Point { x: number; y: number }
export type EditorShape =
  | { id: string; kind: 'box'; cls: string; x: number; y: number; w: number; h: number; confidence?: number }
  | { id: string; kind: 'polygon'; cls: string; points: Point[]; confidence?: number };
export interface ClassOpt { value: string; label: string; tone: string }

const clamp = (v: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));
const r1 = (v: number) => Math.round(v * 10) / 10;
const CLOSE = 3.5; // 폴리곤 닫기 임계(%)
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** 도형의 경계 사각형 (라벨 칩 위치·저장용) */
export function shapeBBox(s: EditorShape): { x: number; y: number; w: number; h: number } {
  if (s.kind === 'box') return { x: s.x, y: s.y, w: s.w, h: s.h };
  const xs = s.points.map((p) => p.x), ys = s.points.map((p) => p.y);
  const x = Math.min(...xs), y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}

let SEQ = 0;
const newId = () => `S${(SEQ = (SEQ + 1) % 100000)}-${Math.floor(Math.random() * 1000)}`;

type Corner = 'nw' | 'ne' | 'sw' | 'se';
type Drag =
  | { t: 'drawBox'; id: string; sx: number; sy: number }
  | { t: 'moveBox'; id: string; offX: number; offY: number; orig: EditorShape }
  | { t: 'resizeBox'; id: string; corner: Corner; orig: EditorShape }
  | { t: 'movePoly'; id: string; sx: number; sy: number; orig: Point[] }
  | { t: 'vertex'; id: string; idx: number };

export function BBoxEditor({
  shapes, classes, defaultClass, onChange, imageTone = 'blue', readOnly = false, fill = false,
}: {
  shapes: EditorShape[];
  classes: ClassOpt[];
  defaultClass: string;
  onChange: (shapes: EditorShape[]) => void;
  imageTone?: string;
  readOnly?: boolean;
  /** true면 부모의 남은 높이를 채운다(lg 이상). 고정 높이 모달의 중앙 영역용. */
  fill?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const [mode, setMode] = useState<'box' | 'polygon'>('box');
  const [selected, setSelected] = useState<string | null>(null);
  const [draft, setDraft] = useState<Point[] | null>(null);  // 진행 중 폴리곤 점들
  const [cursor, setCursor] = useState<Point | null>(null);

  const toneOf = (cls: string) => classes.find((c) => c.value === cls)?.tone ?? 'accent';
  const labelOf = (cls: string) => classes.find((c) => c.value === cls)?.label ?? cls;
  const pct = (e: { clientX: number; clientY: number }) => {
    const b = ref.current!.getBoundingClientRect();
    return { x: clamp(((e.clientX - b.left) / b.width) * 100), y: clamp(((e.clientY - b.top) / b.height) * 100) };
  };

  const commitDraft = (pts: Point[] | null) => {
    if (pts && pts.length >= 3) {
      const id = newId();
      onChange([...shapes, { id, kind: 'polygon', cls: defaultClass, points: pts.map((p) => ({ x: r1(p.x), y: r1(p.y) })) }]);
      setSelected(id);
    }
    setDraft(null); setCursor(null);
  };

  // 폴리곤 그리는 중 Enter=완료 / Esc=취소
  useEffect(() => {
    if (!draft) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter') { e.preventDefault(); commitDraft(draft); }
      else if (e.key === 'Escape') { e.preventDefault(); setDraft(null); setCursor(null); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft, shapes]);

  const onDown = (e: RPointerEvent<HTMLDivElement>) => {
    if (readOnly) return;
    const t = e.target as HTMLElement;
    const handle = t.closest('[data-handle]') as HTMLElement | null;
    const vtx = t.closest('[data-vertex]') as HTMLElement | null;
    const shapeEl = t.closest('[data-shape]') as HTMLElement | null;
    const p = pct(e);
    try { ref.current!.setPointerCapture(e.pointerId); } catch { /* 무시 */ }

    if (handle && shapeEl) {
      const s = shapes.find((x) => x.id === shapeEl.dataset.shape);
      if (s?.kind === 'box') { setSelected(s.id); drag.current = { t: 'resizeBox', id: s.id, corner: handle.dataset.handle as Corner, orig: s }; }
      return;
    }
    if (vtx && shapeEl) {
      setSelected(shapeEl.dataset.shape!);
      drag.current = { t: 'vertex', id: shapeEl.dataset.shape!, idx: Number(vtx.dataset.vertex) };
      return;
    }
    if (shapeEl) {
      const s = shapes.find((x) => x.id === shapeEl.dataset.shape)!;
      setSelected(s.id);
      if (s.kind === 'box') drag.current = { t: 'moveBox', id: s.id, offX: p.x - s.x, offY: p.y - s.y, orig: s };
      else drag.current = { t: 'movePoly', id: s.id, sx: p.x, sy: p.y, orig: s.points.map((q) => ({ ...q })) };
      return;
    }
    // 빈 영역
    if (mode === 'polygon') {
      if (draft && draft.length >= 3 && dist(p, draft[0]) < CLOSE) { commitDraft(draft); return; }
      setDraft((prev) => (prev ? [...prev, p] : [p]));
    } else {
      const id = newId();
      onChange([...shapes, { id, kind: 'box', cls: defaultClass, x: p.x, y: p.y, w: 0, h: 0 }]);
      setSelected(id);
      drag.current = { t: 'drawBox', id, sx: p.x, sy: p.y };
    }
  };

  const onMove = (e: RPointerEvent<HTMLDivElement>) => {
    const p = pct(e);
    if (draft) setCursor(p);
    const d = drag.current;
    if (!d) return;

    if (d.t === 'drawBox') {
      const x = Math.min(d.sx, p.x), y = Math.min(d.sy, p.y);
      const nb: EditorShape = { id: d.id, kind: 'box', cls: defaultClass, x: r1(x), y: r1(y), w: r1(Math.abs(p.x - d.sx)), h: r1(Math.abs(p.y - d.sy)) };
      onChange(shapes.some((s) => s.id === d.id) ? shapes.map((s) => (s.id === d.id ? nb : s)) : [...shapes, nb]);
    } else if (d.t === 'moveBox' && d.orig.kind === 'box') {
      const o = d.orig;
      const nx = clamp(p.x - d.offX, 0, 100 - o.w), ny = clamp(p.y - d.offY, 0, 100 - o.h);
      onChange(shapes.map((s) => (s.id === d.id ? { ...o, x: r1(nx), y: r1(ny) } : s)));
    } else if (d.t === 'resizeBox' && d.orig.kind === 'box') {
      const o = d.orig; const right = o.x + o.w, bottom = o.y + o.h; const c = d.corner;
      let nx = o.x, ny = o.y, nw = o.w, nh = o.h;
      if (c === 'nw') { nx = Math.min(p.x, right); ny = Math.min(p.y, bottom); nw = right - nx; nh = bottom - ny; }
      else if (c === 'ne') { ny = Math.min(p.y, bottom); nw = Math.max(0, p.x - o.x); nh = bottom - ny; }
      else if (c === 'sw') { nx = Math.min(p.x, right); nw = right - nx; nh = Math.max(0, p.y - o.y); }
      else { nw = Math.max(0, p.x - o.x); nh = Math.max(0, p.y - o.y); }
      onChange(shapes.map((s) => (s.id === d.id ? { ...o, x: r1(clamp(nx)), y: r1(clamp(ny)), w: r1(clamp(nw)), h: r1(clamp(nh)) } : s)));
    } else if (d.t === 'movePoly') {
      const dx = p.x - d.sx, dy = p.y - d.sy;
      onChange(shapes.map((s) => (s.id === d.id && s.kind === 'polygon' ? { ...s, points: d.orig.map((q) => ({ x: r1(clamp(q.x + dx)), y: r1(clamp(q.y + dy)) })) } : s)));
    } else if (d.t === 'vertex') {
      onChange(shapes.map((s) => (s.id === d.id && s.kind === 'polygon' ? { ...s, points: s.points.map((q, i) => (i === d.idx ? { x: r1(p.x), y: r1(p.y) } : q)) } : s)));
    }
  };

  const onUp = (e: RPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    try { ref.current?.releasePointerCapture(e.pointerId); } catch { /* 무시 */ }
    if (d?.t === 'drawBox') {
      const b = shapes.find((s) => s.id === d.id);
      if (b && b.kind === 'box' && (b.w < 3 || b.h < 3)) { onChange(shapes.filter((s) => s.id !== d.id)); setSelected(null); }
    }
    drag.current = null;
  };

  const setCls = (id: string, cls: string) => onChange(shapes.map((s) => (s.id === id ? { ...s, cls } : s)));
  const del = (id: string) => { onChange(shapes.filter((s) => s.id !== id)); if (selected === id) setSelected(null); };
  const selShape = shapes.find((s) => s.id === selected);
  const seg = (on: boolean) => cn('px-2.5 py-1 text-[0.74rem] font-medium', on ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'hover:bg-[var(--surface-2)]');

  return (
    <div className={cn('grid gap-2', fill && 'lg:flex lg:h-full lg:min-h-0 lg:flex-col')}>
      {/* 모드 전환 */}
      {!readOnly ? (
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex overflow-hidden rounded-md border border-[var(--border)]">
            <button onClick={() => { setMode('box'); setDraft(null); }} className={seg(mode === 'box')}><Icon name="square-dashed" size={12} className="mr-1 inline" />박스</button>
            <button onClick={() => { setMode('polygon'); }} className={seg(mode === 'polygon')}><Icon name="pencil" size={12} className="mr-1 inline" />폴리곤</button>
          </div>
          {mode === 'polygon' ? (
            draft ? (
              <>
                <span className="text-[0.72rem] text-[var(--fg-subtle)]">점 {draft.length}개 · 시작점 클릭 또는 완료</span>
                <button onClick={() => commitDraft(draft)} disabled={draft.length < 3} className="rounded-md px-2 py-1 text-[0.72rem] font-semibold text-[var(--accent-fg)] disabled:opacity-40" style={{ background: 'var(--accent)' }}>폴리곤 완료</button>
                <button onClick={() => { setDraft(null); setCursor(null); }} className="rounded-md border border-[var(--border)] px-2 py-1 text-[0.72rem] font-medium hover:bg-[var(--surface-2)]">취소</button>
              </>
            ) : <span className="text-[0.72rem] text-[var(--fg-subtle)]">형태 주변을 클릭해 점을 찍으세요</span>
          ) : null}
        </div>
      ) : null}

      <div
        ref={ref}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onDoubleClick={() => draft && commitDraft(draft)}
        className={cn('relative aspect-video w-full touch-none select-none overflow-hidden rounded-xl border border-[var(--border)]', fill && 'lg:aspect-auto lg:min-h-0 lg:flex-1', !readOnly && (mode === 'polygon' ? 'cursor-cell' : 'cursor-crosshair'))}
        style={{ background: `linear-gradient(135deg, color-mix(in oklab, var(--${imageTone}) 18%, var(--surface-3)), var(--surface))` }}
      >
        {/* 그리드 가이드 */}
        <div className="pointer-events-none absolute inset-0 opacity-40" style={{ backgroundImage: 'linear-gradient(var(--border) 1px, transparent 1px), linear-gradient(90deg, var(--border) 1px, transparent 1px)', backgroundSize: '10% 10%' }} />

        {/* SVG: 폴리곤 + 진행 중 드래프트 */}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full">
          {shapes.map((s) => s.kind === 'polygon' ? (
            <polygon key={s.id} data-shape={s.id} points={s.points.map((p) => `${p.x},${p.y}`).join(' ')}
              className={cn('pointer-events-auto', !readOnly && 'cursor-move')}
              fill={`color-mix(in oklab, var(--${toneOf(s.cls)}) ${s.id === selected ? 18 : 11}%, transparent)`}
              stroke={`var(--${toneOf(s.cls)})`} strokeWidth={s.id === selected ? 2 : 1.5} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
          ) : null)}
          {draft ? (
            <>
              <polyline points={[...draft, ...(cursor ? [cursor] : [])].map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke={`var(--${toneOf(defaultClass)})`} strokeWidth={1.5} strokeDasharray="3 2" vectorEffect="non-scaling-stroke" />
            </>
          ) : null}
        </svg>

        {/* 박스 (HTML) */}
        {shapes.map((s) => {
          if (s.kind !== 'box') return null;
          const tone = toneOf(s.cls); const sel = s.id === selected;
          return (
            <div key={s.id} data-shape={s.id} className={cn('absolute', sel ? 'z-10' : 'z-0')} style={{ left: `${s.x}%`, top: `${s.y}%`, width: `${s.w}%`, height: `${s.h}%`, cursor: readOnly ? 'default' : 'move' }}>
              <div className="absolute inset-0 rounded-[3px]" style={{ boxShadow: `inset 0 0 0 ${sel ? 2 : 1.5}px var(--${tone})`, background: `color-mix(in oklab, var(--${tone}) ${sel ? 16 : 10}%, transparent)` }} />
              {sel && !readOnly ? (['nw', 'ne', 'sw', 'se'] as Corner[]).map((c) => (
                <span key={c} data-handle={c} className="absolute h-2.5 w-2.5 rounded-full border-2 border-white" style={{ background: `var(--${tone})`, left: c.includes('w') ? -5 : undefined, right: c.includes('e') ? -5 : undefined, top: c.includes('n') ? -5 : undefined, bottom: c.includes('s') ? -5 : undefined, cursor: c === 'nw' || c === 'se' ? 'nwse-resize' : 'nesw-resize' }} />
              )) : null}
            </div>
          );
        })}

        {/* 라벨 칩 (박스·폴리곤 공통, 경계 상단) */}
        {shapes.map((s) => {
          const bb = shapeBBox(s); const tone = toneOf(s.cls);
          return <span key={`lbl-${s.id}`} className="pointer-events-none absolute z-20 whitespace-nowrap rounded px-1 py-0.5 text-[0.56rem] font-bold text-white" style={{ left: `${bb.x}%`, top: `calc(${bb.y}% - 15px)`, background: `var(--${tone})` }}>{labelOf(s.cls)}{s.kind === 'polygon' ? ` ▱${s.points.length}` : ''}</span>;
        })}

        {/* 선택된 폴리곤 꼭짓점 핸들 + 드래프트 점 (HTML) */}
        {selShape?.kind === 'polygon' && !readOnly ? selShape.points.map((p, i) => (
          <span key={i} data-shape={selShape.id} data-vertex={i} className="absolute z-30 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 cursor-move rounded-full border-2 border-white" style={{ left: `${p.x}%`, top: `${p.y}%`, background: `var(--${toneOf(selShape.cls)})` }} />
        )) : null}
        {draft ? draft.map((p, i) => (
          <span key={`df-${i}`} className={cn('pointer-events-none absolute z-30 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white', i === 0 && 'ring-2 ring-white')} style={{ left: `${p.x}%`, top: `${p.y}%`, background: `var(--${toneOf(defaultClass)})` }} />
        )) : null}

        {shapes.length === 0 && !draft && !readOnly ? (
          <div className="pointer-events-none absolute inset-0 grid place-items-center">
            <span className="rounded-lg bg-black/50 px-3 py-1.5 text-[0.76rem] font-medium text-white">{mode === 'box' ? '드래그해서 박스를 그리세요' : '클릭해서 형태를 따세요'}</span>
          </div>
        ) : null}
      </div>

      {/* 선택 도형 편집 (클래스 · 삭제) */}
      {!readOnly ? (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--border)] px-2.5 py-2">
          {selShape ? (
            <>
              <span className="text-[0.74rem] font-medium text-[var(--fg-muted)]">선택 {selShape.kind === 'box' ? '박스' : '폴리곤'} 클래스</span>
              <select value={selShape.cls} onChange={(e) => setCls(selShape.id, e.target.value)} className="h-8 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 text-[0.78rem] font-medium focus:outline-none">
                {classes.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
              <button onClick={() => del(selShape.id)} className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] px-2 py-1.5 text-[0.74rem] font-medium text-[var(--red)] hover:bg-[var(--surface-2)]"><Icon name="trash-2" size={12} />삭제</button>
            </>
          ) : (
            <span className="text-[0.74rem] text-[var(--fg-subtle)]">{mode === 'box' ? '빈 영역 드래그로 박스 추가' : '클릭으로 폴리곤 점 찍기'} · 도형 클릭으로 선택·클래스 지정</span>
          )}
          <span className="tnum ml-auto text-[0.72rem] text-[var(--fg-subtle)]">도형 {shapes.length}개</span>
        </div>
      ) : null}
    </div>
  );
}
