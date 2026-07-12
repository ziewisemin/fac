/**
 * ============================================================================
 * 파일: src/modules/safety/components/KpiModal.tsx
 * 목적: KPI 카드 클릭 시 열리는 상세 모달
 * 설명: 긴급/PPE/위험구역 진입/미처리 → 해당 이벤트 목록, 무사고 일수 → 사고·
 *       Near Miss 이력과 목표 진행률 요약을 보여준다. 이벤트 행 클릭 시 상세
 *       드로어로 이어진다.
 * 주요 export: KpiModal
 * ============================================================================
 */
import type { ReactNode } from 'react';
import { Modal } from '@/shared/ui/Modal';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { StatusPill } from '@/shared/ui/StatusPill';
import { useSafetyStore } from '../store';
import { OPEN_STATUS, INCIDENT_TYPE, type Incident } from '../mock';
import { eventColumns } from './LiveEvents';

const TITLES: Record<string, string> = {
  urgent: '긴급 안전 이벤트',
  ppe: 'PPE 위반 이벤트',
  intrusion: '위험구역 무단 진입 이벤트',
  open: '미처리 안전 이벤트',
  accidentFree: '무사고 현황 · 사고 이력',
};

const incidentCols: Column<Incident>[] = [
  { header: '발생일', cell: (r) => <span className="tnum whitespace-nowrap text-[var(--fg-muted)]">{r.date}</span> },
  { header: '유형', cell: (r) => <StatusPill tone={INCIDENT_TYPE[r.kind].tone as never}>{INCIDENT_TYPE[r.kind].label}</StatusPill> },
  { header: '구역', cell: (r) => <span className="whitespace-nowrap">{r.zone}</span> },
  { header: '내용', cell: (r) => <span className="whitespace-nowrap">{r.summary}</span> },
  { header: '즉시 조치', cell: (r) => <span className="whitespace-nowrap text-[var(--fg-muted)]">{r.action}</span> },
];

export function KpiModal() {
  const kpiFilter = useSafetyStore((s) => s.kpiFilter);
  const setKpiFilter = useSafetyStore((s) => s.setKpiFilter);
  const events = useSafetyStore((s) => s.data.events);
  const incidents = useSafetyStore((s) => s.data.incidents);
  const kpi = useSafetyStore((s) => s.data.kpi);
  const openEvent = useSafetyStore((s) => s.openEvent);

  if (!kpiFilter) return null;
  const close = () => setKpiFilter(null);
  const toDrawer = (id: string) => { setKpiFilter(null); openEvent(id); };

  let body: ReactNode;
  let count = 0;

  if (kpiFilter === 'accidentFree') {
    const af = kpi.accidentFree;
    const pct = Math.min(100, Math.round((af.days / af.goal) * 100));
    count = incidents.length;
    body = (
      <div className="grid gap-4">
        {/* 목표 진행률 */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="grid grid-cols-2 gap-3 text-center sm:grid-cols-4">
            <div><div className="text-[0.72rem] text-[var(--fg-subtle)]">현재 무사고</div><div className="tnum text-[1.3rem] font-semibold text-[var(--green)]">{af.days}일</div></div>
            <div><div className="text-[0.72rem] text-[var(--fg-subtle)]">목표</div><div className="tnum text-[1.3rem] font-semibold">{af.goal}일</div></div>
            <div><div className="text-[0.72rem] text-[var(--fg-subtle)]">최장 기록</div><div className="tnum text-[1.3rem] font-semibold">{af.best}일</div></div>
            <div><div className="text-[0.72rem] text-[var(--fg-subtle)]">최근 Near Miss</div><div className="tnum text-[0.95rem] font-semibold">{af.lastNearMiss}</div></div>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-[var(--surface-2)]">
            <div className="h-full rounded-full" style={{ width: `${pct}%`, background: 'var(--green)' }} />
          </div>
          <div className="mt-1 flex justify-between text-[0.7rem] text-[var(--fg-subtle)]">
            <span>최근 사고일 {af.lastAccident}</span>
            <span className="tnum">목표 대비 {pct}%</span>
          </div>
        </div>
        {/* 사고·Near Miss 이력 */}
        <div>
          <div className="mb-1.5 text-[0.8rem] font-semibold">사고·Near Miss 이력 <span className="tnum font-normal text-[var(--fg-muted)]" title="Near Miss: 실제 사고로 이어지지 않았지만 사고 가능성이 있었던 상황">{incidents.length}건</span></div>
          {incidents.length ? <div className="-mx-1"><DataTable columns={incidentCols} rows={incidents} align="center" /></div> : <Empty text="기록된 사고·Near Miss가 없습니다." />}
        </div>
      </div>
    );
  } else {
    const rows =
      kpiFilter === 'urgent' ? events.filter((e) => e.severity === 'urgent' && OPEN_STATUS.includes(e.status))
      : kpiFilter === 'ppe' ? events.filter((e) => e.type === 'ppe')
      : kpiFilter === 'intrusion' ? events.filter((e) => e.type === 'intrusion')
      : events.filter((e) => OPEN_STATUS.includes(e.status));
    count = rows.length;
    body = rows.length
      ? <div className="-mx-1"><DataTable columns={eventColumns} rows={rows} align="center" onRowClick={(r) => toDrawer(r.id)} /></div>
      : <Empty text="해당 이벤트가 없습니다." />;
  }

  return (
    <Modal open onClose={close} widthClass="w-[920px]" title={
      <span className="flex items-center gap-2">
        {TITLES[kpiFilter]}
        <span className="tnum rounded-md bg-[var(--surface-2)] px-1.5 py-0.5 text-[0.74rem] font-semibold text-[var(--fg-muted)]">{count}건</span>
      </span>
    }>
      {body}
    </Modal>
  );
}

function Empty({ text }: { text: string }) {
  return <div className="py-10 text-center text-[0.88rem] text-[var(--fg-muted)]">{text}</div>;
}
