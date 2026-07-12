/**
 * ============================================================================
 * 파일: src/modules/environment/components/Facilities.tsx
 * 목적: 대기오염 방지시설 상태 표(전폭) + 방지시설 상세 모달
 * 설명: 집진기·스크러버·탈황·탈질·활성탄·백필터·배기팬의 현재 상태·차압·유량·
 *       팬 전류·필터 사용 시간·예상 점검일·관련 배출구·알람을 보여준다. 행을
 *       클릭하면 상세 모달(설비 지표 + 관련 배출구 측정값 + 관련 이벤트)을 연다.
 *       설비 상태 이상은 환경 이벤트와 별도로 관리한다.
 * 주요 export: Facilities, FacilityModal, facilityColumns
 * ============================================================================
 */
import { useState } from 'react';
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { Modal } from '@/shared/ui/Modal';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { StatusPill } from '@/shared/ui/StatusPill';
import { Icon } from '@/shared/ui/Icon';
import { useEnvStore } from '../store';

const PAGE_SIZE = 6;
import { FACILITY_KIND, FACILITY_STATUS, METRIC, OPEN_STATUS, bandOf, ratioOf, type Facility } from '../mock';
import { MetricBadge } from './bits';

/** 필터 사용률(%) — 사용 시간/권장 교체 시간 */
function filterPct(f: Facility): number | null {
  return f.filterLimit > 0 ? Math.round((f.filterHours / f.filterLimit) * 100) : null;
}

