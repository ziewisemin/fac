/**
 * ============================================================================
 * 파일: src/modules/maintenance/components/VisionWall.tsx
 * 목적: Vision AI 실시간 영상 카드(6분할) + 영상 모니터 모달(4x4 + 확대 보기)
 * 설명:
 *   - 카드: 고위험 구역 카메라 6개를 실시간 타일로 보여주고, "전체 보기"로 전체
 *     영상 모니터 모달을 연다.
 *   - 모달: 4x4(16개)로 표시하고 카메라가 더 있으면 페이지네이션. 타일을 선택하면
 *     해당 영상이 크게 확대되고 나머지는 하단에 썸네일로 나열된다.
 *   - Vision AI 장애 시 감지 오버레이(박스)를 비활성화하고, 카메라 오프라인은
 *     마지막 프레임 시각과 함께 표시한다. 실제 스트림 연결 전 그라데이션 목업.
 * 주요 export: VisionGrid, VisionWallModal
 * ============================================================================
 */
import { useEffect, useState } from 'react';
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { Modal } from '@/shared/ui/Modal';
import { StatusPill } from '@/shared/ui/StatusPill';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { useMaintStore } from '../store';
import { GRADE, type VisionFeed } from '../mock';
import { MoreButton } from './AssetSection';

const WALL_PAGE = 12; // 모달 4x3 (영상 16:9 비율 유지)

/** 이상 감지 피드가 앞에 오도록 정렬 (심각도 높은 순) */
const VERDICT_ORDER: Record<string, number> = { critical: 0, watch: 1, info: 2, normal: 3 };
function sortFeeds(feeds: VisionFeed[], aiDown: boolean): VisionFeed[] {
  if (aiDown) return feeds;
  return feeds.slice().sort((a, b) => {
    const av = a.status === 'ok' && a.detectType ? VERDICT_ORDER[a.verdict] ?? 3 : 4;
    const bv = b.status === 'ok' && b.detectType ? VERDICT_ORDER[b.verdict] ?? 3 : 4;
    return av - bv;
  });
}

/** 영상 타일 (그라데이션 목업 + 감지 박스 + 상태 라벨) — 16:9 비율 고정 */
function FeedTile({ feed, aiDown, size = 'sm', onClick, active }: {
  feed: VisionFeed;
  aiDown: boolean;
  size?: 'sm' | 'lg';
  onClick?: () => void;
  active?: boolean;
}) {
  const g = GRADE[feed.verdict];
  const tone = g.tone;
  const overlayOn = !aiDown && feed.status === 'ok';
  // 이상 감지: AI가 켜져 있고 외관 이상 유형이 있으며 정상이 아닌 경우 → 강조
  const alert = overlayOn && !!feed.detectType && feed.verdict !== 'normal';
  const critical = alert && feed.verdict === 'critical';
  const Wrapper: 'button' | 'div' = onClick ? 'button' : 'div';

  // 이상 감지 시 심각도 색 테두리 + 글로우로 눈에 띄게 한다.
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

      {/* 감지 영역 강조 — 인식한 부분만 조준하듯 표시 (코너 브래킷 + 영역 하이라이트) */}
      {overlayOn && feed.detections.map((det, i) => (
        <div
          key={i}
          className={cn('absolute', critical && 'animate-pulse')}
          style={{ left: `${det.x}%`, top: `${det.y}%`, width: `${det.w}%`, height: `${det.h}%` }}
        >
          {/* 영역 내부만 은은히 하이라이트 + 발광 테두리 */}
          <div className="absolute inset-0 rounded-[3px]" style={{ background: `color-mix(in oklab, var(--${tone}) 22%, transparent)`, boxShadow: `0 0 12px var(--${tone}), inset 0 0 0 1.5px var(--${tone})` }} />
          {/* 코너 브래킷 (조준선) */}
          <span className="absolute -left-0.5 -top-0.5 h-2.5 w-2.5 rounded-tl-[3px] border-l-2 border-t-2" style={{ borderColor: `var(--${tone})` }} />
          <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-tr-[3px] border-r-2 border-t-2" style={{ borderColor: `var(--${tone})` }} />
          <span className="absolute -bottom-0.5 -left-0.5 h-2.5 w-2.5 rounded-bl-[3px] border-b-2 border-l-2" style={{ borderColor: `var(--${tone})` }} />
          <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-br-[3px] border-b-2 border-r-2" style={{ borderColor: `var(--${tone})` }} />
        </div>
      ))}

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

      {/* 이상 감지 알림 — 문구를 크게 강조 (하단 풀폭 배너) */}
      {alert ? (
        <div className="absolute inset-x-0 bottom-0">
          <div className="flex items-center gap-1.5 px-2 py-1.5 text-white" style={{ background: `linear-gradient(to top, color-mix(in oklab, var(--${tone}) 92%, transparent), color-mix(in oklab, var(--${tone}) 55%, transparent))` }}>
            <Icon name="alert-triangle" size={size === 'lg' ? 16 : 13} strokeWidth={2.5} className="shrink-0" />
            <span className={cn('truncate font-bold', size === 'lg' ? 'text-[0.95rem]' : 'text-[0.72rem]')}>{feed.detectType}</span>
            <span className={cn('tnum ml-auto shrink-0 font-bold', size === 'lg' ? 'text-[0.85rem]' : 'text-[0.66rem]')}>{feed.confidence}%</span>
          </div>
          <div className="flex items-center justify-between gap-1 bg-black/55 px-2 py-0.5 backdrop-blur-sm">
            <span className="tnum truncate text-[0.56rem] font-semibold text-white">{feed.camera}</span>
            <span className="truncate text-[0.56rem] text-white/80">{feed.location}</span>
          </div>
        </div>
      ) : (
        /* 정상/오프라인: 담백한 하단 정보 */
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent p-1.5">
          <div className="flex items-center justify-between gap-1">
            <span className="tnum truncate text-[0.6rem] font-semibold text-white">{feed.camera}</span>
            {feed.status === 'offline' ? (
              <span className="shrink-0 text-[0.56rem] text-white/80">{feed.lastFrame}</span>
            ) : (
              <span className="shrink-0 text-[0.56rem] font-medium text-white/85">{g.label}</span>
            )}
          </div>
          <div className="truncate text-[0.56rem] text-white/80">{feed.location}</div>
        </div>
      )}
    </Wrapper>
  );
}

