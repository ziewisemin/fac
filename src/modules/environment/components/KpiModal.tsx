/**
 * ============================================================================
 * 파일: src/modules/environment/components/KpiModal.tsx
 * 목적: KPI 카드 클릭 시 열리는 상세 목록 모달
 * 설명: 기준 초과/기준 근접 → 해당 측정값 목록, 방지시설 → 방지시설 목록,
 *       데이터 수집 → 센서 목록을 보여준다. 각 목록의 필터 술어는 KPI 파생
 *       술어(deriveKpi)와 1:1 동일하게 맞춰, 목록 행 수 = 카드 숫자가 되도록 한다.
 *       (분진/SOx 카드는 대표 측정값이라 추세 모달로 연결 — 여기서 다루지 않음)
 * 주요 export: KpiModal
 * ============================================================================
 */
import type { ReactNode } from 'react';
import { Modal } from '@/shared/ui/Modal';
import { DataTable } from '@/shared/ui/DataTable';
import { useEnvStore } from '../store';
import { bandOf } from '../mock';
import { measurementColumns } from './EmissionTable';
import { facilityColumns } from './Facilities';
import { sensorColumns } from './SensorTable';

const TITLES: Record<string, string> = {
  exceed: '기준 초과 측정값',
  near: '기준 근접 측정값',
  facility: '대기오염 방지시설',
  sensor: '센서·데이터 수집 상태',
};

function Empty({ text }: { text: string }) {
  return <div className="py-10 text-center text-[0.88rem] text-[var(--fg-muted)]">{text}</div>;
}

export function KpiModal() {
  const kpiFilter = useEnvStore((s) => s.kpiFilter);
  const setKpiFilter = useEnvStore((s) => s.setKpiFilter);
  const measurements = useEnvStore((s) => s.data.measurements);
  const facilities = useEnvStore((s) => s.data.facilities);
  const sensors = useEnvStore((s) => s.data.sensors);
  const events = useEnvStore((s) => s.data.events);
  const openEvent = useEnvStore((s) => s.openEvent);
  const openFacility = useEnvStore((s) => s.openFacility);

  if (!kpiFilter) return null;
  const close = () => setKpiFilter(null);

  let body: ReactNode;
  let count = 0;

  if (kpiFilter === 'exceed' || kpiFilter === 'near') {
    // KPI 파생과 동일 술어: 초과 = band==='exceed', 근접 = band∈{near,caution}
    const rows = measurements.filter((m) => {
      const b = bandOf(m);
      return kpiFilter === 'exceed' ? b === 'exceed' : b === 'near' || b === 'caution';
    });
    count = rows.length;
    // 측정값 행 클릭 → 관련 이벤트 드로어(있으면)
    const onRow = (m: (typeof rows)[number]) => {
      const ev = events.find((e) => e.point === m.point && e.item === m.item);
      if (ev) { close(); openEvent(ev.id); }
    };
    body = rows.length
      ? <div className="-mx-1"><DataTable columns={measurementColumns} rows={rows} align="center" onRowClick={onRow} /></div>
      : <Empty text={kpiFilter === 'exceed' ? '기준을 초과한 측정값이 없습니다.' : '기준에 근접한 측정값이 없습니다.'} />;
  } else if (kpiFilter === 'facility') {
    count = facilities.length;
    body = facilities.length
      ? <div className="-mx-1"><DataTable columns={facilityColumns} rows={facilities} align="center" onRowClick={(r) => { close(); openFacility(r.id); }} /></div>
      : <Empty text="표시할 방지시설이 없습니다." />;
  } else {
    count = sensors.length;
    body = sensors.length
      ? <div className="-mx-1"><DataTable columns={sensorColumns} rows={sensors} align="center" /></div>
      : <Empty text="표시할 센서가 없습니다." />;
  }

  return (
    <Modal open onClose={close} widthClass="w-[1080px]" title={
      <span className="flex items-center gap-2">
        {TITLES[kpiFilter]}
        <span className="tnum rounded-md bg-[var(--surface-2)] px-1.5 py-0.5 text-[0.74rem] font-semibold text-[var(--fg-muted)]">{count}{kpiFilter === 'facility' ? '대' : '개'}</span>
      </span>
    }>
      {body}
    </Modal>
  );
}
