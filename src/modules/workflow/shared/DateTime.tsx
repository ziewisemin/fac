/**
 * ============================================================================
 * 파일: src/modules/workflow/shared/DateTime.tsx
 * 목적: 세련된 커스텀 날짜·시간 선택기 (별도 모달 방식)
 * 설명: 트리거 버튼을 누르면 화면 중앙 모달로 월 달력 + 시:분(±버튼·숫자 입력)을
 *       띄운다. 팝오버가 아래로 밀려 스크롤되는 문제를 없앤다. 주말 색 구분, 오늘 표시,
 *       과거(min) 비활성을 지원하고, '적용'을 눌러야 값이 반영된다(취소 가능).
 *       값은 'YYYY-MM-DDTHH:MM'(datetime-local 호환) 문자열로 내보낸다.
 * 주요 export: WfDateTime
 * ============================================================================
 */
import { useState } from 'react';
import { Modal } from '@/shared/ui/Modal';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';

const pad = (n: number) => String(n).padStart(2, '0');
const WEEK = ['일', '월', '화', '수', '목', '금', '토'];

function fmtDisplay(v: string): string {
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return v;
  return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())} (${WEEK[d.getDay()]}) ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** 현재 시각을 datetime-local 문자열('YYYY-MM-DDTHH:MM')로 반환 (min 등에 사용) */
