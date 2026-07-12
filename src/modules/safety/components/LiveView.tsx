/**
 * ============================================================================
 * 파일: src/modules/safety/components/LiveView.tsx
 * 목적: 실시간 위험 영상 (가장 위험한 이벤트 우선 표시)
 * 설명: 미처리 이벤트 중 위험도가 가장 높은 이벤트의 영상을 크게 표시한다.
 *       AI 감지 박스·위험구역 ROI 표시를 켜고 끌 수 있고, 보기(실시간 AI/원본/
 *       정상 기준)를 전환한다. Mock 단계에서는 그라데이션 목업으로 렌더링한다.
 *       Vision AI 장애 시 영상은 표시하되 AI 감지 오버레이를 비활성화한다.
 * 주요 export: LiveView, VideoFrame
 * ============================================================================
 */
import { useState } from 'react';
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { StatusPill } from '@/shared/ui/StatusPill';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { useSafetyStore } from '../store';
import { SEVERITY, OPEN_STATUS, type SafetyEvent } from '../mock';

type ViewMode = 'ai' | 'original' | 'ref';
const VIEWS: { id: ViewMode; label: string }[] = [
  { id: 'ai', label: '실시간 AI' },
  { id: 'original', label: '원본' },
  { id: 'ref', label: '정상 기준' },
];

/** 위험도 순 정렬용 가중치 */
const SEV_ORDER = { urgent: 0, warn: 1, watch: 2, info: 3 } as const;

/** 영상 프레임 목업 (감지 박스 + ROI + 상단 정보) — 드로어에서도 재사용 */
export function VideoFrame({ event, view, showBoxes, showRoi, aiDown, delaySec }: {
  event?: SafetyEvent;
  view: ViewMode;
  showBoxes: boolean;
  showRoi: boolean;
  aiDown: boolean;
  delaySec?: number;
}) {
  const overlayOn = view === 'ai' && !aiDown && !!event;
  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface-2)]">
      <div className="absolute inset-0 bg-gradient-to-br from-[var(--surface-3)] to-[var(--surface)]" />

      {/* 위험구역 ROI (점선) */}
      {overlayOn && showRoi && event?.roi ? (
        <div
          className="absolute rounded-md border-2 border-dashed"
          style={{ left: `${event.roi.x}%`, top: `${event.roi.y}%`, width: `${event.roi.w}%`, height: `${event.roi.h}%`, borderColor: 'var(--red)', background: 'color-mix(in oklab, var(--red) 8%, transparent)' }}
        >
          <span className="absolute -top-5 left-0 whitespace-nowrap rounded bg-black/45 px-1 py-0.5 text-[0.58rem] font-medium text-white">{event.roi.label} (ROI)</span>
        </div>
      ) : null}

      {/* AI 감지 박스 — 작업자(파랑) / 위험 대상(빨강) */}
      {overlayOn && showBoxes
        ? event!.boxes.map((b, i) => (
            <div
              key={i}
              className="absolute rounded-md border-2"
              style={{ left: `${b.x}%`, top: `${b.y}%`, width: `${b.w}%`, height: `${b.h}%`, borderColor: b.kind === 'person' ? 'var(--blue)' : 'var(--red)' }}
            >
              <span className="absolute -top-5 left-0 whitespace-nowrap rounded px-1 py-0.5 text-[0.58rem] font-semibold text-white" style={{ background: b.kind === 'person' ? 'var(--blue)' : 'var(--red)' }}>
                {b.label}
              </span>
            </div>
          ))
        : null}

      {/* 상단 라벨: LIVE·지연 / 카메라·구역 */}
      <div className="absolute inset-x-0 top-0 flex items-center justify-between p-2">
        <span className="flex items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded bg-black/55 px-1.5 py-0.5 text-[0.62rem] font-bold text-white backdrop-blur-sm">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--red)]" />LIVE
          </span>
          {typeof delaySec === 'number' && delaySec > 5 ? (
            <span className="rounded bg-black/55 px-1.5 py-0.5 text-[0.6rem] font-medium text-[var(--amber)] backdrop-blur-sm">지연 {delaySec}초</span>
          ) : null}
          {aiDown ? <span className="rounded bg-black/55 px-1.5 py-0.5 text-[0.6rem] font-medium text-white backdrop-blur-sm">AI 감지 비활성</span> : null}
        </span>
        {event ? (
          <span className="rounded bg-black/55 px-1.5 py-0.5 text-[0.62rem] font-medium text-white backdrop-blur-sm">{event.camera} · {event.zone}</span>
        ) : null}
      </div>

      {view === 'ref' ? (
        <div className="absolute inset-0 grid place-items-center text-[0.8rem] font-medium text-[var(--fg-subtle)]">정상 기준 화면</div>
      ) : null}
      {!event ? (
        <div className="absolute inset-0 grid place-items-center text-[0.82rem] font-medium text-[var(--fg-subtle)]">표시할 이벤트 영상이 없습니다 — 감시 구역 영상 표시 중</div>
      ) : null}
    </div>
  );
}

