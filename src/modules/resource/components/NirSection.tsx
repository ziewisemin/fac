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
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { StatusPill } from '@/shared/ui/StatusPill';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { useRcStore } from '../store';
import { NIR_STATUS, OPEN_STATUS, type NirReading } from '../mock';
import { ConfBar } from './bits';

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

/** 라벨 + 값 소형 표기 */
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-[0.7rem] text-[var(--fg-subtle)]">{label}</span>
      <span className="text-[0.82rem] font-medium text-[var(--fg)]">{children}</span>
    </div>
  );
}

/** 단일 NIR 판독 카드 */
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
        'flex flex-col gap-3 rounded-xl border p-3.5 text-left transition-all',
        over ? 'border-[var(--amber)]/60 bg-[var(--amber-soft)]' : 'border-[var(--border)] bg-[var(--surface)]',
        clickable && 'cursor-pointer hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)]',
        dim && 'pointer-events-none opacity-50',
      )}
    >
      {/* 헤더: 라인 + 센서 상태 */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <span className="flex items-center gap-1.5 text-[0.86rem] font-semibold text-[var(--fg)]">
            <Icon name="scan-search" size={14} className="text-[var(--fg-muted)]" />
            {n.line}
          </span>
          <span className="text-[0.76rem] text-[var(--fg-muted)]">현재 원료 · {n.material}</span>
        </div>
        <StatusPill tone={st.tone as never}>{st.label}</StatusPill>
      </div>

      {/* 재질 구성 */}
      <div className="flex flex-col gap-1.5">
        <span className="text-[0.72rem] text-[var(--fg-subtle)]">재질 구성</span>
        <CompositionBar pvc={n.pvc} pet={n.pet} pe={n.pe} etc={n.etc} />
      </div>

      {/* 신뢰도 + 스펙트럼 */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <span className="text-[0.7rem] text-[var(--fg-subtle)]">분류 신뢰도</span>
          <ConfBar value={n.confidence} />
        </div>
        <div className="flex flex-col items-end gap-0.5">
          <span className="text-[0.7rem] text-[var(--fg-subtle)]">스펙트럼 품질</span>
          <span className="tnum text-[0.82rem] font-semibold" style={{ color: `var(--${sp.tone})` }}>{sp.label}</span>
        </div>
      </div>

      {/* 교정/수신 */}
      <div className="grid grid-cols-2 gap-2 border-t border-[var(--border)] pt-2.5">
        <Field label="마지막 교정일"><span className="tnum">{n.lastCal}</span></Field>
        <Field label="마지막 수신"><span className="tnum">{n.lastRecv}</span></Field>
      </div>

      {/* 기준 초과 경고 */}
      {over ? (
        <div className="flex flex-col gap-1.5 rounded-lg border border-[var(--red)]/40 bg-[var(--red-soft)] px-3 py-2.5 text-[0.78rem]">
          <span className="flex items-center gap-1.5 font-semibold text-[var(--red)]">
            <Icon name="alert-triangle" size={13} className="shrink-0" />PVC 함량 기준 초과
          </span>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[var(--fg)]">
            <span>현재 비율 <span className="tnum font-semibold">{n.pvc}%</span></span>
            <span>허용 기준 <span className="tnum font-semibold">{n.pvcLimit}% 이하</span></span>
            <span>초과 정도 <span className="tnum font-semibold text-[var(--red)]">+{Math.round((n.pvc - n.pvcLimit) * 10) / 10}%p</span></span>
            {n.lot ? <span>관련 원료 LOT <span className="tnum font-semibold">{n.lot}</span></span> : null}
          </div>
          <span className="font-medium text-[var(--red)]">재선별 권고</span>
        </div>
      ) : null}

      {clickable ? (
        <div className="flex items-center gap-1 text-[0.7rem] font-medium text-[var(--accent)]">
          <Icon name="eye" size={11} />{linked === 'event' ? '관련 선별 이벤트 상세 보기 →' : '관련 원료 LOT 추적 →'}
        </div>
      ) : null}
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
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {nir.map((n) => {
              const link = linkFor(n);
              return <NirCard key={n.id} n={n} dim={nirDown} onOpen={link.onOpen} linked={link.linked} />;
            })}
          </div>
        )}

        <div className="flex items-center gap-1.5 border-t border-[var(--border)] pt-2.5 text-[0.72rem] text-[var(--fg-subtle)]">
          <Icon name="info" size={12} className="shrink-0" />
          NIR: 근적외선 분석을 이용한 재질 분류 기술
        </div>
      </CardBody>
    </Card>
  );
}
