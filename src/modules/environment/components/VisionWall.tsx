/**
 * ============================================================================
 * 파일: src/modules/environment/components/VisionWall.tsx
 * 목적: Vision AI 환경 감시 카드(6분할) + 영상 모니터 모달(4x3 + 확대 보기)
 * 설명:
 *   - 굴뚝 plume·검은 연기·흰 연무·분진 비산·미스트 누출·배관 누출 등을 감지한다.
 *   - 이상 감지 타일은 감지 영역(코너 브래킷·하이라이트)과 알림 문구를 강조하고,
 *     이상 감지 피드가 앞쪽에 정렬된다. 정상 피드는 담백하게 표시한다.
 *   - Vision AI 장애 시 감지 오버레이 비활성, 카메라 오프라인 표시.
 *   - "Vision은 센서 수치의 대체가 아니라 증거·보조 채널"임을 안내한다.
 * 주요 export: VisionWall(카드), VisionWallModal(모달)
 * ============================================================================
 */
import { useEffect, useState } from 'react';
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { Modal } from '@/shared/ui/Modal';
import { StatusPill } from '@/shared/ui/StatusPill';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { useEnvStore } from '../store';
import { SEVERITY, VISION_KIND, type VisionFeed, type DetBox } from '../mock';

const WALL_PAGE = 12;
const SEV_ORDER: Record<string, number> = { urgent: 0, warn: 1, watch: 2, info: 3 };

/** 감지 박스 색 (감지 유형별) */
function boxTone(b: DetBox): string {
  return b.kind === 'area' ? 'red' : VISION_KIND[b.kind].tone;
}

/** 이상 감지 피드를 앞으로 정렬 */
function sortFeeds(feeds: VisionFeed[], aiDown: boolean): VisionFeed[] {
  if (aiDown) return feeds;
  return feeds.slice().sort((a, b) => {
    const av = a.status === 'ok' && a.severity ? SEV_ORDER[a.severity] ?? 3 : 4;
    const bv = b.status === 'ok' && b.severity ? SEV_ORDER[b.severity] ?? 3 : 4;
    return av - bv;
  });
}

