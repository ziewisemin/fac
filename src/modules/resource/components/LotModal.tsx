/**
 * ============================================================================
 * 파일: src/modules/resource/components/LotModal.tsx
 * 목적: 원료·제품 LOT 추적 상세 모달
 * 설명: 원료 LOT(공급처·반입일·원료 유형·중량·수분·성분·위험물 감지·투입 라인·투입
 *       시각)과 생산 LOT(생산 제품·생산량·선별 라인·품질 검사·관련 원료 LOT·출하
 *       상태)을 보여준다. 관련 LOT을 클릭해 원료 LOT ↔ 생산 LOT을 양방향 추적할 수
 *       있다. 위험물 감지 원료는 강조한다.
 * 주요 export: LotModal
 * ============================================================================
 */
import { Modal } from '@/shared/ui/Modal';
import { StatusPill } from '@/shared/ui/StatusPill';
import { Icon } from '@/shared/ui/Icon';
import { useRcStore } from '../store';
import { MATERIAL, QC_STATE, SHIP_STATE, type Lot } from '../mock';

function Row({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] py-1.5 last:border-0 text-[0.82rem]">
      <span className="text-[var(--fg-subtle)]">{label}</span>
      <span className="font-medium" style={tone ? { color: `var(--${tone})` } : undefined}>{value}</span>
    </div>
  );
}

export function LotModal() {
  const id = useRcStore((s) => s.lotModalId);
  const lots = useRcStore((s) => s.data.lots);
  const close = useRcStore((s) => s.closeLot);
  const openLot = useRcStore((s) => s.openLot);
  const openSrf = useRcStore((s) => s.openSrf);
  const srfLots = useRcStore((s) => s.data.srfLots);

  const l = lots.find((x) => x.id === id);
  if (!l) return null;
  const isMaterial = l.type === 'material';

  // 이 원료 LOT을 사용한 생산 LOT (원료 → 생산 방향)
  const producedFrom: Lot[] = isMaterial ? lots.filter((x) => x.type === 'product' && x.relatedLots?.includes(l.id)) : [];
  const producedSrf = isMaterial ? srfLots.filter((x) => x.materialLots.includes(l.id)) : [];

  const openRelated = (rid: string) => {
    if (lots.some((x) => x.id === rid)) { close(); openLot(rid); }
    else if (srfLots.some((x) => x.id === rid)) { close(); openSrf(rid); }
  };

  return (
    <Modal
      open onClose={close} widthClass="w-[640px]"
      title={
        <span className="flex items-center gap-2">
          <Icon name={isMaterial ? 'boxes' : 'flame'} size={16} />
          <span className="tnum">{l.id}</span>
          <span className="text-[0.82rem] font-medium text-[var(--fg-muted)]">{isMaterial ? '원료 LOT' : '생산 LOT'}</span>
          {l.hazard ? <StatusPill tone="red">위험물 감지</StatusPill> : null}
        </span>
      }
      footer={<button onClick={close} className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-[0.84rem] font-medium hover:bg-[var(--surface-2)]">닫기</button>}
    >
      <div className="grid gap-4">
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1">
          {isMaterial ? (
            <>
              <Row label="공급처" value={l.supplier ?? '—'} />
              <Row label="반입일" value={l.inboundDate ?? '—'} />
              <Row label="원료 유형" value={l.material ? MATERIAL[l.material].label : '—'} />
              <Row label="중량" value={l.weight != null ? `${l.weight} t` : '—'} />
              <Row label="수분" value={l.moisture != null ? `${l.moisture}%` : '—'} />
              <Row label="주요 성분" value={l.composition ?? '—'} />
              <Row label="위험물 감지" value={l.hazard ? '감지됨 — 안전 확인 필요' : '없음'} tone={l.hazard ? 'red' : 'green'} />
              <Row label="투입 라인" value={l.feedLine ?? '—'} />
              <Row label="투입 시각" value={l.feedTime ?? '—'} />
            </>
          ) : (
            <>
              <Row label="생산 제품" value={l.product ?? '—'} />
              <Row label="생산량" value={l.output != null ? `${l.output} t` : '—'} />
              <Row label="선별 라인" value={l.line ?? '—'} />
              <Row label="품질 검사" value={l.qc ? QC_STATE[l.qc].label : '—'} tone={l.qc ? QC_STATE[l.qc].tone : undefined} />
              <Row label="출하 상태" value={l.ship ? SHIP_STATE[l.ship].label : '—'} tone={l.ship ? SHIP_STATE[l.ship].tone : undefined} />
            </>
          )}
        </div>

        {/* 관련 LOT 추적 */}
        {!isMaterial && l.relatedLots && l.relatedLots.length > 0 ? (
          <div>
            <div className="mb-1.5 text-[0.8rem] font-semibold">관련 원료 LOT <span className="tnum font-normal text-[var(--fg-muted)]">{l.relatedLots.length}건</span></div>
            <div className="flex flex-wrap gap-1.5">
              {l.relatedLots.map((r) => (
                <button key={r} onClick={() => openRelated(r)} className="tnum rounded-md border border-[var(--border)] px-2 py-1 text-[0.76rem] font-medium hover:bg-[var(--surface-2)]">{r} →</button>
              ))}
            </div>
          </div>
        ) : null}

        {isMaterial && (producedFrom.length > 0 || producedSrf.length > 0) ? (
          <div>
            <div className="mb-1.5 text-[0.8rem] font-semibold">이 원료로 생산된 LOT <span className="tnum font-normal text-[var(--fg-muted)]">{producedFrom.length + producedSrf.length}건</span></div>
            <div className="flex flex-wrap gap-1.5">
              {[...producedFrom.map((p) => p.id), ...producedSrf.map((p) => p.id)].map((r) => (
                <button key={r} onClick={() => openRelated(r)} className="tnum rounded-md border border-[var(--border)] px-2 py-1 text-[0.76rem] font-medium hover:bg-[var(--surface-2)]">{r} →</button>
              ))}
            </div>
          </div>
        ) : null}

        <p className="flex items-center gap-1.5 text-[0.72rem] text-[var(--fg-subtle)]">
          <Icon name="info" size={12} />원료 LOT ↔ 생산 LOT 양방향 추적. 실제 API 연결 시 MES·ERP LOT 완전 추적으로 확장됩니다.
        </p>
      </div>
    </Modal>
  );
}
