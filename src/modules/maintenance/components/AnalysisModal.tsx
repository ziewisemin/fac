/**
 * ============================================================================
 * 파일: src/modules/maintenance/components/AnalysisModal.tsx
 * 목적: 주요 이상 원인 / 설비 위험 분포 드릴다운 모달
 * 설명:
 *   - 이상 원인(causeFilter) 클릭 → 해당 고장모드의 알람 목록.
 *   - 위험 분포(riskFilter) 클릭 → 해당 알람 등급의 설비 목록.
 *   - 행 클릭 시 설비 상세 드로어로 이어진다.
 * 주요 export: AnalysisModal
 * ============================================================================
 */
import { Modal } from '@/shared/ui/Modal';
import { DataTable } from '@/shared/ui/DataTable';
import { useMaintStore } from '../store';
import { GRADE } from '../mock';
import { assetCols } from './KpiModal';
import { alarmColumns } from './EventsSchedule';

export function AnalysisModal() {
  const causeFilter = useMaintStore((s) => s.causeFilter);
  const riskFilter = useMaintStore((s) => s.riskFilter);
  const setCause = useMaintStore((s) => s.setCauseFilter);
  const setRisk = useMaintStore((s) => s.setRiskFilter);
  const assets = useMaintStore((s) => s.data.assets);
  const alarms = useMaintStore((s) => s.data.alarms);
  const openAsset = useMaintStore((s) => s.openAsset);

  // 위험 분포 드릴다운 (설비 목록)
  if (riskFilter) {
    const rows = assets.filter((a) => a.grade === riskFilter).slice().sort((a, b) => a.health - b.health);
    const close = () => setRisk(null);
    return (
      <Modal open onClose={close} widthClass="w-[920px]" title={
        <span className="flex items-center gap-2">
          알람 등급 · {riskFilter === 'normal' ? '정상' : `${GRADE[riskFilter].label} (${GRADE[riskFilter].ko})`} 설비
          <Count n={rows.length} />
        </span>
      }>
        <div className="-mx-1">
          {rows.length ? (
            <DataTable columns={assetCols} rows={rows} align="center" onRowClick={(r) => { setRisk(null); openAsset(r.id); }} />
          ) : (
            <Empty text="해당 등급의 설비가 없습니다." />
          )}
        </div>
      </Modal>
    );
  }

  // 이상 원인 드릴다운 (알람 목록)
  if (causeFilter) {
    const rows = alarms.filter((a) => a.failureMode.includes(causeFilter.slice(0, 2)));
    const close = () => setCause(null);
    const toDrawer = (name: string) => {
      const a = assets.find((x) => x.name === name);
      if (a) { setCause(null); openAsset(a.id); }
    };
    return (
      <Modal open onClose={close} widthClass="w-[920px]" title={
        <span className="flex items-center gap-2">
          이상 원인 · {causeFilter}
          <Count n={rows.length} unit="건" />
        </span>
      }>
        <div className="-mx-1">
          {rows.length ? (
            <DataTable columns={alarmColumns} rows={rows} align="center" onRowClick={(r) => toDrawer(r.asset)} />
          ) : (
            <Empty text="해당 유형의 알람이 없습니다." />
          )}
        </div>
      </Modal>
    );
  }

  return null;
}

function Count({ n, unit = '대' }: { n: number; unit?: string }) {
  return <span className="tnum rounded-md bg-[var(--surface-2)] px-1.5 py-0.5 text-[0.74rem] font-semibold text-[var(--fg-muted)]">{n}{unit}</span>;
}

function Empty({ text }: { text: string }) {
  return <div className="py-10 text-center text-[0.88rem] text-[var(--fg-muted)]">{text}</div>;
}