/** 영상 타일 (그라데이션 목업 + 감지 영역 강조 + 알림 배너) — 16:9 고정 */
export function FeedTile({ feed, aiDown, size = 'sm', onClick, active }: {
  feed: VisionFeed; aiDown: boolean; size?: 'sm' | 'lg'; onClick?: () => void; active?: boolean;
}) {
  const overlayOn = !aiDown && feed.status === 'ok';
  const alert = overlayOn && !!feed.severity && !!feed.detail;
  const tone = feed.severity ? SEVERITY[feed.severity].tone : 'neutral';
  const critical = alert && feed.severity === 'urgent';
  const Wrapper: 'button' | 'div' = onClick ? 'button' : 'div';
  const alertStyle = alert
    ? { borderColor: `var(--${tone})`, boxShadow: `0 0 0 2px var(--${tone}), 0 0 18px color-mix(in oklab, var(--${tone}) 55%, transparent)` }
    : undefined;

  return (
    <Wrapper
      onClick={onClick}
      style={alertStyle}
      className={cn(
        'group relative aspect-video w-full overflow-hidden rounded-lg border bg-[var(--surface-2)] text-left transition-all',
        alert ? 'border-2' : active ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]/40' : 'border-[var(--border)]',
        onClick && 'hover:brightness-105',
      )}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-[var(--surface-3)] to-[var(--surface)]" />

      {/* 감지 영역 강조 (코너 브래킷 + 하이라이트) + ROI */}
      {overlayOn && feed.roi ? (
        <div className="absolute rounded-md border-2 border-dashed" style={{ left: `${feed.roi.x}%`, top: `${feed.roi.y}%`, width: `${feed.roi.w}%`, height: `${feed.roi.h}%`, borderColor: 'var(--red)', background: 'color-mix(in oklab, var(--red) 7%, transparent)' }} />
      ) : null}
      {overlayOn && feed.boxes.map((b, i) => {
        const bt = boxTone(b);
        return (
          <div key={i} className={cn('absolute', critical && 'animate-pulse')} style={{ left: `${b.x}%`, top: `${b.y}%`, width: `${b.w}%`, height: `${b.h}%` }}>
            <div className="absolute inset-0 rounded-[3px]" style={{ background: `color-mix(in oklab, var(--${bt}) 20%, transparent)`, boxShadow: `0 0 12px var(--${bt}), inset 0 0 0 1.5px var(--${bt})` }} />
            <span className="absolute -left-0.5 -top-0.5 h-2.5 w-2.5 rounded-tl-[3px] border-l-2 border-t-2" style={{ borderColor: `var(--${bt})` }} />
            <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-tr-[3px] border-r-2 border-t-2" style={{ borderColor: `var(--${bt})` }} />
            <span className="absolute -bottom-0.5 -left-0.5 h-2.5 w-2.5 rounded-bl-[3px] border-b-2 border-l-2" style={{ borderColor: `var(--${bt})` }} />
            <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-br-[3px] border-b-2 border-r-2" style={{ borderColor: `var(--${bt})` }} />
          </div>
        );
      })}

      {/* 상단: LIVE / 상태 */}
      <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-1 p-1.5">
        {feed.status === 'offline' ? (
          <span className="rounded bg-black/55 px-1.5 py-0.5 text-[0.58rem] font-bold text-[var(--red)] backdrop-blur-sm">OFFLINE</span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded bg-black/55 px-1.5 py-0.5 text-[0.58rem] font-bold text-white backdrop-blur-sm">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--red)]" />LIVE
          </span>
        )}
        {aiDown && feed.status === 'ok' ? <span className="rounded bg-black/55 px-1.5 py-0.5 text-[0.56rem] font-medium text-white backdrop-blur-sm">AI 비활성</span> : null}
      </div>

      {/* 이상 감지 알림 배너 */}
      {alert ? (
        <div className="absolute inset-x-0 bottom-0">
          <div className="flex items-center gap-1.5 px-2 py-1.5 text-white" style={{ background: `linear-gradient(to top, color-mix(in oklab, var(--${tone}) 92%, transparent), color-mix(in oklab, var(--${tone}) 55%, transparent))` }}>
            <Icon name="alert-triangle" size={size === 'lg' ? 16 : 13} strokeWidth={2.5} className="shrink-0" />
            <span className={cn('truncate font-bold', size === 'lg' ? 'text-[0.95rem]' : 'text-[0.72rem]')}>{feed.detail}</span>
            {feed.confidence != null ? <span className={cn('tnum ml-auto shrink-0 font-bold', size === 'lg' ? 'text-[0.85rem]' : 'text-[0.66rem]')}>{feed.confidence}%</span> : null}
          </div>
          <div className="flex items-center justify-between gap-1 bg-black/55 px-2 py-0.5 backdrop-blur-sm">
            <span className="tnum truncate text-[0.56rem] font-semibold text-white">{feed.camera}</span>
            <span className="truncate text-[0.56rem] text-white/80">{feed.place}</span>
          </div>
        </div>
      ) : (
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent p-1.5">
          <div className="flex items-center justify-between gap-1">
            <span className="tnum truncate text-[0.6rem] font-semibold text-white">{feed.camera}</span>
            {feed.status === 'offline' ? (
              <span className="shrink-0 text-[0.56rem] text-white/80">{feed.lastFrame}</span>
            ) : (
              <span className="shrink-0 text-[0.56rem] font-medium text-white/85">정상</span>
            )}
          </div>
          <div className="truncate text-[0.56rem] text-white/80">{feed.place}</div>
        </div>
      )}
    </Wrapper>
  );
}

function MoreButton({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] px-2 py-1 text-[0.76rem] font-medium text-[var(--fg-muted)] hover:bg-[var(--surface-2)]">
      전체 보기
      <Icon name="chevron-down" size={13} className="-rotate-90" />
    </button>
  );
}

/* ── 카드: 6분할 Vision AI 환경 감시 ─────────────────────────────────────── */

export function VisionWall() {
  const rawFeeds = useEnvStore((s) => s.data.visionFeeds);
  const aiDown = useEnvStore((s) => s.data.visionDown);
  const openWall = useEnvStore((s) => s.openVisionWall);
  const feeds = sortFeeds(rawFeeds, aiDown);
  const detectCount = rawFeeds.filter((f) => !aiDown && f.status === 'ok' && f.severity && f.detail).length;

  return (
    <Card>
      <CardHeader
        title={
          <span className="flex items-center gap-2">
            <Icon name="video" size={16} className="text-[var(--fg-muted)]" />
            Vision AI 환경 감시
            <span className="tnum text-[0.78rem] font-normal text-[var(--fg-subtle)]">{feeds.length}대</span>
            {detectCount > 0 ? <span className="tnum rounded-full bg-[var(--red-soft)] px-2 py-0.5 text-[0.7rem] font-bold text-[var(--red)]">이상 감지 {detectCount}</span> : null}
          </span>
        }
        actions={feeds.length > 0 ? <MoreButton onClick={() => openWall()} /> : undefined}
      />
      <CardBody className="grid gap-2.5">
        {feeds.length === 0 ? (
          <div className="py-8 text-center text-[0.86rem] text-[var(--fg-muted)]">연결된 카메라가 없습니다.</div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {feeds.slice(0, 6).map((f) => (
                <FeedTile key={f.id} feed={f} aiDown={aiDown} onClick={() => openWall(f.id)} />
              ))}
            </div>
            <p className="flex items-center gap-1.5 text-[0.72rem] text-[var(--fg-subtle)]">
              <Icon name="info" size={12} />Vision은 센서 수치의 대체가 아니라 증거·보조 채널입니다. 판정은 측정값·현장 점검으로 확인하세요.
            </p>
          </>
        )}
      </CardBody>
    </Card>
  );
}