export function nowLocal(): string { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`; }

/** datetime-local 문자열 → { abs 표기, remainMin }. 기한 표시·잔여 계산 공용. */
export function parseSchedule(v: string): { abs: string; remainMin: number } | null {
  if (!v) return null;
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return null;
  const now = new Date();
  const remainMin = Math.round((d.getTime() - now.getTime()) / 60000);
  const time = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const tomorrow = new Date(now); tomorrow.setDate(now.getDate() + 1);
  let abs: string;
  if (d.toDateString() === now.toDateString()) abs = `오늘 ${time}`;
  else if (d.toDateString() === tomorrow.toDateString()) abs = `내일 ${time}`;
  else abs = `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${time}`;
  return { abs, remainMin };
}

export function WfDateTime({ value, onChange, min, placeholder = '날짜·시간 선택', renderTrigger }: {
  value: string; onChange: (v: string) => void; min?: string; placeholder?: string;
  /** 기본 입력형 트리거 대신 커스텀 트리거를 렌더 (버튼 형태 등) */
  renderTrigger?: (open: () => void, display: string | null) => React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(() => new Date());
  const [day, setDay] = useState<Date | null>(null);
  const [hh, setHH] = useState(9);
  const [mm, setMM] = useState(0);

  const openPicker = () => {
    const b = value ? new Date(value) : null;
    const seed = b ?? (min ? new Date(min) : new Date());
    setView(new Date(seed.getFullYear(), seed.getMonth(), 1));
    setDay(b ? new Date(b.getFullYear(), b.getMonth(), b.getDate()) : null);
    setHH(b ? b.getHours() : 9);
    setMM(b ? b.getMinutes() : 0);
    setOpen(true);
  };
  const clear = (e: React.MouseEvent) => { e.stopPropagation(); onChange(''); };
  const apply = () => { if (day) onChange(`${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}T${pad(hh)}:${pad(mm)}`); setOpen(false); };

  const minDate = min ? new Date(min) : null;
  const minDay = minDate ? new Date(minDate.getFullYear(), minDate.getMonth(), minDate.getDate()) : null;
  const today = new Date();
  const first = new Date(view.getFullYear(), view.getMonth(), 1);
  const cells = Array.from({ length: 42 }, (_, i) => new Date(view.getFullYear(), view.getMonth(), 1 - first.getDay() + i));

  return (
    <>
      {renderTrigger ? renderTrigger(openPicker, value ? fmtDisplay(value) : null) : (
        <button type="button" onClick={openPicker}
          className="flex h-9 w-full items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-left text-[0.84rem] outline-none hover:bg-[var(--surface-2)] focus-visible:border-[var(--border-strong)]">
          <Icon name="calendar" size={14} className="shrink-0 text-[var(--fg-subtle)]" />
          <span className={cn('flex-1 truncate', !value && 'text-[var(--fg-subtle)]')}>{value ? fmtDisplay(value) : placeholder}</span>
          {value
            ? <span onClick={clear} className="grid h-5 w-5 place-items-center rounded text-[var(--fg-subtle)] hover:bg-[var(--surface-2)] hover:text-[var(--fg)]"><Icon name="x" size={13} /></span>
            : <Icon name="chevron-down" size={13} className="shrink-0 text-[var(--fg-subtle)]" />}
        </button>
      )}

      {open ? (
        <Modal open onClose={() => setOpen(false)} widthClass="w-[340px]"
          title={<span className="flex items-center gap-2"><Icon name="calendar" size={16} className="text-[var(--fg-muted)]" />일정 선택</span>}
          footer={<>
            <button onClick={() => setOpen(false)} className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-[0.84rem] font-medium hover:bg-[var(--surface-2)]">취소</button>
            <button onClick={apply} disabled={!day} className="rounded-lg px-3.5 py-2 text-[0.84rem] font-semibold text-[var(--accent-fg)] disabled:opacity-40" style={{ background: 'var(--accent)' }}>적용</button>
          </>}>
          <div className="grid gap-3">
            {/* 월 이동 */}
            <div className="flex items-center justify-between">
              <button type="button" onClick={() => setView(new Date(view.getFullYear(), view.getMonth() - 1, 1))} className="grid h-8 w-8 place-items-center rounded-md text-[var(--fg-muted)] hover:bg-[var(--surface-2)]"><Icon name="chevron-right" size={17} className="rotate-180" /></button>
              <div className="text-[0.9rem] font-semibold">{view.getFullYear()}년 {view.getMonth() + 1}월</div>
              <button type="button" onClick={() => setView(new Date(view.getFullYear(), view.getMonth() + 1, 1))} className="grid h-8 w-8 place-items-center rounded-md text-[var(--fg-muted)] hover:bg-[var(--surface-2)]"><Icon name="chevron-right" size={17} /></button>
            </div>
            {/* 요일 */}
            <div className="grid grid-cols-7 text-[0.68rem]">
              {WEEK.map((w, i) => <div key={w} className={cn('text-center font-medium', i === 0 ? 'text-[var(--red)]' : i === 6 ? 'text-[var(--blue)]' : 'text-[var(--fg-subtle)]')}>{w}</div>)}
            </div>
            {/* 날짜 그리드 */}
            <div className="grid grid-cols-7 gap-1">
              {cells.map((d, i) => {
                const inMonth = d.getMonth() === view.getMonth();
                const disabled = !!minDay && d < minDay;
                const isSel = !!day && d.toDateString() === day.toDateString();
                const isToday = d.toDateString() === today.toDateString();
                return (
                  <button key={i} type="button" disabled={disabled} onClick={() => setDay(d)}
                    className={cn('h-9 rounded-md text-[0.82rem] tabular-nums transition-colors',
                      disabled ? 'cursor-not-allowed opacity-30' : 'hover:bg-[var(--surface-2)]',
                      !inMonth && 'text-[var(--fg-subtle)]/50',
                      isSel ? 'bg-[var(--accent)] font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent)]'
                        : isToday ? 'bg-[var(--surface-2)] font-semibold'
                          : inMonth && d.getDay() === 0 ? 'text-[var(--red)]' : inMonth && d.getDay() === 6 ? 'text-[var(--blue)]' : '')}>
                    {d.getDate()}
                  </button>
                );
              })}
            </div>
            {/* 시간 — ±버튼 + 숫자 입력 */}
            <div className="flex items-center justify-between border-t border-[var(--border)] pt-3">
              <span className="flex items-center gap-1.5 text-[0.8rem] font-medium text-[var(--fg-muted)]"><Icon name="clock" size={14} />시간</span>
              <div className="flex items-center gap-2">
                <Stepper value={hh} onChange={setHH} max={23} />
                <span className="text-[1rem] font-semibold text-[var(--fg-muted)]">:</span>
                <Stepper value={mm} onChange={setMM} max={59} step={5} />
                <button type="button" onClick={() => { const n = new Date(); setHH(n.getHours()); setMM(n.getMinutes()); }} className="ml-1 rounded-md px-2 py-1 text-[0.72rem] font-medium text-[var(--accent)] hover:bg-[var(--accent-soft)]">현재</button>
              </div>
            </div>
          </div>
        </Modal>
      ) : null}
    </>
  );
}

/** 시간 전용(HH:MM) 인라인 선택 — 달력 없이 ±버튼·숫자 입력. 주간 시간대 등에 사용. */
export function WfTime({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [hStr, mStr] = (value || '00:00').split(':');
  const h = Number(hStr) || 0;
  const m = Number(mStr) || 0;
  return (
    <div className="inline-flex items-center gap-1.5">
      <Stepper value={h} onChange={(v) => onChange(`${pad(v)}:${pad(m)}`)} max={23} />
      <span className="text-[0.9rem] font-semibold text-[var(--fg-muted)]">:</span>
      <Stepper value={m} onChange={(v) => onChange(`${pad(h)}:${pad(v)}`)} max={59} step={5} />
    </div>
  );
}

/** 숫자 스테퍼 — 좌우 ±버튼 + 가운데 숫자 직접 입력 (0..max 순환) */
function Stepper({ value, onChange, max, step = 1 }: { value: number; onChange: (v: number) => void; max: number; step?: number }) {
  const wrap = (v: number) => ((v % (max + 1)) + (max + 1)) % (max + 1);
  return (
    <div className="flex items-center overflow-hidden rounded-lg border border-[var(--border)]">
      <button type="button" onClick={() => onChange(wrap(value - step))} className="grid h-8 w-7 place-items-center text-[var(--fg-muted)] hover:bg-[var(--surface-2)]"><Icon name="minus" size={13} /></button>
      <input
        value={pad(value)}
        onChange={(e) => { const n = parseInt(e.target.value.replace(/\D/g, ''), 10); if (!Number.isNaN(n)) onChange(Math.min(max, n)); else onChange(0); }}
        inputMode="numeric"
        className="h-8 w-8 border-x border-[var(--border)] bg-[var(--surface)] text-center text-[0.86rem] font-semibold tabular-nums outline-none focus:bg-[var(--surface-2)]"
      />
      <button type="button" onClick={() => onChange(wrap(value + step))} className="grid h-8 w-7 place-items-center text-[var(--fg-muted)] hover:bg-[var(--surface-2)]"><Icon name="plus" size={13} /></button>
    </div>
  );
}
