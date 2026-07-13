/**
 * ============================================================================
 * 파일: src/modules/ai-models/label-review/components/RepeatAnalysis.tsx
 * 목적: 반복 오탐 분석 (카드 + 모달)
 * 설명: 오탐 항목을 클래스별·카메라별·시간대별·모델 버전별로 집계해 반복 발생
 *       구조를 드러낸다. 반복 발생 구역 목록과 주간 재발률을 함께 보여주고, 개선
 *       필요 클래스/카메라를 우선순위화한다. 집계는 items에서 파생하므로 시나리오가
 *       바뀌면 분포가 자동 반영된다.
 * 주요 export: RepeatAnalysis(카드), RepeatModal(모달)
 * ============================================================================
 */
import { useMemo, type ReactNode } from 'react';
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { Modal } from '@/shared/ui/Modal';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { useUiStore } from '@/core/shell/uiStore';
import { useReviewStore } from '../store';
import { CLASS, MODEL, matchWsFilter, type ReviewItem, type DetClass, type WsFilterBy } from '../mock';

/** 오탐 관련 항목 (오탐 + 판정 불일치 + 저신뢰) */
function fpItems(items: ReviewItem[]): ReviewItem[] {
  return items.filter((i) => i.kind === 'fp' || i.kind === 'mismatch' || i.kind === 'lowConf');
}

function group(items: ReviewItem[], key: (i: ReviewItem) => string): { label: string; count: number }[] {
  const m = new Map<string, number>();
  items.forEach((i) => m.set(key(i), (m.get(key(i)) ?? 0) + 1));
  return [...m.entries()].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count);
}

/** 오탐 집계 랭킹 패널 (아이콘 칩 + 배경 채움형 랭킹 행) — 좁은 폭에서도 넘치지 않게 */
function RankList({ title, icon, rows, tone, unit = '건', onCardClick }: { title: string; icon: string; rows: { label: string; count: number }[]; tone: string; unit?: string; onCardClick?: () => void }) {
  const total = rows.reduce((a, r) => a + r.count, 0);
  const max = Math.max(1, ...rows.map((r) => r.count));
  const clickable = !!onCardClick && total > 0;
  return (
    <button type="button" disabled={!clickable} onClick={onCardClick} title={clickable ? `${title} 전체 검토 큐 열기` : undefined}
      className={cn('flex flex-col gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-left transition-colors', clickable && 'cursor-pointer hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)]/40')}>
      <div className="flex items-center gap-2">
        <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md" style={{ background: `var(--${tone}-soft)`, color: `var(--${tone})` }}><Icon name={icon} size={13} /></span>
        <span className="min-w-0 flex-1 truncate whitespace-nowrap text-[0.78rem] font-semibold" title={title}>{title}</span>
        {total > 0 ? <span className="tnum shrink-0 rounded bg-[var(--surface-2)] px-1.5 py-0.5 text-[0.66rem] font-medium text-[var(--fg-muted)]">{total}{unit}</span> : null}
        {clickable ? <Icon name="chevron-right" size={13} className="shrink-0 text-[var(--fg-subtle)]" /> : null}
      </div>
      <div className="grid content-start gap-0.5">
        {rows.length === 0 ? <div className="py-3 text-center text-[0.74rem] text-[var(--fg-muted)]">데이터 없음</div> : rows.slice(0, 5).map((r, i) => (
          <div key={r.label} className="relative flex items-center gap-2 overflow-hidden rounded-md px-2 py-1.5">
            <span className="absolute inset-y-[3px] left-0 rounded" style={{ width: `${(r.count / max) * 100}%`, background: `var(--${tone}-soft)` }} />
            <span className="tnum relative z-10 w-3 shrink-0 text-center text-[0.64rem] font-bold text-[var(--fg-subtle)]">{i + 1}</span>
            <span className="relative z-10 min-w-0 flex-1 truncate text-[0.78rem]" title={r.label}>{r.label}</span>
            <span className="tnum relative z-10 shrink-0 text-[0.82rem] font-bold" style={{ color: `var(--${tone})` }}>{r.count}</span>
          </div>
        ))}
      </div>
    </button>
  );
}

