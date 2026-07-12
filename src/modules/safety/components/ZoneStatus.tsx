/**
 * ============================================================================
 * 파일: src/modules/safety/components/ZoneStatus.tsx
 * 목적: 공장 구역별 안전 현황 (구역 카드) + 구역 상세 모달
 * 설명: 구역별 이벤트·긴급·PPE·진입 건수와 카메라 상태를 카드로 보여준다.
 *       구역 클릭 시 해당 구역 카메라·실시간 이벤트·담당자·비상 연락처를 모달로
 *       표시한다. (공장 평면도·히트맵은 2차 범위)
 * 주요 export: ZoneStatus, ZoneModal
 * ============================================================================
 */
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { Modal } from '@/shared/ui/Modal';
import { StatusPill } from '@/shared/ui/StatusPill';
import { Icon } from '@/shared/ui/Icon';
import { DataTable } from '@/shared/ui/DataTable';
import { useSafetyStore } from '../store';
import { CAM_STATUS, OPEN_STATUS } from '../mock';
import { eventColumns } from './LiveEvents';

export function ZoneStatus() {
  const zones = useSafetyStore((s) => s.data.zones);
  const openZone = useSafetyStore((s) => s.openZone);

  return (
    <Card className="flex h-full flex-col">
      <CardHeader title={<span className="flex items-center gap-2"><Icon name="map-pin" size={16} className="text-[var(--fg-muted)]" />구역별 안전 현황</span>} />
      <CardBody className="flex-1">
        {zones.length === 0 ? (
          <div className="grid h-full place-items-center py-8 text-[0.86rem] text-[var(--fg-muted)]">표시할 구역이 없습니다.</div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5 xl:grid-cols-4">
            {zones.map((z) => {
              const camBad = z.camOk < z.camTotal;
              const tone = z.urgent > 0 ? 'red' : z.events > 0 ? 'amber' : 'green';
              return (
                <button
                  key={z.id}
                  onClick={() => openZone(z.id)}
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-left transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)]"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate text-[0.82rem] font-semibold">{z.name}</span>
                    <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: `var(--${tone})` }} />
                  </div>
                  <div className="tnum mt-1.5 text-center text-[1.3rem] font-semibold leading-none">
                    {z.events}<span className="ml-0.5 text-[0.75rem] font-medium text-[var(--fg-muted)]">건</span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap justify-center gap-x-2 gap-y-0.5 text-[0.68rem] text-[var(--fg-muted)]">
                    {z.urgent > 0 ? <span className="font-semibold text-[var(--red)]">긴급 {z.urgent}</span> : null}
                    <span>PPE {z.ppe}</span>
                    <span>진입 {z.intrusion}</span>
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-[0.66rem] text-[var(--fg-subtle)]">
                    <span className={camBad ? 'font-semibold text-[var(--amber)]' : ''}>
                      <Icon name="video" size={10} className="mr-0.5 inline" />{z.camOk}/{z.camTotal}
                    </span>
                    <span className="tnum">최근 {z.lastEvent}</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </CardBody>
    </Card>
  );
}

/** 구역 상세 모달 — 카메라·미처리 이벤트·담당자·비상 연락처 */
export function ZoneModal() {
  const zoneId = useSafetyStore((s) => s.zoneModalId);
  const zones = useSafetyStore((s) => s.data.zones);
  const cameras = useSafetyStore((s) => s.data.cameras);
  const events = useSafetyStore((s) => s.data.events);
  const closeZone = useSafetyStore((s) => s.closeZone);
  const openEvent = useSafetyStore((s) => s.openEvent);

  const z = zones.find((x) => x.id === zoneId);
  if (!z) return null;
  const zoneCams = cameras.filter((c) => c.zone === z.name);
  const zoneEvents = events.filter((e) => e.zone === z.name && OPEN_STATUS.includes(e.status));

  return (
    <Modal open onClose={closeZone} widthClass="w-[820px]" title={<span className="flex items-center gap-2"><Icon name="map-pin" size={16} />{z.name}<span className="tnum text-[0.78rem] font-normal text-[var(--fg-muted)]">담당 {z.manager}</span></span>}>
      <div className="grid gap-4">
        {/* 구역 카메라 */}
        <div>
          <div className="mb-1.5 text-[0.8rem] font-semibold">구역 카메라</div>
          {zoneCams.length === 0 ? (
            <div className="rounded-lg bg-[var(--surface-2)] px-3 py-2 text-[0.8rem] text-[var(--fg-muted)]">등록된 카메라가 없습니다.</div>
          ) : (
            <div className="grid gap-1.5 sm:grid-cols-2">
              {zoneCams.map((c) => (
                <div key={c.id} className="flex items-center justify-between rounded-lg border border-[var(--border)] px-3 py-2 text-[0.8rem]">
                  <span className="tnum font-medium">{c.id}</span>
                  <span className="flex items-center gap-2">
                    <span className="tnum text-[0.72rem] text-[var(--fg-subtle)]">{c.lastFrame}</span>
                    <StatusPill tone={CAM_STATUS[c.status].tone as never}>{CAM_STATUS[c.status].label}</StatusPill>
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 미처리 이벤트 */}
        <div>
          <div className="mb-1.5 text-[0.8rem] font-semibold">미처리 이벤트 <span className="tnum font-normal text-[var(--fg-muted)]">{zoneEvents.length}건</span></div>
          {zoneEvents.length === 0 ? (
            <div className="rounded-lg bg-[var(--surface-2)] px-3 py-2 text-[0.8rem] text-[var(--fg-muted)]">미처리 이벤트가 없습니다.</div>
          ) : (
            <div className="-mx-1">
              <DataTable columns={eventColumns} rows={zoneEvents} align="center" onRowClick={(r) => { closeZone(); openEvent(r.id); }} />
            </div>
          )}
        </div>

        {/* 비상 연락처 */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-[0.8rem]">
          <div className="mb-1 font-semibold">비상 연락처</div>
          <div className="grid gap-0.5 text-[var(--fg-muted)]">
            <span>담당 안전관리자: {z.manager} (010-****-1122)</span>
            <span>비상 대응팀: 내선 119</span>
          </div>
        </div>
      </div>
    </Modal>
  );
}
