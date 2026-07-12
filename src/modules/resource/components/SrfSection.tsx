/**
 * ============================================================================
 * 파일: src/modules/resource/components/SrfSection.tsx
 * 목적: SRF 생산 현황 표 + SRF 생산 LOT 상세 모달
 * 설명: SRF(고형연료제품) 생산 LOT별 생산 시각·생산량·품질 등급·발열량·수분·염소·
 *       이물 함량·검사 상태·출하 상태를 보여준다. 규격 부적합·검사 대기 LOT은 강조
 *       하고, 상세 모달에서 품질 결과·관련 원료 LOT 추적·출하 보류·재검/재선별 요청·
 *       작업 지시를 제공한다. KPI ④SRF 생산량 카드의 목록 모달이 이 표를 사용하며,
 *       규격 적합/검사 대기 합계가 KPI 보조 값과 일치한다.
 * 주요 export: SrfSection, srfColumns
 * ============================================================================
 */
import { useState } from 'react';
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { Modal } from '@/shared/ui/Modal';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { StatusPill } from '@/shared/ui/StatusPill';
import { Icon } from '@/shared/ui/Icon';
import { useRcStore } from '../store';
import { QC_STATE, SHIP_STATE, type SrfLot } from '../mock';

const PAGE_SIZE = 6;

export const srfColumns: Column<SrfLot>[] = [
  { header: '생산 LOT', cell: (r) => <span className="tnum whitespace-nowrap font-medium">{r.id}</span> },
  { header: '생산 시각', cell: (r) => <span className="tnum whitespace-nowrap text-[var(--fg-muted)]">{r.time}</span> },
  { header: '생산량', cell: (r) => <span className="tnum whitespace-nowrap font-semibold">{r.amount}<span className="ml-0.5 text-[0.72rem] font-normal text-[var(--fg-muted)]">t</span></span> },
  { header: '품질 등급', cell: (r) => <span className="whitespace-nowrap">{r.grade}</span> },
  { header: '발열량', cell: (r) => <span className="tnum whitespace-nowrap text-[var(--fg-muted)]">{r.calorie > 0 ? `${r.calorie.toLocaleString('en-US')} kcal/kg` : '—'}</span> },
  { header: '수분', cell: (r) => <span className="tnum whitespace-nowrap text-[var(--fg-muted)]">{r.qc === 'waiting' ? '—' : `${r.moisture}%`}</span> },
  {
    header: '염소',
    cell: (r) => <span className="tnum whitespace-nowrap" style={{ color: r.chlorine >= 0.5 ? 'var(--red)' : 'var(--fg-muted)' }}>{r.qc === 'waiting' ? '—' : `${r.chlorine}%`}</span>,
  },
  { header: '이물', cell: (r) => <span className="tnum whitespace-nowrap text-[var(--fg-muted)]">{r.qc === 'waiting' ? '—' : `${r.foreign}%`}</span> },
  { header: '검사 상태', cell: (r) => <StatusPill tone={QC_STATE[r.qc].tone as never}>{QC_STATE[r.qc].label}</StatusPill> },
  { header: '출하 상태', cell: (r) => <StatusPill tone={SHIP_STATE[r.ship].tone as never}>{SHIP_STATE[r.ship].label}</StatusPill> },
];

export function SrfSection() {
  const srfLots = useRcStore((s) => s.data.srfLots);
  const openSrf = useRcStore((s) => s.openSrf);
  const [page, setPage] = useState(0);
  const total = srfLots.reduce((a, l) => a + l.amount, 0);
  const hold = srfLots.filter((l) => l.ship === 'hold' || l.qc === 'fail').length;

  const pages = Math.max(1, Math.ceil(srfLots.length / PAGE_SIZE));
  const safePage = Math.min(page, pages - 1);
  const rows = srfLots.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);

  return (
    <Card className="flex flex-col">
      <CardHeader
        title={<span className="flex items-center gap-2"><Icon name="flame" size={16} className="text-[var(--fg-muted)]" />SRF 생산 현황<span className="tnum text-[0.78rem] font-normal text-[var(--fg-subtle)]">{srfLots.length} LOT · {total.toLocaleString('en-US')} t</span></span>}
        actions={hold > 0 ? <span className="tnum text-[0.74rem] font-semibold text-[var(--red)]">출하 보류·부적합 {hold}건</span> : <span className="text-[0.74rem] text-[var(--green)]">규격 적합</span>}
      />
      <CardBody className="flex flex-col p-1">
        {srfLots.length === 0 ? (
          <div className="grid place-items-center py-10 text-[0.86rem] text-[var(--fg-muted)]">생산된 SRF LOT이 없습니다.</div>
        ) : (
          <>
            <DataTable columns={srfColumns} rows={rows} align="center" onRowClick={(r) => openSrf(r.id)} />
            {pages > 1 ? (
              <div className="mt-2 flex items-center justify-end gap-2 px-3 text-[0.78rem]">
                <button onClick={() => setPage(Math.max(0, safePage - 1))} disabled={safePage === 0} className="rounded-md border border-[var(--border)] px-2 py-1 disabled:opacity-40">이전</button>
                <span className="tnum text-[var(--fg-muted)]">{safePage + 1} / {pages}</span>
                <button onClick={() => setPage(Math.min(pages - 1, safePage + 1))} disabled={safePage >= pages - 1} className="rounded-md border border-[var(--border)] px-2 py-1 disabled:opacity-40">다음</button>
              </div>
            ) : null}
          </>
        )}
      </CardBody>
    </Card>
  );
}