export function LiveView() {
  const events = useSafetyStore((s) => s.data.events);
  const cameras = useSafetyStore((s) => s.data.cameras);
  const visionDown = useSafetyStore((s) => s.data.visionDown);
  const broadcastDown = useSafetyStore((s) => s.data.broadcastDown);
  const liveEventId = useSafetyStore((s) => s.liveEventId);
  const setLiveEvent = useSafetyStore((s) => s.setLiveEvent);
  const openEvent = useSafetyStore((s) => s.openEvent);
  const openModal = useSafetyStore((s) => s.openModal);
  const notify = useSafetyStore((s) => s.notify);
  const [view, setView] = useState<ViewMode>('ai');
  const [showBoxes, setShowBoxes] = useState(true);
  const [showRoi, setShowRoi] = useState(true);

  // 미처리 이벤트를 위험도 순으로 정렬해 최상위를 기본 표시
  const open = events.filter((e) => OPEN_STATUS.includes(e.status)).slice().sort((a, b) => SEV_ORDER[a.severity] - SEV_ORDER[b.severity] || b.time.localeCompare(a.time));
  const event = (liveEventId ? events.find((e) => e.id === liveEventId) : undefined) ?? open[0];
  const cam = cameras.find((c) => c.id === event?.camera);
  const sev = event ? SEVERITY[event.severity] : null;

  const tbtn = (on: boolean) =>
    cn('rounded-md px-2 py-1 text-[0.72rem] font-medium transition-colors', on ? 'bg-[var(--accent-soft)] text-[var(--accent)]' : 'text-[var(--fg-muted)] hover:bg-[var(--surface-2)]');

  return (
    <Card className="flex h-full flex-col">
      <CardHeader
        title={<span className="flex items-center gap-2"><Icon name="video" size={16} className="text-[var(--fg-muted)]" />실시간 위험 영상</span>}
        actions={
          <div className="inline-flex rounded-lg bg-[var(--surface-2)] p-0.5">
            {VIEWS.map((v) => (
              <button key={v.id} onClick={() => setView(v.id)} className={cn('rounded-md px-2.5 py-1 text-[0.74rem] font-medium', view === v.id ? 'bg-[var(--surface)] text-[var(--fg)] shadow-[var(--shadow-sm)]' : 'text-[var(--fg-muted)]')}>
                {v.label}
              </button>
            ))}
          </div>
        }
      />
      <CardBody className="flex flex-1 flex-col gap-2.5">
        {/* 이벤트 선택 + 요약 */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <select
            value={event?.id ?? ''}
            onChange={(e) => setLiveEvent(e.target.value || null)}
            className="h-8 max-w-[280px] rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 text-[0.78rem] font-medium focus:outline-none"
          >
            {open.length === 0 ? <option value="">미처리 이벤트 없음</option> : null}
            {open.map((e) => <option key={e.id} value={e.id}>{e.time} · {e.detail} · {e.zone}</option>)}
          </select>
          {event && sev ? (
            <span className="flex items-center gap-1.5">
              <StatusPill tone={sev.tone as never}>{sev.label}</StatusPill>
              <span className="tnum text-[0.74rem] text-[var(--fg-muted)]">신뢰도 {event.aiConfidence}% · {event.time} 발생</span>
            </span>
          ) : null}
        </div>

        {/* 영상 */}
        <VideoFrame event={event} view={view} showBoxes={showBoxes} showRoi={showRoi} aiDown={visionDown} delaySec={cam?.delaySec} />

        {/* 오버레이 토글 + 액션 */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            <button onClick={() => setShowBoxes((v) => !v)} className={tbtn(showBoxes)} title="AI 감지 박스 표시">AI 박스</button>
            <button onClick={() => setShowRoi((v) => !v)} className={tbtn(showRoi)} title="ROI: 카메라 영상 내 감시 대상 구역">ROI</button>
            <button onClick={() => notify('스냅샷이 저장되었습니다. (Mock)')} className="rounded-md px-2 py-1 text-[0.72rem] font-medium text-[var(--fg-muted)] hover:bg-[var(--surface-2)]">스냅샷</button>
            {event?.clip ? <button onClick={() => notify('이벤트 전후 클립을 재생합니다. (Mock)')} className="rounded-md px-2 py-1 text-[0.72rem] font-medium text-[var(--fg-muted)] hover:bg-[var(--surface-2)]">전후 클립</button> : null}
          </div>
          {event ? (
            <div className="flex flex-wrap gap-1.5">
              <button onClick={() => openEvent(event.id)} className="rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-[0.76rem] font-medium hover:bg-[var(--surface-2)]">상세 보기</button>
              <button
                onClick={() => openModal('broadcast', { eventId: event.id })}
                disabled={broadcastDown}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-[0.76rem] font-medium hover:bg-[var(--surface-2)] disabled:opacity-50"
              >
                <Icon name="megaphone" size={12} />현장 방송
              </button>
              <button onClick={() => openModal('workorder', { eventId: event.id })} className="rounded-lg px-2.5 py-1.5 text-[0.76rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>작업 지시</button>
            </div>
          ) : null}
        </div>
      </CardBody>
    </Card>
  );
}
