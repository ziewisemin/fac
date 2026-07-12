/**
 * ============================================================================
 * 파일: src/modules/quality/components/KpiModal.tsx
 * 목적: 핵심 현황 카드 클릭 시 관련 목록을 모달로 표시
 * 설명:
 *   - 검사 설비 상태 → 검사 설비 현황 표 전체를 모달로 표시(상시 표는 제거).
 *   - 미처리 불량 / 긴급 품질 이상 → 해당 불량 목록을 표로 표시(썸네일 없이 스캔
 *     하기 좋게). 상세 이미지는 행 클릭 시 우측 드로어에서 확인.
 *   - 표는 가운데 정렬로 표시하고, 행 클릭 시 상세 드로어로 연결한다.
 * 주요 export: KpiModal
 * ============================================================================
 */
import { Modal } from '@/shared/ui/Modal';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { StatusPill } from '@/shared/ui/StatusPill';
import { useQualityStore } from '../store';
import { stationColumns } from './StationSection';
import { SEVERITY, DEFECT_STATUS, type Defect, type DefectStatus } from '../mock';

const PENDING: DefectStatus[] = ['judgePending', 'recheckPending', 'isolatePending', 'rechecking'];

/** 불량 목록 표 컬럼 (썸네일 없이 정보 위주 · 가운데 정렬) */
const defectColumns: Column<Defect>[] = [
  { header: '시각', cell: (r) => <span className="tnum whitespace-nowrap text-[var(--fg-muted)]">{r.time}</span> },
  { header: '불량 유형', cell: (r) => <span className="whitespace-nowrap font-medium">{r.type}</span> },
  {
    header: '제품 / LOT',
    cell: (r) => (
      <div className="whitespace-nowrap">
        <div className="font-medium">{r.productCode}</div>
        <div className="tnum text-[0.72rem] text-[var(--fg-subtle)]">LOT {r.lot}</div>
      </div>
    ),
  },
  { header: '검사 설비', cell: (r) => <span className="whitespace-nowrap text-[var(--fg-muted)]">{r.station}</span> },
  { header: '위험도', cell: (r) => <StatusPill tone={SEVERITY[r.severity].tone as never}>{SEVERITY[r.severity].label}</StatusPill> },
  { header: '처리 상태', cell: (r) => <StatusPill tone={DEFECT_STATUS[r.status].tone as never}>{DEFECT_STATUS[r.status].label}</StatusPill> },
  { header: 'AI 신뢰도', cell: (r) => <span className="tnum whitespace-nowrap">{r.aiConfidence}%</span> },
  { header: '담당자', cell: (r) => <span className="whitespace-nowrap text-[var(--fg-muted)]">{r.assignee ?? '미지정'}</span> },
];

export function KpiModal() {
  const kind = useQualityStore((s) => s.kpiFilter);
  const close = useQualityStore((s) => s.setKpiFilter);
  const defects = useQualityStore((s) => s.data.defects);
  const stations = useQualityStore((s) => s.data.stations);
  const openDefect = useQualityStore((s) => s.openDefect);
  const openStation = useQualityStore((s) => s.openStation);

  if (!kind) return null;
  const onClose = () => close(null);

  // 검사 설비 상태 → 검사 설비 현황 표 (전체)
  if (kind === 'stations') {
    return (
      <Modal open onClose={onClose} title="검사 설비 현황" widthClass="w-[920px]">
        {stations.length === 0 ? (
          <div className="py-8 text-center text-[0.86rem] text-[var(--fg-muted)]">표시할 검사 설비가 없습니다.</div>
        ) : (
          <DataTable columns={stationColumns} rows={stations} align="center" onRowClick={(r) => { openStation(r.id); onClose(); }} />
        )}
      </Modal>
    );
  }

  // 미처리 불량 / 긴급 품질 이상 → 불량 목록 표
  const title = kind === 'pending' ? '미처리 불량' : '긴급 품질 이상';
  const rows = kind === 'pending' ? defects.filter((d) => PENDING.includes(d.status)) : defects.filter((d) => d.severity === 'urgent');

  return (
    <Modal open onClose={onClose} title={`${title} · ${rows.length}건`} widthClass="w-[840px]">
      {rows.length === 0 ? (
        <div className="py-10 text-center text-[0.86rem] text-[var(--fg-muted)]">해당하는 불량이 없습니다.</div>
      ) : (
        <DataTable columns={defectColumns} rows={rows} align="center" onRowClick={(r) => { openDefect(r.id); onClose(); }} />
      )}
    </Modal>
  );
}
