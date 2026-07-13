/**
 * ============================================================================
 * 파일: src/modules/resource/components/NirSection.tsx
 * 목적: NIR 재질 분석 현황 카드
 * 설명: NIR(근적외선) 재질 분류 센서의 라인별 판독값을 카드형으로 보여준다.
 *       각 판독값의 재질 구성(PVC/PET/PE/기타)을 세그먼트 막대로, 분류 신뢰도를
 *       ConfBar로, 스펙트럼 품질·센서 상태·교정/수신 시각을 함께 표기한다.
 *       PVC 비율이 허용 기준을 초과하면 경고 테두리와 재선별 권고 블록을 노출하고,
 *       NIR 분석이 중단된 경우 안내 배너와 함께 판독값을 흐리게 표시한다.
 * 주요 export: NirSection
 * ============================================================================
 */
import { useMemo, useState } from 'react';
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { StatusPill } from '@/shared/ui/StatusPill';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { useRcStore } from '../store';
import { NIR_STATUS, OPEN_STATUS, type NirReading } from '../mock';

/** 페이지당 카드 수 (3열 × 2행) */
const PER_PAGE = 6;

/** 스펙트럼 품질 라벨/톤 */
const SPECTRUM: Record<NirReading['spectrum'], { label: string; tone: string }> = {
  good: { label: '양호', tone: 'green' },
  noisy: { label: '잡음', tone: 'amber' },
  poor: { label: '불량', tone: 'red' },
};

/** 재질 구성 세그먼트 막대 (PVC 적색 · PET 녹색 · PE 청색 · 기타 중립) */
function CompositionBar({ pvc, pet, pe, etc }: { pvc: number; pet: number; pe: number; etc: number }) {
  const segs = [
    { key: 'PVC', value: pvc, tone: 'red' },
    { key: 'PET', value: pet, tone: 'green' },
    { key: 'PE', value: pe, tone: 'blue' },
    { key: '기타', value: etc, tone: 'neutral' },
  ];
  const total = segs.reduce((sum, s) => sum + s.value, 0) || 1;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface-2)]">
        {segs.map((s) => (
          <span
            key={s.key}
            className="block h-full first:rounded-l-full last:rounded-r-full"
            style={{ width: `${(s.value / total) * 100}%`, background: s.tone === 'neutral' ? 'var(--fg-subtle)' : `var(--${s.tone})` }}
            title={`${s.key} ${s.value}%`}
          />
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.72rem] font-medium">
        {segs.map((s) => (
          <span key={s.key} className="inline-flex items-center gap-1 whitespace-nowrap">
            <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: s.tone === 'neutral' ? 'var(--fg-subtle)' : `var(--${s.tone})` }} />
            <span className="text-[var(--fg-muted)]">{s.key}</span>
            <span className="tnum font-semibold text-[var(--fg)]">{s.value}%</span>
          </span>
        ))}
      </div>
    </div>
  );
}

/** 소형 지표 (라벨 위 · 값 아래) */
function Metric({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-[0.66rem] text-[var(--fg-subtle)]">{label}</span>
      <span className="tnum text-[0.84rem] font-semibold" style={tone ? { color: `var(--${tone})` } : undefined}>{value}</span>
    </div>
  );
}

