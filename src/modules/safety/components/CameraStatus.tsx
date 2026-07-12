/**
 * ============================================================================
 * 파일: src/modules/safety/components/CameraStatus.tsx
 * 목적: 카메라 및 AI 감시 상태 표(페이지네이션) + 감시 장치 상세 모달
 * 설명: 카메라별 연결/Vision AI 상태·마지막 프레임·FPS·지연·최근 이벤트 수를
 *       보여준다. 장치가 많을 수 있어 카드 내 페이지네이션으로 구성하고, 행을
 *       클릭하면 해당 카메라 실시간 영상 + 상태 + 24시간 이벤트 목록 모달을 연다.
 *       카메라 상태 이상은 안전 이벤트와 구분한다.
 * 주요 export: CameraStatus, CameraModal
 * ============================================================================
 */
import { useState } from 'react';
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { Modal } from '@/shared/ui/Modal';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { StatusPill } from '@/shared/ui/StatusPill';
import { Icon } from '@/shared/ui/Icon';
import { useSafetyStore } from '../store';
import { CAM_STATUS, SEVERITY, EVENT_STATUS, EVENT_TYPE, OPEN_STATUS, type CameraInfo, type SafetyEvent } from '../mock';
import { FeedTile } from './VisionWall';

const PAGE_SIZE = 6;

const columns: Column<CameraInfo>[] = [
  { header: '카메라', cell: (r) => <span className="tnum whitespace-nowrap font-medium">{r.id}</span> },
  { header: '구역', cell: (r) => <span className="whitespace-nowrap">{r.zone}</span> },
  { header: '연결 상태', cell: (r) => <StatusPill tone={CAM_STATUS[r.status].tone as never}>{CAM_STATUS[r.status].label}</StatusPill> },
  { header: 'Vision AI', cell: (r) => <StatusPill tone={r.ai === 'ok' ? 'green' : 'neutral'}>{r.ai === 'ok' ? '분석 중' : '분석 중단'}</StatusPill> },
  {
    header: '마지막 프레임',
    cell: (r) => {
      // 신선도: 5초 이내 정상 / 15초 지연 / 60초 이상 끊김으로 색 구분
      const tone = r.status === 'offline' ? 'var(--red)' : r.delaySec > 5 ? 'var(--amber)' : 'var(--fg-muted)';
      return <span className="tnum whitespace-nowrap" style={{ color: tone }}>{r.lastFrame}</span>;
    },
  },
  { header: 'FPS', cell: (r) => <span className="tnum whitespace-nowrap">{r.fps || '—'}</span> },
  { header: '지연', cell: (r) => <span className="tnum whitespace-nowrap text-[var(--fg-muted)]">{r.status === 'offline' ? '—' : `${r.delaySec}초`}</span> },
  { header: '24h 이벤트', cell: (r) => <span className="tnum whitespace-nowrap">{r.events24h}건</span> },
];

