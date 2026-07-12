/**
 * ============================================================================
 * 파일: src/modules/resource/components/KpiModal.tsx
 * 목적: KPI 카드 클릭 시 열리는 상세 목록 모달
 * 설명: ⑤선별 이상 → 미처리 이벤트 목록, ④SRF 생산량 → SRF 생산 LOT 목록을
 *       보여준다. 각 목록의 필터 술어는 KPI 파생 술어(deriveKpi)와 1:1 동일하게
 *       맞춰, 목록 행 수/합계 = 카드 숫자가 되도록 한다. (투입량·회수율·금속·CO₂
 *       카드는 흐름·추세 모달로 연결하므로 여기서 다루지 않는다.)
 * 주요 export: KpiModal
 * ============================================================================
 */
import type { ReactNode } from 'react';
import { Modal } from '@/shared/ui/Modal';
import { DataTable } from '@/shared/ui/DataTable';
import { useRcStore } from '../store';
import { OPEN_STATUS } from '../mock';
import { eventColumnsCompact } from './RcEvents';
import { srfColumns } from './SrfSection';

function Empty({ text }: { text: string }) {
  return <div className="py-10 text-center text-[0.88rem] text-[var(--fg-muted)]">{text}</div>;
}

export function KpiModal() {
  const kpiFilter = useRcStore((s) => s.kpiFilter);
  const setKpiFilter = useRcStore((s) => s.setKpiFilter);
  const events = useRcStore((s) => s.data.events);
  const srfLots = useRcStore((s) => s.data.srfLots);
  const openEvent = useRcStore((s) => s.openEvent);
  const openSrf = useRcStore((s) => s.openSrf);

  if (!kpiFilter) return null;
  const close = () => setKpiFilter(null);

  let title: ReactNode;
  let body: ReactNode;
  let badge = '';

  if (kpiFilter === 'fault') {
    // KPI 파생과 동일 술어: 선별 이상 = 미처리(OPEN) 이벤트
    const rows = events.filter((e) => OPEN_STATUS.includes(e.status));
    title = '선별 이상 (미처리 이벤트)';
    badge = `${rows.length}건`;
    body = rows.length
      ? <div className="-mx-1"><DataTable columns={eventColumnsCompact} rows={rows} align="center" onRowClick={(r) => { close(); openEvent(r.id); }} /></div>
      : <Empty text="미처리 선별 이벤트가 없습니다." />;
  } else {
    // SRF 생산 LOT 전체 (규격 적합/검사 대기 합계 = KPI 보조 값)
    const total = srfLots.reduce((a, l) => a + l.amount, 0);
    title = 'SRF 생산 LOT';
    badge = `${srfLots.length} LOT · ${total.toLocaleString('en-US')} t`;
    body = srfLots.length
      ? <div className="-mx-1"><DataTable columns={srfColumns} rows={srfLots} align="center" onRowClick={(r) => { close(); openSrf(r.id); }} /></div>
      : <Empty text="생산된 SRF LOT이 없습니다." />;
  }

  const width = kpiFilter === 'fault' ? 'w-[1040px]' : 'w-[1160px]';

  return (
    <Modal open onClose={close} widthClass={width} title={
      <span className="flex items-center gap-2">
        {title}
        <span className="tnum rounded-md bg-[var(--surface-2)] px-1.5 py-0.5 text-[0.74rem] font-semibold text-[var(--fg-muted)]">{badge}</span>
      </span>
    }>
      {body}
      <p className="mt-2 text-[0.72rem] text-[var(--fg-subtle)]">행을 선택하면 상세 {kpiFilter === 'fault' ? '이벤트 드로어' : 'SRF LOT'}가 열립니다.</p>
    </Modal>
  );
}
