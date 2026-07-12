/**
 * ============================================================================
 * 파일: src/modules/resource/components/DeviceSection.tsx
 * 목적: 선별 장치 상태 표 + 로봇 선별 상태 표(전폭) + 각 상세 모달
 * 설명: 선별 공정 장치(컨베이어·파쇄기·자력/와전류 선별기·NIR·카메라·계량기 등)와
 *       로봇 선별기의 운전 상태·처리량·부하율·센서/통신 상태·마지막 수신·정비 상태,
 *       로봇의 분당 픽 수·성공률·미선별 건수·그리퍼/비전 연동 상태를 보여준다.
 *       행을 클릭하면 상세 모달(지표 타일 + 알람/오류 경고)을 연다. 장비 제어는
 *       승인 기반 "점검 요청"으로만 처리한다(직접 제어 없음).
 * 주요 export: DeviceSection, RobotSection, DeviceModal, RobotModal
 * ============================================================================
 */
import { useState } from 'react';
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { Modal } from '@/shared/ui/Modal';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { StatusPill } from '@/shared/ui/StatusPill';
import { Icon } from '@/shared/ui/Icon';
import { useRcStore } from '../store';
import { DEVICE_KIND, DEVICE_STATE, type Device, type Robot } from '../mock';

const PAGE_SIZE = 6;

/* ── 소형 상태 라벨 맵 ───────────────────────────────────────────────────── */
const SENSOR_LABEL: Record<Device['sensor'], { label: string; tone?: string }> = {
  ok: { label: '정상', tone: 'green' },
  fault: { label: '이상', tone: 'red' },
  na: { label: '—' },
};
const COMM_LABEL: Record<Device['comm'], { label: string; tone?: string }> = {
  ok: { label: '정상', tone: 'green' },
  delay: { label: '지연', tone: 'amber' },
  down: { label: '중단', tone: 'red' },
};
const GRIPPER_LABEL: Record<Robot['gripper'], { label: string; tone?: string }> = {
  ok: { label: '정상', tone: 'green' },
  worn: { label: '마모', tone: 'amber' },
  fault: { label: '이상', tone: 'red' },
};
const VLINK_LABEL: Record<Robot['visionLink'], { label: string; tone?: string }> = {
  ok: { label: '정상', tone: 'green' },
  delay: { label: '지연', tone: 'amber' },
  down: { label: '중단', tone: 'red' },
};

/** 부하율 색 (95%↑ 적색 · 85%↑ 황색) */
const loadTone = (v: number) => (v >= 95 ? 'var(--red)' : v >= 85 ? 'var(--amber)' : 'var(--fg)');
/** 성공률 색 (90%↑ 녹색 · 80%↑ 황색 · 미만 적색) */
const successTone = (v: number) => (v >= 90 ? 'green' : v >= 80 ? 'amber' : 'red');

/* ── 선별 장치 상태 ──────────────────────────────────────────────────────── */