/* ── 카드: 6분할 실시간 영상 ─────────────────────────────────────────────── */

export function VisionGrid() {
  const rawFeeds = useMaintStore((s) => s.data.visionFeeds);
  const aiDown = useMaintStore((s) => s.data.visionAiDown);
  const openWall = useMaintStore((s) => s.openVisionWall);
  const feeds = sortFeeds(rawFeeds, aiDown); // 이상 감지 우선 노출
  const detectCount = rawFeeds.filter((f) => !aiDown && f.status === 'ok' && f.detectType).length;

  return (
    <Card>
      <CardHeader
        title={
          <span className="flex items-center gap-2">
            <Icon name="camera" size={16} className="text-[var(--fg-muted)]" />
            Vision AI 실시간 영상
            <span className="tnum text-[0.78rem] font-normal text-[var(--fg-subtle)]">{feeds.length}대</span>
            {detectCount > 0 ? <span className="tnum rounded-full bg-[var(--red-soft)] px-2 py-0.5 text-[0.7rem] font-bold text-[var(--red)]">이상 감지 {detectCount}</span> : null}
          </span>
        }
        actions={feeds.length > 0 ? <MoreButton onClick={() => openWall()} /> : undefined}
      />
      <CardBody>
        {feeds.length === 0 ? (
          <div className="py-8 text-center text-[0.86rem] text-[var(--fg-muted)]">연결된 카메라가 없습니다.</div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {feeds.slice(0, 6).map((f) => (
              <FeedTile key={f.id} feed={f} aiDown={aiDown} onClick={() => openWall(f.id)} />
            ))}
          </div>
        )}
      </CardBody>
    </Card>
  );
}

/* ── 모달: 영상 모니터 (4x4 + 확대 보기) ─────────────────────────────────────── */

export function VisionWallModal() {
  const wall = useMaintStore((s) => s.visionWall);
  const close = useMaintStore((s) => s.closeVisionWall);
  const rawFeeds = useMaintStore((s) => s.data.visionFeeds);
  const aiDown = useMaintStore((s) => s.data.visionAiDown);
  const feeds = sortFeeds(rawFeeds, aiDown); // 이상 감지 우선 노출
  const openAsset = useMaintStore((s) => s.openAsset);
  const [sel, setSel] = useState<string | null>(null);
  const [page, setPage] = useState(0);

  // 모달이 열릴 때 focus 피드를 선택 상태로 초기화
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
          <Icon name="camera" size={16} />
          Vision AI 실시간 영상 모니터
          <span className="tnum rounded-md bg-[var(--surface-2)] px-1.5 py-0.5 text-[0.74rem] font-semibold text-[var(--fg-muted)]">{feeds.length}대</span>
          {aiDown ? <StatusPill tone="neutral">Vision AI 장애 · 감지 비활성</StatusPill> : null}
        </span>
      }
    >
      {selected ? (
        /* 확대 보기: 선택 영상 크게 + 하단 썸네일 나열 */
        <div className="grid gap-3">
          <div className="flex items-center justify-between">
            <button onClick={() => setSel(null)} className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-[0.78rem] font-medium hover:bg-[var(--surface-2)]">
              <Icon name="chevron-down" size={13} className="rotate-90" />그리드로 돌아가기
            </button>
            <span className="flex items-center gap-2 text-[0.82rem]">
              <span className="tnum font-semibold">{selected.camera}</span>
              <span className="text-[var(--fg-muted)]">{selected.location}</span>
              {selected.assetId ? (
                <button onClick={() => { close(); openAsset(selected.assetId!); }} className="rounded-md border border-[var(--border)] px-2 py-1 text-[0.74rem] font-medium hover:bg-[var(--surface-2)]">설비 상세</button>
              ) : null}
            </span>
          </div>

          {/* 큰 영상 (16:9 유지) */}
          <div className="mx-auto w-full max-w-[880px]">
            <FeedTile feed={selected} aiDown={aiDown} size="lg" />
          </div>

          {/* 하단 썸네일 나열 (현재 선택 강조) */}
          <div className="flex gap-2 overflow-x-auto pb-1">
            {feeds.map((f) => (
              <div key={f.id} className="w-40 shrink-0">
                <FeedTile feed={f} aiDown={aiDown} active={f.id === sel} onClick={() => setSel(f.id)} />
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* 4x3 그리드 (12개/페이지) — 영상 16:9 비율 유지 */
        <div className="grid gap-3">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {pageFeeds.map((f) => (
              <FeedTile key={f.id} feed={f} aiDown={aiDown} onClick={() => setSel(f.id)} />
            ))}
          </div>
          <div className="flex items-center justify-between gap-2 text-[0.72rem] text-[var(--fg-subtle)]">
            <span>영상을 선택하면 크게 확대되고 나머지 영상이 하단에 나열됩니다. · 실제 스트림 연결 전 목업 화면입니다.</span>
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