/* ── SRF 생산 LOT 상세 모달 ──────────────────────────────────────────────── */

function Stat({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2.5 text-center">
      <div className="text-[0.7rem] text-[var(--fg-subtle)]">{label}</div>
      <div className="tnum mt-0.5 text-[0.9rem] font-semibold" style={tone ? { color: `var(--${tone})` } : undefined}>{value}</div>
    </div>
  );
}

export function SrfModal() {
  const id = useRcStore((s) => s.srfModalId);
  const srfLots = useRcStore((s) => s.data.srfLots);
  const lots = useRcStore((s) => s.data.lots);
  const close = useRcStore((s) => s.closeSrf);
  const openLot = useRcStore((s) => s.openLot);
  const openModal = useRcStore((s) => s.openModal);
  const notify = useRcStore((s) => s.notify);

  const l = srfLots.find((x) => x.id === id);
  if (!l) return null;
  const waiting = l.qc === 'waiting';

  return (
    <Modal
      open onClose={close} widthClass="w-[760px]"
      title={
        <span className="flex items-center gap-2">
          <Icon name="flame" size={16} />
          {l.id}
          <span className="text-[0.82rem] font-medium text-[var(--fg-muted)]">SRF {l.grade} · {l.amount} t</span>
          <StatusPill tone={QC_STATE[l.qc].tone as never}>{QC_STATE[l.qc].label}</StatusPill>
          <StatusPill tone={SHIP_STATE[l.ship].tone as never}>{SHIP_STATE[l.ship].label}</StatusPill>
        </span>
      }
      footer={
        <>
          <button onClick={close} className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-[0.84rem] font-medium hover:bg-[var(--surface-2)]">닫기</button>
          <button onClick={() => notify('출하 보류 처리되었습니다. (Mock)')} className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-[0.84rem] font-medium hover:bg-[var(--surface-2)]">출하 보류</button>
          <button onClick={() => { close(); openModal('workorder'); }} className="rounded-lg px-3.5 py-2 text-[0.84rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>{waiting ? '품질 재검 요청' : '재선별 요청'}</button>
        </>
      }
    >
      <div className="grid gap-4">
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          <Stat label="생산량" value={`${l.amount} t`} />
          <Stat label="생산 시각" value={l.time} />
          <Stat label="품질 등급" value={l.grade} />
          <Stat label="발열량" value={l.calorie > 0 ? `${l.calorie.toLocaleString('en-US')}` : '—'} />
          <Stat label="수분" value={waiting ? '검사 대기' : `${l.moisture}%`} />
          <Stat label="염소" value={waiting ? '검사 대기' : `${l.chlorine}%`} tone={l.chlorine >= 0.5 ? 'red' : undefined} />
          <Stat label="이물 함량" value={waiting ? '검사 대기' : `${l.foreign}%`} />
          <Stat label="출하 상태" value={SHIP_STATE[l.ship].label} tone={l.ship === 'hold' ? 'red' : undefined} />
        </div>

        {l.qc === 'fail' ? (
          <div className="flex items-center gap-2 rounded-lg border border-[var(--red)]/40 bg-[var(--red-soft)] px-3 py-2 text-[0.8rem] font-medium text-[var(--red)]">
            <Icon name="alert-triangle" size={14} />규격 부적합 — 출하 보류 후 재선별·재검이 필요합니다. 관련 원료 LOT의 PVC·염소 함량을 확인하세요.
          </div>
        ) : waiting ? (
          <div className="flex items-center gap-2 rounded-lg border border-[var(--amber)]/40 bg-[var(--amber-soft)] px-3 py-2 text-[0.8rem] font-medium">
            <Icon name="clock" size={14} className="text-[var(--amber)]" />품질 검사 대기 중 — 검사 완료 전까지 출하가 보류됩니다.
          </div>
        ) : null}

        <div>
          <div className="mb-1.5 text-[0.8rem] font-semibold">관련 원료 LOT <span className="tnum font-normal text-[var(--fg-muted)]">{l.materialLots.length}건</span></div>
          <div className="flex flex-wrap gap-1.5">
            {l.materialLots.map((m) => {
              const known = lots.some((x) => x.id === m);
              return (
                <button key={m} onClick={() => known && (close(), openLot(m))} disabled={!known} className="tnum rounded-md border border-[var(--border)] px-2 py-1 text-[0.76rem] font-medium hover:bg-[var(--surface-2)] disabled:cursor-default disabled:opacity-60">
                  {m}{known ? ' →' : ''}
                </button>
              );
            })}
          </div>
          <p className="mt-2 flex items-center gap-1.5 text-[0.72rem] text-[var(--fg-subtle)]">
            <Icon name="info" size={12} />생산 LOT → 원료 LOT 추적으로 부적합 원인을 역추적할 수 있습니다.
          </p>
        </div>
      </div>
    </Modal>
  );
}