export const deviceColumns: Column<Device>[] = [
  {
    header: '장치명',
    cell: (r) => (
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap font-medium">
        {r.alarm ? <Icon name="alert-triangle" size={13} className="shrink-0 text-[var(--amber)]" /> : null}
        {r.name}
      </span>
    ),
  },
  { header: '종류', cell: (r) => <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[var(--fg-muted)]"><Icon name={DEVICE_KIND[r.kind].icon} size={13} />{DEVICE_KIND[r.kind].label}</span> },
  { header: '라인', cell: (r) => <span className="whitespace-nowrap text-[var(--fg-muted)]">{r.line}</span> },
  { header: '운전 상태', cell: (r) => <StatusPill tone={DEVICE_STATE[r.state].tone as never}>{DEVICE_STATE[r.state].label}</StatusPill> },
  { header: '처리량', cell: (r) => <span className="tnum whitespace-nowrap">{r.throughput}</span> },
  {
    header: '부하율',
    cell: (r) => (r.load > 0 ? <span className="tnum whitespace-nowrap font-medium" style={{ color: loadTone(r.load) }}>{r.load}%</span> : <span className="text-[var(--fg-subtle)]">—</span>),
  },
  { header: '센서', cell: (r) => <span className="tnum whitespace-nowrap font-medium" style={{ color: SENSOR_LABEL[r.sensor].tone ? `var(--${SENSOR_LABEL[r.sensor].tone})` : 'var(--fg-subtle)' }}>{SENSOR_LABEL[r.sensor].label}</span> },
  { header: '통신', cell: (r) => <span className="tnum whitespace-nowrap font-medium" style={{ color: COMM_LABEL[r.comm].tone ? `var(--${COMM_LABEL[r.comm].tone})` : 'var(--fg-subtle)' }}>{COMM_LABEL[r.comm].label}</span> },
  { header: '마지막 수신', cell: (r) => <span className="tnum whitespace-nowrap text-[0.8rem]" style={{ color: r.comm === 'down' ? 'var(--red)' : r.comm === 'delay' ? 'var(--amber)' : 'var(--fg-muted)' }}>{r.lastRecv}</span> },
  { header: '정비 상태', cell: (r) => <span className="whitespace-nowrap text-[0.8rem] text-[var(--fg-muted)]">{r.maint}</span> },
];

export function DeviceSection() {
  const devices = useRcStore((s) => s.data.devices);
  const openDevice = useRcStore((s) => s.openDevice);
  const [page, setPage] = useState(0);
  const warn = devices.filter((d) => d.state !== 'ok' && d.state !== 'paused').length;

  const pages = Math.max(1, Math.ceil(devices.length / PAGE_SIZE));
  const safePage = Math.min(page, pages - 1);
  const rows = devices.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);

  return (
    <Card className="flex flex-col">
      <CardHeader
        title={<span className="flex items-center gap-2"><Icon name="cpu" size={16} className="text-[var(--fg-muted)]" />선별 장치 상태<span className="tnum text-[0.78rem] font-normal text-[var(--fg-subtle)]">{devices.length}대</span></span>}
        actions={warn > 0 ? <span className="tnum text-[0.74rem] font-semibold text-[var(--amber)]">점검 권고 {warn}대</span> : <span className="text-[0.74rem] text-[var(--green)]">전체 정상</span>}
      />
      <CardBody className="flex flex-col p-1">
        {devices.length === 0 ? (
          <div className="grid place-items-center py-10 text-[0.86rem] text-[var(--fg-muted)]">표시할 장치가 없습니다.</div>
        ) : (
          <>
            <DataTable columns={deviceColumns} rows={rows} align="center" onRowClick={(r) => openDevice(r.id)} />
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

/* ── 로봇 선별 상태 ──────────────────────────────────────────────────────── */

export const robotColumns: Column<Robot>[] = [
  {
    header: '로봇명',
    cell: (r) => (
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap font-medium">
        {r.lastError ? <Icon name="alert-triangle" size={13} className="shrink-0 text-[var(--amber)]" /> : null}
        {r.name}
      </span>
    ),
  },
  { header: '라인', cell: (r) => <span className="whitespace-nowrap text-[var(--fg-muted)]">{r.line}</span> },
  { header: '현재 상태', cell: (r) => <StatusPill tone={DEVICE_STATE[r.state].tone as never}>{DEVICE_STATE[r.state].label}</StatusPill> },
  { header: '분당 픽 수', cell: (r) => <span className="tnum whitespace-nowrap font-semibold">{r.picksPerMin}<span className="ml-0.5 text-[0.72rem] font-normal text-[var(--fg-muted)]">/min</span></span> },
  { header: '성공률', cell: (r) => <span className="tnum whitespace-nowrap font-medium" style={{ color: `var(--${successTone(r.successRate)})` }}>{r.successRate}%</span> },
  { header: '미선별', cell: (r) => <span className="tnum whitespace-nowrap text-[var(--fg-muted)]">{r.missCount}건</span> },
  { header: '그리퍼', cell: (r) => <span className="tnum whitespace-nowrap font-medium" style={{ color: `var(--${GRIPPER_LABEL[r.gripper].tone})` }}>{GRIPPER_LABEL[r.gripper].label}</span> },
  { header: '비전 연동', cell: (r) => <span className="tnum whitespace-nowrap font-medium" style={{ color: `var(--${VLINK_LABEL[r.visionLink].tone})` }}>{VLINK_LABEL[r.visionLink].label}</span> },
  { header: '작업 영역', cell: (r) => <span className="whitespace-nowrap text-[var(--fg-muted)]">{r.zone}</span> },
  { header: '마지막 점검일', cell: (r) => <span className="tnum whitespace-nowrap text-[0.8rem] text-[var(--fg-muted)]">{r.lastCheck}</span> },
];

export function RobotSection() {
  const robots = useRcStore((s) => s.data.robots);
  const openRobot = useRcStore((s) => s.openRobot);
  const [page, setPage] = useState(0);
  const warn = robots.filter((r) => r.state !== 'ok' && r.state !== 'paused').length;

  const pages = Math.max(1, Math.ceil(robots.length / PAGE_SIZE));
  const safePage = Math.min(page, pages - 1);
  const rows = robots.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);

  return (
    <Card className="flex flex-col">
      <CardHeader
        title={<span className="flex items-center gap-2"><Icon name="bot" size={16} className="text-[var(--fg-muted)]" />로봇 선별 상태<span className="tnum text-[0.78rem] font-normal text-[var(--fg-subtle)]">{robots.length}대</span></span>}
        actions={warn > 0 ? <span className="tnum text-[0.74rem] font-semibold text-[var(--amber)]">점검 권고 {warn}대</span> : <span className="text-[0.74rem] text-[var(--green)]">전체 정상</span>}
      />
      <CardBody className="flex flex-col p-1">
        {robots.length === 0 ? (
          <div className="grid place-items-center py-10 text-[0.86rem] text-[var(--fg-muted)]">표시할 로봇이 없습니다.</div>
        ) : (
          <>
            <DataTable columns={robotColumns} rows={rows} align="center" onRowClick={(r) => openRobot(r.id)} />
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

/* ── 상세 모달 공통 타일 ─────────────────────────────────────────────────── */

function Stat({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2.5 text-center">
      <div className="text-[0.7rem] text-[var(--fg-subtle)]">{label}</div>
      <div className="tnum mt-0.5 text-[0.9rem] font-semibold" style={tone ? { color: `var(--${tone})` } : undefined}>{value}</div>
    </div>
  );
}

/* ── 선별 장치 상세 모달 ─────────────────────────────────────────────────── */

export function DeviceModal() {
  const id = useRcStore((s) => s.deviceModalId);
  const devices = useRcStore((s) => s.data.devices);
  const close = useRcStore((s) => s.closeDevice);
  const openCtrl = useRcStore((s) => s.openCtrl);

  const d = devices.find((x) => x.id === id);
  if (!d) return null;
  const st = DEVICE_STATE[d.state];

  return (
    <Modal
      open onClose={close} widthClass="w-[720px]"
      title={
        <span className="flex items-center gap-2">
          <Icon name={DEVICE_KIND[d.kind].icon} size={16} />
          {d.name}
          <span className="text-[0.82rem] font-medium text-[var(--fg-muted)]">{DEVICE_KIND[d.kind].label} · {d.line}</span>
          <StatusPill tone={st.tone as never}>{st.label}</StatusPill>
        </span>
      }
      footer={
        <>
          <button onClick={close} className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-[0.84rem] font-medium hover:bg-[var(--surface-2)]">닫기</button>
          <button onClick={() => { close(); openCtrl({ deviceId: d.id }); }} className="rounded-lg px-3.5 py-2 text-[0.84rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>점검 요청</button>
        </>
      }
    >
      <div className="grid gap-4">
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          <Stat label="처리량" value={d.throughput} />
          <Stat label="부하율" value={d.load > 0 ? `${d.load}%` : '—'} tone={d.load >= 95 ? 'red' : d.load >= 85 ? 'amber' : undefined} />
          <Stat label="센서" value={SENSOR_LABEL[d.sensor].label} tone={SENSOR_LABEL[d.sensor].tone} />
          <Stat label="통신" value={COMM_LABEL[d.comm].label} tone={COMM_LABEL[d.comm].tone} />
          <Stat label="마지막 수신" value={d.lastRecv} tone={d.comm === 'down' ? 'red' : d.comm === 'delay' ? 'amber' : undefined} />
          <Stat label="정비 상태" value={d.maint} />
        </div>

        {d.alarm ? (
          <div className="flex items-center gap-2 rounded-lg border border-[var(--amber)]/40 bg-[var(--amber-soft)] px-3 py-2 text-[0.8rem] font-medium">
            <Icon name="alert-triangle" size={14} className="text-[var(--amber)]" />
            {d.alarm} — 장치 제어는 승인 기반 점검 요청으로만 처리됩니다.
          </div>
        ) : null}
      </div>
    </Modal>
  );
}

/* ── 로봇 선별 상세 모달 ─────────────────────────────────────────────────── */

export function RobotModal() {
  const id = useRcStore((s) => s.robotModalId);
  const robots = useRcStore((s) => s.data.robots);
  const close = useRcStore((s) => s.closeRobot);
  const openCtrl = useRcStore((s) => s.openCtrl);
  const openModal = useRcStore((s) => s.openModal);

  const r = robots.find((x) => x.id === id);
  if (!r) return null;
  const st = DEVICE_STATE[r.state];

  return (
    <Modal
      open onClose={close} widthClass="w-[720px]"
      title={
        <span className="flex items-center gap-2">
          <Icon name="bot" size={16} />
          {r.name}
          <span className="text-[0.82rem] font-medium text-[var(--fg-muted)]">{r.line} · {r.zone}</span>
          <StatusPill tone={st.tone as never}>{st.label}</StatusPill>
        </span>
      }
      footer={
        <>
          <button onClick={close} className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-[0.84rem] font-medium hover:bg-[var(--surface-2)]">닫기</button>
          <button onClick={() => { close(); openCtrl({ robotId: r.id }); }} className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-[0.84rem] font-medium hover:bg-[var(--surface-2)]">점검 요청</button>
          <button onClick={() => { close(); openModal('workorder'); }} className="rounded-lg px-3.5 py-2 text-[0.84rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>작업 지시 생성</button>
        </>
      }
    >
      <div className="grid gap-4">
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          <Stat label="분당 픽 수" value={`${r.picksPerMin} /min`} />
          <Stat label="성공률" value={`${r.successRate}%`} tone={successTone(r.successRate)} />
          <Stat label="미선별 건수" value={`${r.missCount}건`} tone={r.missCount >= 20 ? 'amber' : undefined} />
          <Stat label="그리퍼" value={GRIPPER_LABEL[r.gripper].label} tone={GRIPPER_LABEL[r.gripper].tone} />
          <Stat label="비전 연동" value={VLINK_LABEL[r.visionLink].label} tone={VLINK_LABEL[r.visionLink].tone} />
          <Stat label="작업 영역" value={r.zone} />
          <Stat label="마지막 점검일" value={r.lastCheck} />
        </div>

        {r.lastError ? (
          <div className="flex items-center gap-2 rounded-lg border border-[var(--amber)]/40 bg-[var(--amber-soft)] px-3 py-2 text-[0.8rem] font-medium">
            <Icon name="alert-triangle" size={14} className="text-[var(--amber)]" />
            최근 오류: {r.lastError} — 로봇 제어는 승인 기반 점검 요청으로만 처리됩니다.
          </div>
        ) : null}
      </div>
    </Modal>
  );
}