/** 단일 NIR 판독 카드 (컴팩트 — 상세는 클릭 시 연결 이벤트/LOT) */
function NirCard({ n, dim, onOpen, linked }: { n: NirReading; dim: boolean; onOpen?: () => void; linked?: string }) {
  const over = n.pvc > n.pvcLimit;
  const sp = SPECTRUM[n.spectrum];
  const st = NIR_STATUS[n.status];
  const clickable = !!onOpen && !dim;
  const Wrapper: 'button' | 'div' = clickable ? 'button' : 'div';
  return (
    <Wrapper
      onClick={clickable ? onOpen : undefined}
      className={cn(
        'flex flex-col gap-2.5 rounded-xl border p-3 text-left transition-all',
        over ? 'border-[var(--amber)]/55 bg-[var(--amber-soft)]/60' : 'border-[var(--border)] bg-[var(--surface)]',
        clickable && 'cursor-pointer hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)]',
        dim && 'pointer-events-none opacity-50',
      )}
    >
      {/* 헤더: 라인 + 상태(+ PVC 초과 배지) */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <span className="flex items-center gap-1.5 text-[0.85rem] font-semibold text-[var(--fg)]">
            <Icon name="scan-search" size={14} className="shrink-0 text-[var(--fg-muted)]" />
            <span className="truncate">{n.line}</span>
          </span>
          <span className="mt-0.5 block truncate text-[0.72rem] text-[var(--fg-muted)]">{n.material}</span>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <StatusPill tone={st.tone as never}>{st.label}</StatusPill>
          {over ? (
            <span className="inline-flex items-center gap-1 rounded-md bg-[var(--red-soft)] px-1.5 py-0.5 text-[0.68rem] font-semibold text-[var(--red)]">
              <Icon name="alert-triangle" size={11} />PVC 초과
            </span>
          ) : null}
        </div>
      </div>

      {/* 재질 구성 */}
      <CompositionBar pvc={n.pvc} pet={n.pet} pe={n.pe} etc={n.etc} />

      {/* 지표 요약: 신뢰도 · PVC · 스펙트럼 */}
      <div className="grid grid-cols-3 gap-2 border-t border-[var(--border)] pt-2.5">
        <Metric label="분류 신뢰도" value={`${n.confidence}%`} />
        <Metric label={`PVC (≤${n.pvcLimit}%)`} value={`${n.pvc}%`} tone={over ? 'red' : undefined} />
        <Metric label="스펙트럼" value={sp.label} tone={sp.tone} />
      </div>

      {/* 교정/수신 + 상세 링크 */}
      <div className="flex items-center justify-between gap-2 text-[0.68rem] text-[var(--fg-subtle)]">
        <span className="tnum truncate">교정 {n.lastCal} · 수신 {n.lastRecv}</span>
        {clickable ? (
          <span className="inline-flex shrink-0 items-center gap-0.5 font-medium text-[var(--accent)]">
            {linked === 'event' ? '이벤트' : 'LOT'} <Icon name="arrow-right" size={11} />
          </span>
        ) : null}
      </div>
    </Wrapper>
  );
}

export function NirSection() {
  const nir = useRcStore((s) => s.data.nir);
  const nirDown = useRcStore((s) => s.data.nirDown);
  const events = useRcStore((s) => s.data.events);
  const lots = useRcStore((s) => s.data.lots);
  const openEvent = useRcStore((s) => s.openEvent);
  const openLot = useRcStore((s) => s.openLot);

  // 페이지네이션 (6개/페이지, 3열×2행)
  const [page, setPage] = useState(0);
  const pageCount = Math.max(1, Math.ceil(nir.length / PER_PAGE));
  const cur = Math.min(page, pageCount - 1);
  const pageNir = useMemo(() => nir.slice(cur * PER_PAGE, cur * PER_PAGE + PER_PAGE), [nir, cur]);

  // 판독값 → 관련 미처리 이벤트(같은 라인의 PVC/NIR 이벤트) 또는 관련 원료 LOT 연결
  const linkFor = (n: NirReading): { linked?: string; onOpen?: () => void } => {
    const ev = events.find((e) => e.line === n.line && OPEN_STATUS.includes(e.status) && (e.kind === 'pvcOver' || e.kind === 'nirLow'));
    if (ev) return { linked: 'event', onOpen: () => openEvent(ev.id) };
    if (n.lot && lots.some((l) => l.id === n.lot)) return { linked: 'lot', onOpen: () => openLot(n.lot!) };
    return {};
  };

  return (
    <Card className="flex flex-col">
      <CardHeader
        title={
          <span className="flex items-center gap-2">
            <Icon name="scan-search" size={16} className="text-[var(--fg-muted)]" />
            NIR 분석 현황
            <span className="tnum text-[0.78rem] font-normal text-[var(--fg-subtle)]">{nir.length}개 라인</span>
          </span>
        }
      />
      <CardBody className="flex flex-col gap-3">
        {nirDown ? (
          <div className="flex items-center gap-2 rounded-lg border border-[var(--red)]/40 bg-[var(--red-soft)] px-3 py-2 text-[0.8rem] font-medium text-[var(--fg)]">
            <Icon name="scan-search" size={14} className="shrink-0 text-[var(--red)]" />
            NIR 분석이 중단되었습니다 — 재질 분석 비활성 (Vision 선별은 유지)
          </div>
        ) : null}

        {nir.length === 0 ? (
          <div className="grid place-items-center py-10 text-[0.86rem] text-[var(--fg-muted)]">NIR 분석 데이터가 없습니다.</div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {pageNir.map((n) => {
              const link = linkFor(n);
              return <NirCard key={n.id} n={n} dim={nirDown} onOpen={link.onOpen} linked={link.linked} />;
            })}
          </div>
        )}

        {pageCount > 1 ? (
          <div className="flex items-center justify-center gap-1.5">
            <button
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={cur === 0}
              className="grid h-7 w-7 place-items-center rounded-md border border-[var(--border)] text-[var(--fg-muted)] transition-colors hover:bg-[var(--surface-2)] disabled:opacity-40 disabled:hover:bg-transparent"
            >
              <Icon name="chevron-right" size={14} className="rotate-180" />
            </button>
            <span className="tnum px-1 text-[0.74rem] font-medium text-[var(--fg-muted)]">{cur + 1} / {pageCount}</span>
            <button
              onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
              disabled={cur >= pageCount - 1}
              className="grid h-7 w-7 place-items-center rounded-md border border-[var(--border)] text-[var(--fg-muted)] transition-colors hover:bg-[var(--surface-2)] disabled:opacity-40 disabled:hover:bg-transparent"
            >
              <Icon name="chevron-right" size={14} />
            </button>
          </div>
        ) : null}

        <div className="flex items-center gap-1.5 border-t border-[var(--border)] pt-2.5 text-[0.72rem] text-[var(--fg-subtle)]">
          <Icon name="info" size={12} className="shrink-0" />
          NIR: 근적외선 분석을 이용한 재질 분류 기술
        </div>
      </CardBody>
    </Card>
  );
}