/* ── 모달: 영상 모니터 (4x3 + 확대 보기) ─────────────────────────────────── */

export function VisionWallModal() {
  const wall = useEnvStore((s) => s.visionWall);
  const close = useEnvStore((s) => s.closeVisionWall);
  const rawFeeds = useEnvStore((s) => s.data.visionFeeds);
  const aiDown = useEnvStore((s) => s.data.visionDown);
  const openEvent = useEnvStore((s) => s.openEvent);
  const feeds = sortFeeds(rawFeeds, aiDown);
  const [sel, setSel] = useState<string | null>(null);
  const [page, setPage] = useState(0);

  useEffect(() => {
    if (wall) { setSel(wall.focus); setPage(0); }
  }, [wall]);

  if (!wall) return null;

  const pages = Math.max(1, Math.ceil(feeds.length / WALL_PAGE));
  const safePage = Math.min(page, pages - 1);
  const pageFeeds = feeds.slice(safePage * WALL_PAGE, safePage * WALL_PAGE + WALL_PAGE);
  const selected = sel ? feeds.find((f) => f.id === sel) : null;

  return (
    <Modal
      open onClose={close} widthClass="w-[1500px]" bodyMaxHeight="88vh"
      title={
        <span className="flex items-center gap-2">
          <Icon name="video" size={16} />
          Vision AI 환경 감시 모니터
          <span className="tnum rounded-md bg-[var(--surface-2)] px-1.5 py-0.5 text-[0.74rem] font-semibold text-[var(--fg-muted)]">{feeds.length}대</span>
          {aiDown ? <StatusPill tone="neutral">Vision AI 장애 · 감지 비활성</StatusPill> : null}
        </span>
      }
    >
      {selected ? (
        <div className="grid gap-3">
          <div className="flex items-center justify-between">
            <button onClick={() => setSel(null)} className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-[0.78rem] font-medium hover:bg-[var(--surface-2)]">
              <Icon name="chevron-down" size={13} className="rotate-90" />그리드로 돌아가기
            </button>
            <span className="flex items-center gap-2 text-[0.82rem]">
              <span className="tnum font-semibold">{selected.camera}</span>
              <span className="text-[var(--fg-muted)]">{selected.place}</span>
              {selected.eventId ? (
                <button onClick={() => { close(); openEvent(selected.eventId!); }} className="rounded-md border border-[var(--border)] px-2 py-1 text-[0.74rem] font-medium hover:bg-[var(--surface-2)]">이벤트 상세</button>
              ) : null}
            </span>
          </div>
          <div className="mx-auto w-full max-w-[880px]">
            <FeedTile feed={selected} aiDown={aiDown} size="lg" />
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {feeds.map((f) => (
              <div key={f.id} className="w-40 shrink-0">
                <FeedTile feed={f} aiDown={aiDown} active={f.id === sel} onClick={() => setSel(f.id)} />
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid gap-3">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {pageFeeds.map((f) => (
              <FeedTile key={f.id} feed={f} aiDown={aiDown} onClick={() => setSel(f.id)} />
            ))}
          </div>
          <div className="flex items-center justify-between gap-2 text-[0.72rem] text-[var(--fg-subtle)]">
            <span>영상을 선택하면 크게 확대됩니다. Vision은 증거·보조 채널이며, 실제 스트림 연결 전 목업 화면입니다.</span>
            {pages > 1 ? (
              <div className="flex shrink-0 items-center gap-2 text-[0.8rem] text-[var(--fg)]">
                <button onClick={() => setPage(Math.max(0, safePage - 1))} disabled={safePage === 0} className="rounded-md border border-[var(--border)] px-2.5 py-1.5 disabled:opacity-40">이전</button>
                <span className="tnum text-[var(--fg-muted)]">{safePage + 1} / {pages}</span>
                <button onClick={() => setPage(Math.min(pages - 1, safePage + 1))} disabled={safePage >= pages - 1} className="rounded-md border border-[var(--border)] px-2.5 py-1.5 disabled:opacity-40">다음</button>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </Modal>
  );
}