export function CameraStatus() {
  const cameras = useSafetyStore((s) => s.data.cameras);
  const openCamera = useSafetyStore((s) => s.openCamera);
  const [page, setPage] = useState(0);
  const bad = cameras.filter((c) => c.status !== 'ok').length;

  const pages = Math.max(1, Math.ceil(cameras.length / PAGE_SIZE));
  const safePage = Math.min(page, pages - 1);
  const rows = cameras.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);

  return (
    <Card className="flex h-full flex-col">
      <CardHeader
        title={<span className="flex items-center gap-2"><Icon name="video" size={16} className="text-[var(--fg-muted)]" />감시 장치 상태<span className="tnum text-[0.78rem] font-normal text-[var(--fg-subtle)]">{cameras.length}대</span></span>}
        actions={bad > 0 ? <span className="tnum text-[0.74rem] font-semibold text-[var(--amber)]">이상 {bad}대</span> : <span className="text-[0.74rem] text-[var(--green)]">전체 정상</span>}
      />
      <CardBody className="flex flex-1 flex-col p-1">
        {cameras.length === 0 ? (
          <div className="grid flex-1 place-items-center py-8 text-[0.86rem] text-[var(--fg-muted)]">표시할 카메라가 없습니다.</div>
        ) : (
          <>
            <DataTable columns={columns} rows={rows} align="center" onRowClick={(r) => openCamera(r.id)} />
            {pages > 1 ? (
              <div className="mt-auto flex items-center justify-end gap-2 px-3 pt-2 text-[0.78rem]">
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

/* ── 감시 장치 상세 모달 ─────────────────────────────────────────────────── */

function Stat({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2.5 text-center">
      <div className="text-[0.7rem] text-[var(--fg-subtle)]">{label}</div>
      <div className="tnum mt-0.5 text-[0.9rem] font-semibold" style={tone ? { color: `var(--${tone})` } : undefined}>{value}</div>
    </div>
  );
}

const eventCols: Column<SafetyEvent>[] = [
  { header: '발생 시각', cell: (r) => <span className="tnum whitespace-nowrap text-[var(--fg-muted)]">{r.time}</span> },
  {
    header: '이벤트 유형',
    cell: (r) => (
      <span className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap font-medium">
        <Icon name={EVENT_TYPE[r.type].icon} size={13} style={{ color: `var(--${EVENT_TYPE[r.type].tone})` }} />{r.detail}
      </span>
    ),
  },
  { header: '위험도', cell: (r) => <StatusPill tone={SEVERITY[r.severity].tone as never}>{SEVERITY[r.severity].label}</StatusPill> },
  { header: '처리 상태', cell: (r) => <StatusPill tone={EVENT_STATUS[r.status].tone as never}>{EVENT_STATUS[r.status].label}</StatusPill> },
];

export function CameraModal() {
  const camId = useSafetyStore((s) => s.cameraModalId);
  const close = useSafetyStore((s) => s.closeCamera);
  const cameras = useSafetyStore((s) => s.data.cameras);
  const feeds = useSafetyStore((s) => s.data.visionFeeds);
  const events = useSafetyStore((s) => s.data.events);
  const aiDown = useSafetyStore((s) => s.data.visionDown);
  const openEvent = useSafetyStore((s) => s.openEvent);
  const openWall = useSafetyStore((s) => s.openVisionWall);

  const cam = cameras.find((c) => c.id === camId);
  if (!cam) return null;
  const feed = feeds.find((f) => f.camera === cam.id);
  const camEvents = events.filter((e) => e.camera === cam.id);
  const openCount = camEvents.filter((e) => OPEN_STATUS.includes(e.status)).length;
  const st = CAM_STATUS[cam.status];
  const frameTone = cam.status === 'offline' ? 'red' : cam.delaySec > 5 ? 'amber' : undefined;

  return (
    <Modal
      open onClose={close} widthClass="w-[960px]"
      title={
        <span className="flex items-center gap-2">
          <Icon name="video" size={16} />
          <span className="tnum">{cam.id}</span>
          <span className="text-[0.82rem] font-medium text-[var(--fg-muted)]">{cam.zone}</span>
          <StatusPill tone={st.tone as never}>{st.label}</StatusPill>
        </span>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        {/* 실시간 영상 */}
        <div>
          {feed ? (
            <FeedTile feed={feed} aiDown={aiDown} size="lg" />
          ) : (
            <div className="grid aspect-video place-items-center rounded-lg border border-[var(--border)] bg-[var(--surface-2)] text-[0.82rem] text-[var(--fg-muted)]">영상 피드가 없습니다.</div>
          )}
          <div className="mt-2 flex items-center justify-between">
            <span className="text-[0.72rem] text-[var(--fg-subtle)]">실제 스트림 연결 전 목업 화면입니다.</span>
            {feed ? (
              <button onClick={() => { close(); openWall(feed.id); }} className="rounded-md border border-[var(--border)] px-2.5 py-1.5 text-[0.76rem] font-medium hover:bg-[var(--surface-2)]">영상 모니터에서 보기</button>
            ) : null}
          </div>
        </div>

        {/* 상태 정보 */}
        <div className="grid content-start gap-3">
          <div className="grid grid-cols-3 gap-2">
            <Stat label="Vision AI" value={cam.ai === 'ok' ? '분석 중' : '분석 중단'} tone={cam.ai === 'ok' ? 'green' : undefined} />
            <Stat label="FPS" value={cam.fps ? `${cam.fps}` : '—'} />
            <Stat label="영상 지연" value={cam.status === 'offline' ? '—' : `${cam.delaySec}초`} tone={cam.delaySec > 5 ? 'amber' : undefined} />
            <Stat label="마지막 프레임" value={cam.lastFrame} tone={frameTone} />
            <Stat label="24h 이벤트" value={`${cam.events24h}건`} />
            <Stat label="미처리" value={`${openCount}건`} tone={openCount > 0 ? 'red' : undefined} />
          </div>
          {cam.status !== 'ok' ? (
            <div className="flex items-center gap-2 rounded-lg border border-[var(--amber)]/40 bg-[var(--amber-soft)] px-3 py-2 text-[0.78rem] font-medium">
              <Icon name="alert-triangle" size={14} className="text-[var(--amber)]" />
              장치 이상: {st.label} — 카메라 상태는 안전 이벤트와 별도로 관리됩니다.
            </div>
          ) : null}
        </div>
      </div>

      {/* 24시간 이벤트 목록 */}
      <div className="mt-4">
        <div className="mb-1.5 flex items-center gap-2 text-[0.82rem] font-semibold">
          24시간 이벤트<span className="tnum font-normal text-[var(--fg-muted)]">{camEvents.length}건</span>
        </div>
        {camEvents.length === 0 ? (
          <div className="rounded-lg bg-[var(--surface-2)] px-3 py-3 text-center text-[0.8rem] text-[var(--fg-muted)]">최근 24시간 내 감지된 이벤트가 없습니다.</div>
        ) : (
          <div className="-mx-1">
            <DataTable columns={eventCols} rows={camEvents} align="center" onRowClick={(r) => { close(); openEvent(r.id); }} />
          </div>
        )}
      </div>
    </Modal>
  );
}