/** 분석 본문 (카드/모달 공용) */
function AnalysisBody({ compact }: { compact?: boolean }) {
  const items = useReviewStore((s) => s.data.items);
  const recurrence = useReviewStore((s) => s.data.recurrence);
  const navigateWorkspace = useReviewStore((s) => s.openWorkspace);
  const openWorkspaceFiltered = useReviewStore((s) => s.openWorkspaceFiltered);
  // 단일 설치형 — 표시 공장명은 상단에서 선택한 공장을 따른다.
  const plant = useUiStore((s) => s.plant);

  const fps = useMemo(() => fpItems(items), [items]);

  // 랭킹 카드 클릭 → 그 차원(클래스/카메라/시간대/모델)의 오탐 전부를 큐로 워크스페이스 진입
  const openGroup = (by: WsFilterBy) => {
    const first = fps.find((i) => matchWsFilter(i, { by }));
    if (first) openWorkspaceFiltered({ by }, first.id);
  };
  const byClass = useMemo(() => group(fps, (i) => CLASS[i.aiVerdict as DetClass].label), [fps]);
  const byCamera = useMemo(() => group(fps, (i) => i.camera), [fps]);
  const byHour = useMemo(() => group(fps, (i) => `${i.occurredAt.slice(0, 2)}시대`), [fps]);
  const byModel = useMemo(() => group(fps, (i) => MODEL[i.modelKey].version), [fps]);
  const zones = useMemo(() => {
    const m = new Map<string, { count: number; sample: string }>();
    fps.forEach((i) => {
      const k = `${plant} · ${i.equip}`;
      const cur = m.get(k) ?? { count: 0, sample: i.id };
      m.set(k, { count: cur.count + 1, sample: cur.sample });
    });
    return [...m.entries()].map(([label, v]) => ({ label, ...v })).sort((a, b) => b.count - a.count).filter((z) => z.count >= 2);
  }, [fps, plant]);

  return (
    <div className="grid gap-3">
      {/* 주간 재발률 헤드라인 (모달에서만 표시 — 카드에서는 제거) */}
      {compact ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-lg" style={{ background: 'var(--green-soft)', color: 'var(--green)' }}><Icon name="history" size={18} /></span>
            <div>
              <div className="text-[0.78rem] text-[var(--fg-muted)]">주간 재발률</div>
              <div className="flex items-baseline gap-1.5">
                <span className="tnum text-[1.4rem] font-semibold" style={{ color: recurrence.pct >= 6 ? 'var(--red)' : recurrence.pct >= 4 ? 'var(--amber)' : 'var(--green)' }}>{recurrence.pct}%</span>
                <span className="tnum text-[0.76rem] font-medium" style={{ color: recurrence.deltaP <= 0 ? 'var(--green)' : 'var(--red)' }}>{recurrence.deltaP > 0 ? '+' : ''}{recurrence.deltaP}%p</span>
              </div>
            </div>
          </div>
          <div className="text-[0.74rem] text-[var(--fg-muted)]">전주 {recurrence.prevPct}% · 오탐 관련 <span className="tnum font-semibold text-[var(--fg)]">{fps.length}건</span> 기준</div>
        </div>
      ) : null}

      {/* 오탐 집계 랭킹 (카드는 절반 폭 → 2×2, 넓은 모달은 4열) */}
      <div className={compact ? 'grid gap-3 grid-cols-2 lg:grid-cols-4' : 'grid gap-3 grid-cols-1 sm:grid-cols-2'}>
        <RankList title="클래스별 오탐" icon="tags" rows={byClass} tone="amber" onCardClick={() => openGroup('class')} />
        <RankList title="카메라별 오탐" icon="camera" rows={byCamera} tone="blue" onCardClick={() => openGroup('camera')} />
        <RankList title="시간대별 오탐" icon="clock" rows={byHour} tone="violet" onCardClick={() => openGroup('hour')} />
        <RankList title="모델 버전별 오탐" icon="brain-circuit" rows={byModel} tone="red" onCardClick={() => openGroup('model')} />
      </div>

      {/* 반복 발생 구역 */}
      <div className="rounded-xl border border-[var(--border)] p-3">
        <div className="mb-2 flex items-center gap-1.5 text-[0.78rem] font-semibold">
          <Icon name="map-pin" size={14} className="text-[var(--fg-muted)]" />반복 발생 구역
          <span className="tnum text-[0.72rem] font-normal text-[var(--fg-subtle)]">{zones.length}</span>
        </div>
        {zones.length === 0 ? (
          <div className="py-2 text-center text-[0.74rem] text-[var(--fg-muted)]">2회 이상 반복 발생한 구역이 없습니다.</div>
        ) : (
          <div className="grid gap-1.5 sm:grid-cols-2">
            {zones.slice(0, 6).map((z) => (
              <button key={z.label} onClick={() => navigateWorkspace(z.sample)} className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border)] px-3 py-2 text-left hover:bg-[var(--surface-2)]">
                <span className="min-w-0 truncate text-[0.78rem] font-medium">{z.label}</span>
                <span className="tnum shrink-0 rounded-md bg-[var(--red-soft)] px-1.5 py-0.5 text-[0.72rem] font-bold text-[var(--red)]">{z.count}건</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ── 페이지 카드 ─────────────────────────────────────────────────────────── */
export function RepeatAnalysis() {
  return (
    <Card className="flex flex-col">
      <CardHeader
        title={<span className="flex items-center gap-2"><Icon name="bar-chart-3" size={16} className="text-[var(--fg-muted)]" />반복 오탐 분석</span>}
      />
      <CardBody>
        <AnalysisBody />
      </CardBody>
    </Card>
  );
}

/* ── 모달 (KPI 주간 재발률 클릭 시) ──────────────────────────────────────── */
export function RepeatModal() {
  const repeatOpen = useReviewStore((s) => s.repeatOpen);
  const close = useReviewStore((s) => s.closeRepeat);
  if (!repeatOpen) return null;
  const title: ReactNode = <span className="flex items-center gap-2"><Icon name="bar-chart-3" size={16} />반복 오탐 분석 · 주간 재발률</span>;
  return (
    <Modal open onClose={close} widthClass="w-[1100px]" bodyMaxHeight="82vh" title={title}>
      <AnalysisBody compact />
    </Modal>
  );
}
