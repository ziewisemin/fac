/**
 * ============================================================================
 * 파일: src/modules/quality/components/StationSection.tsx
 * 목적: 검사 스테이션 현황 표 컬럼 정의 + 스테이션 상세 드로어
 * 설명: 스테이션 표는 페이지에 상시 노출하지 않고, '검사 설비 상태' KPI 카드
 *       모달에서 표시한다(중복 제거). 여기서는 컬럼 정의(stationColumns)와
 *       행 클릭 시 열리는 상세 드로어를 제공한다.
 * 주요 export: stationColumns, StationDrawer
 * ============================================================================
 */
import { Drawer } from '@/shared/ui/Drawer';
import { StatusPill } from '@/shared/ui/StatusPill';
import { Icon } from '@/shared/ui/Icon';
import { type Column } from '@/shared/ui/DataTable';
import { useQualityStore } from '../store';
import { OP_STATUS, CAMERA_STATUS, AI_STATUS, type Station } from '../mock';

/** 카메라/AI 상태 점 (아이콘) — 셀 안에서 장치 상태를 한눈에 */
function DeviceDot({ tone, label, icon }: { tone: string; label: string; icon: string }) {
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap text-[0.68rem] text-[var(--fg-muted)]" title={label}>
      <Icon name={icon} size={11} style={{ color: `var(--${tone})` }} />
      {label}
    </span>
  );
}

export const stationColumns: Column<Station>[] = [
  {
    header: '검사 설비',
    className: 'min-w-[150px]',
    cell: (r) => (
      <div className="whitespace-nowrap">
        <div className="font-medium">{r.name}</div>
        <div className="tnum text-[0.72rem] text-[var(--fg-subtle)]">{r.product}</div>
      </div>
    ),
  },
  { header: '검사량', right: true, cell: (r) => <span className="tnum whitespace-nowrap">{r.volume.toLocaleString()}</span> },
  { header: '양품률', right: true, cell: (r) => <span className="tnum whitespace-nowrap">{r.yieldRate}%</span> },
  { header: '불량', right: true, cell: (r) => <span className="tnum whitespace-nowrap font-semibold">{r.defects}</span> },
  { header: '택트 타임', right: true, cell: (r) => <span className="tnum whitespace-nowrap text-[var(--fg-muted)]">{r.tact}</span> },
  { header: 'AI 신뢰도', right: true, cell: (r) => <span className="tnum whitespace-nowrap">{r.aiConfidence}%</span> },
  { header: '마지막 검사', cell: (r) => <span className="tnum whitespace-nowrap text-[var(--fg-muted)]">{r.lastInspect}</span> },
  {
    header: '장치',
    cell: (r) => (
      <div className="flex flex-col items-center gap-0.5">
        <DeviceDot icon="camera" tone={CAMERA_STATUS[r.cameraStatus].tone} label={CAMERA_STATUS[r.cameraStatus].label} />
        <DeviceDot icon="cpu" tone={AI_STATUS[r.aiStatus].tone} label={`AI ${AI_STATUS[r.aiStatus].label}`} />
      </div>
    ),
  },
  {
    header: '운영 상태',
    cell: (r) => (
      <span className="whitespace-nowrap">
        <StatusPill tone={OP_STATUS[r.opStatus].tone as never}>{OP_STATUS[r.opStatus].label}</StatusPill>
      </span>
    ),
  },
];

/** 스테이션 상세 드로어 */
export function StationDrawer() {
  const id = useQualityStore((s) => s.drawerStationId);
  const stations = useQualityStore((s) => s.data.stations);
  const close = useQualityStore((s) => s.closeStation);
  const station = stations.find((s) => s.id === id);
  if (!station) return null;

  const info: [string, string][] = [
    ['현재 제품', station.product],
    ['오늘 검사량', station.volume.toLocaleString()],
    ['최근 불량', `${station.defects}건`],
    ['양품률', `${station.yieldRate}%`],
    ['택트 타임', station.tact],
    ['AI 평균 신뢰도', `${station.aiConfidence}%`],
    ['마지막 검사', station.lastInspect],
    ['AI 모델', 'vision-process v12'],
  ];

  return (
    <Drawer open onClose={close} title={station.name} subtitle={`${station.product} · ${OP_STATUS[station.opStatus].label}`}>
      <div className="flex gap-2">
        <StatusPill tone={CAMERA_STATUS[station.cameraStatus].tone as never}>{`카메라 ${CAMERA_STATUS[station.cameraStatus].label}`}</StatusPill>
        <StatusPill tone={AI_STATUS[station.aiStatus].tone as never}>{`AI ${AI_STATUS[station.aiStatus].label}`}</StatusPill>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
        {info.map(([k, v]) => (
          <div key={k} className="grid gap-0.5">
            <span className="text-[0.72rem] text-[var(--fg-subtle)]">{k}</span>
            <span className="text-[0.84rem] font-medium">{v}</span>
          </div>
        ))}
      </div>

      {/* 최근 검사 이미지 자리 */}
      <div className="mt-3 aspect-video overflow-hidden rounded-xl border border-[var(--border)] bg-gradient-to-br from-[var(--surface-3)] to-[var(--surface)]" />
      <div className="mt-1.5 text-[0.74rem] text-[var(--fg-subtle)]">최근 검사 이미지 (영상 스트림 연결 예정)</div>
    </Drawer>
  );
}