export const facilityColumns: Column<Facility>[] = [
  { header: '설비명', cell: (r) => <span className="whitespace-nowrap font-medium">{r.name}</span> },
  { header: '종류', cell: (r) => <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[var(--fg-muted)]"><Icon name={FACILITY_KIND[r.kind].icon} size={13} />{FACILITY_KIND[r.kind].label}</span> },
  { header: '연결 공정', cell: (r) => <span className="whitespace-nowrap text-[var(--fg-muted)]">{r.process}</span> },
  { header: '차압', cell: (r) => <span className="tnum whitespace-nowrap">{r.dp ? `${r.dp} mmAq` : '—'}</span> },
  { header: '유량', cell: (r) => <span className="tnum whitespace-nowrap text-[var(--fg-muted)]">{r.flow} m³/min</span> },
  {
    header: '필터 사용',
    cell: (r) => {
      const p = filterPct(r);
      if (p == null) return <span className="text-[var(--fg-subtle)]">—</span>;
      return <span className="tnum whitespace-nowrap font-medium" style={{ color: p >= 95 ? 'var(--red)' : p >= 80 ? 'var(--amber)' : 'var(--fg)' }}>{p}%</span>;
    },
  },
  { header: '예상 점검일', cell: (r) => <span className="tnum whitespace-nowrap text-[var(--fg-muted)]">{r.nextInspect}</span> },
  { header: '관련 배출구', cell: (r) => <span className="whitespace-nowrap text-[var(--fg-muted)]">{r.relatedPoint}</span> },
  { header: '상태', cell: (r) => <StatusPill tone={FACILITY_STATUS[r.status].tone as never}>{FACILITY_STATUS[r.status].label}</StatusPill> },
];

export function Facilities() {
  const facilities = useEnvStore((s) => s.data.facilities);
  const openFacility = useEnvStore((s) => s.openFacility);
  const [page, setPage] = useState(0);
  const warn = facilities.filter((f) => f.status !== 'ok').length;

  const pages = Math.max(1, Math.ceil(facilities.length / PAGE_SIZE));
  const safePage = Math.min(page, pages - 1);
  const rows = facilities.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);

  return (
    <Card className="flex flex-col">
      <CardHeader
        title={<span className="flex items-center gap-2"><Icon name="wind" size={16} className="text-[var(--fg-muted)]" />대기오염 방지시설 상태<span className="tnum text-[0.78rem] font-normal text-[var(--fg-subtle)]">{facilities.length}대</span></span>}
        actions={warn > 0 ? <span className="tnum text-[0.74rem] font-semibold text-[var(--amber)]">점검 권고 {warn}대</span> : <span className="text-[0.74rem] text-[var(--green)]">전체 정상</span>}
      />
      <CardBody className="flex flex-col p-1">
        {facilities.length === 0 ? (
          <div className="grid place-items-center py-10 text-[0.86rem] text-[var(--fg-muted)]">표시할 방지시설이 없습니다.</div>
        ) : (
          <>
            <DataTable columns={facilityColumns} rows={rows} align="center" onRowClick={(r) => openFacility(r.id)} />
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

/* ── 방지시설 상세 모달 ──────────────────────────────────────────────────── */

function Stat({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2.5 text-center">
      <div className="text-[0.7rem] text-[var(--fg-subtle)]">{label}</div>
      <div className="tnum mt-0.5 text-[0.9rem] font-semibold" style={tone ? { color: `var(--${tone})` } : undefined}>{value}</div>
    </div>
  );
}

export function FacilityModal() {
  const id = useEnvStore((s) => s.facilityModalId);
  const facilities = useEnvStore((s) => s.data.facilities);
  const measurements = useEnvStore((s) => s.data.measurements);
  const events = useEnvStore((s) => s.data.events);
  const close = useEnvStore((s) => s.closeFacility);
  const openEvent = useEnvStore((s) => s.openEvent);
  const openModal = useEnvStore((s) => s.openModal);

  const f = facilities.find((x) => x.id === id);
  if (!f) return null;
  const st = FACILITY_STATUS[f.status];
  const p = filterPct(f);
  const relMeasures = measurements.filter((m) => m.point === f.relatedPoint);
  const relEvents = events.filter((e) => e.facilityId === f.id);
  const openCount = relEvents.filter((e) => OPEN_STATUS.includes(e.status)).length;

  return (
    <Modal
      open onClose={close} widthClass="w-[860px]"
      title={
        <span className="flex items-center gap-2">
          <Icon name={FACILITY_KIND[f.kind].icon} size={16} />
          {f.name}
          <span className="text-[0.82rem] font-medium text-[var(--fg-muted)]">{FACILITY_KIND[f.kind].label} · {f.process}</span>
          <StatusPill tone={st.tone as never}>{st.label}</StatusPill>
        </span>
      }
      footer={
        <>
          <button onClick={close} className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-[0.84rem] font-medium hover:bg-[var(--surface-2)]">닫기</button>
          <button onClick={() => { openModal('workorder', relEvents[0] ? { eventId: relEvents[0].id } : undefined); }} className="rounded-lg px-3.5 py-2 text-[0.84rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>작업 지시 생성</button>
        </>
      }
    >
      <div className="grid gap-4">
        {/* 설비 지표 */}
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          <Stat label="차압" value={f.dp ? `${f.dp} mmAq` : '—'} tone={f.status === 'dpHigh' ? 'amber' : undefined} />
          <Stat label="유량" value={`${f.flow} m³/min`} tone={f.status === 'flowLow' ? 'amber' : undefined} />
          <Stat label="팬 전류" value={`${f.fanCurrent} A`} tone={f.status === 'fanFault' ? 'red' : undefined} />
          <Stat label="필터 사용" value={p == null ? '—' : `${p}% (${f.filterHours}h)`} tone={p != null && p >= 95 ? 'red' : p != null && p >= 80 ? 'amber' : undefined} />
          <Stat label="예상 점검일" value={f.nextInspect} />
          <Stat label="관련 배출구" value={f.relatedPoint} />
          <Stat label="미처리 이벤트" value={`${openCount}건`} tone={openCount > 0 ? 'red' : undefined} />
        </div>

        {f.alarm ? (
          <div className="flex items-center gap-2 rounded-lg border border-[var(--amber)]/40 bg-[var(--amber-soft)] px-3 py-2 text-[0.8rem] font-medium">
            <Icon name="alert-triangle" size={14} className="text-[var(--amber)]" />
            {f.alarm} — 설비 상태 이상은 환경 이벤트와 별도로 관리됩니다.
          </div>
        ) : null}

        {/* 관련 배출구 측정값 */}
        <div>
          <div className="mb-1.5 text-[0.8rem] font-semibold">관련 배출구 측정값 <span className="tnum font-normal text-[var(--fg-muted)]">{relMeasures.length}개</span></div>
          {relMeasures.length === 0 ? (
            <div className="rounded-lg bg-[var(--surface-2)] px-3 py-2 text-[0.8rem] text-[var(--fg-muted)]">연결된 측정값이 없습니다.</div>
          ) : (
            <div className="grid gap-1.5 sm:grid-cols-2">
              {relMeasures.map((m) => (
                <div key={m.id} className="flex items-center justify-between rounded-lg border border-[var(--border)] px-3 py-2 text-[0.8rem]">
                  <MetricBadge item={m.item} size={13} />
                  <span className="flex items-center gap-2">
                    <span className="tnum font-semibold">{m.value}{METRIC[m.item].unit}</span>
                    <span className="tnum text-[0.72rem]" style={{ color: `var(--${['exceed', 'caution'].includes(bandOf(m)) ? 'red' : bandOf(m) === 'near' ? 'amber' : 'green'})` }}>{ratioOf(m)}%</span>
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 관련 이벤트 */}
        {relEvents.length > 0 ? (
          <div>
            <div className="mb-1.5 text-[0.8rem] font-semibold">관련 환경 이벤트 <span className="tnum font-normal text-[var(--fg-muted)]">{relEvents.length}건</span></div>
            <div className="grid gap-1.5">
              {relEvents.slice(0, 4).map((e) => (
                <button key={e.id} onClick={() => { close(); openEvent(e.id); }} className="flex items-center justify-between rounded-lg border border-[var(--border)] px-3 py-2 text-[0.8rem] hover:bg-[var(--surface-2)]">
                  <span className="flex items-center gap-2"><span className="tnum text-[var(--fg-subtle)]">{e.time}</span>{e.point} · {METRIC[e.item].short}</span>
                  <span className="tnum text-[var(--fg-muted)]">{e.value}{METRIC[e.item].unit} · {e.ratio}%</span>
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </Modal>
  );
}
