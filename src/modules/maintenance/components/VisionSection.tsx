/**
 * ============================================================================
 * 파일: src/modules/maintenance/components/VisionSection.tsx
 * 목적: 예지 보전 Vision AI 증거 영역 (드로어 탭 + 크게 보기 모달)
 * 설명:
 *   - Vision AI는 고위험 구역에만 설치된다. 미설치 설비는 시계열 단독 감시 안내를
 *     표시하고, 카메라 오프라인 시 마지막 정상 프레임 시각과 함께 "Vision 판정
 *     사용 불가 · 시계열 감시는 계속 진행"을 명시한다.
 *   - AI 증거 영상: 현재 스냅샷(감지 박스) / 정상 기준 비교는 모달 탭에서 제공.
 *   - 실제 스트림 연결 전이므로 그라데이션 목업으로 렌더링한다.
 * 주요 export: DrawerVision, VisionModal
 * ============================================================================
 */
import { useState } from 'react';
import { Modal } from '@/shared/ui/Modal';
import { StatusPill } from '@/shared/ui/StatusPill';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { useMaintStore } from '../store';
import { GRADE, type Asset, type VisionInfo } from '../mock';

/** 영상 프레임 목업 (그라데이션 + 라벨 + AI 감지 박스) */
function Frame({ title, camera, detections, tone }: {
  title: string;
  camera: string;
  detections?: VisionInfo['detections'];
  tone?: string;
}) {
  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface-2)]">
      <div className="absolute inset-0 bg-gradient-to-br from-[var(--surface-3)] to-[var(--surface)]" />
      {(detections ?? []).map((det, i) => (
        <div
          key={i}
          className="absolute rounded-md border-2"
          style={{ left: `${det.x}%`, top: `${det.y}%`, width: `${det.w}%`, height: `${det.h}%`, borderColor: `var(--${tone ?? 'red'})` }}
        >
          <span className="absolute -top-5 left-0 whitespace-nowrap rounded px-1 py-0.5 text-[0.6rem] font-semibold text-white" style={{ background: `var(--${tone ?? 'red'})` }}>
            {det.label} · {det.confidence}%
          </span>
        </div>
      ))}
      <div className="absolute inset-x-0 top-0 flex items-center justify-between p-1.5">
        <span className="rounded bg-black/45 px-1.5 py-0.5 text-[0.6rem] font-medium text-white backdrop-blur-sm">{title}</span>
        <span className="rounded bg-black/45 px-1.5 py-0.5 text-[0.58rem] font-medium text-white backdrop-blur-sm">{camera}</span>
      </div>
      {title === '정상 기준' ? (
        <div className="absolute inset-0 grid place-items-center text-[0.72rem] font-medium text-[var(--fg-subtle)]">정상 기준 영상</div>
      ) : null}
    </div>
  );
}

/** 설비 상세 드로어의 Vision AI 탭 내용 */
export function DrawerVision({ asset }: { asset: Asset }) {
  const openVisionModal = useMaintStore((s) => s.openVisionModal);
  const visionAiDown = useMaintStore((s) => s.data.visionAiDown);
  const v = asset.vision;

  // Vision 미설치 설비 — 시계열 단독 감시 안내
  if (!v) {
    return (
      <div className="mt-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
        <div className="flex items-center gap-2.5 text-[0.8rem] text-[var(--fg-muted)]">
          <Icon name="camera" size={15} className="shrink-0 text-[var(--fg-subtle)]" />
          Vision 감시 미적용 설비 — 시계열 AI 기반으로 감시 중입니다.
        </div>
        <div className="mt-1.5 text-[0.72rem] text-[var(--fg-subtle)]">
          Vision AI는 고위험 구역(P1 12~16개소)부터 적용되며 이후 확대 예정입니다.
        </div>
      </div>
    );
  }

  const verdict = GRADE[v.verdict];
  const tone = verdict.tone;

  return (
    <div className="mt-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
      <div className="mb-2.5 flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-[0.82rem] font-semibold">
          <Icon name="camera" size={14} className="text-[var(--fg-muted)]" />Vision AI 외관 감시
        </span>
        <span className="flex items-center gap-1.5">
          {visionAiDown ? <StatusPill tone="neutral">Vision AI 장애 · 판정 불가</StatusPill>
            : v.detectType ? <StatusPill tone={tone as never}>{v.detectType} · {v.confidence}%</StatusPill>
            : <StatusPill tone="green">외관 이상 없음</StatusPill>}
        </span>
      </div>
      <div className="mb-1.5 text-[0.72rem] text-[var(--fg-subtle)]">감시 부위: {v.watchPoint} · {v.camera} · 마지막 프레임 {v.lastFrame}</div>

      {v.status === 'offline' ? (
        <div className="grid aspect-video place-items-center gap-1 rounded-lg border border-[var(--red)]/40 bg-[var(--red-soft)] p-3 text-center">
          <Icon name="wifi-off" size={20} className="text-[var(--red)]" />
          <span className="text-[0.8rem] font-semibold text-[var(--red)]">카메라 오프라인 · 마지막 프레임 {v.lastFrame}</span>
          <span className="text-[0.72rem] text-[var(--fg-muted)]">현재 Vision 판정 사용 불가 — 시계열 감시는 계속 진행 중입니다.</span>
        </div>
      ) : (
        <>
          <button onClick={() => openVisionModal(asset.id)} className="block w-full transition-opacity hover:opacity-90" aria-label="영상 크게 보기">
            <Frame title="현재 스냅샷" camera={v.camera} detections={visionAiDown ? [] : v.detections} tone={tone} />
          </button>
          <div className="mt-1 text-right text-[0.7rem] text-[var(--fg-subtle)]">영상 클릭 시 크게 보기 · 정상 기준 영상과 비교</div>
        </>
      )}
    </div>
  );
}

/** Vision 영상 크게 보기 모달 — 탭으로 현재 스냅샷 / 정상 기준 전환 (드로어 유지) */
export function VisionModal() {
  const assetId = useMaintStore((s) => s.visionModalAssetId);
  const close = useMaintStore((s) => s.closeVisionModal);
  const assets = useMaintStore((s) => s.data.assets);
  const visionAiDown = useMaintStore((s) => s.data.visionAiDown);
  const [tab, setTab] = useState<'current' | 'ref'>('current');

  const asset = assets.find((a) => a.id === assetId);
  if (!asset || !asset.vision) return null;
  const v = asset.vision;
  const verdict = GRADE[v.verdict];

  return (
    <Modal
      open
      onClose={() => { setTab('current'); close(); }}
      widthClass="w-[860px]"
      title={
        <span className="flex items-center gap-2">
          AI 증거 영상
          <span className="text-[0.82rem] font-medium text-[var(--fg-muted)]">· {asset.name}</span>
          {visionAiDown ? <StatusPill tone="neutral">Vision AI 장애</StatusPill>
            : v.detectType ? <StatusPill tone={verdict.tone as never}>{v.detectType} · {v.confidence}%</StatusPill>
            : <StatusPill tone="green">외관 이상 없음</StatusPill>}
        </span>
      }
    >
      <div className="grid gap-3">
        <div className="flex items-center justify-between">
          <span className="text-[0.76rem] text-[var(--fg-subtle)]">감시 부위: {v.watchPoint} · {v.camera} · 마지막 프레임 {v.lastFrame}</span>
          <div className="inline-flex rounded-lg bg-[var(--surface-2)] p-0.5">
            {([['current', '현재 스냅샷'], ['ref', '정상 기준']] as const).map(([id, label]) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={cn('rounded-md px-3 py-1 text-[0.78rem] font-medium', tab === id ? 'bg-[var(--surface)] text-[var(--fg)] shadow-[var(--shadow-sm)]' : 'text-[var(--fg-muted)]')}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {tab === 'current' ? (
          <Frame title="현재 스냅샷" camera={v.camera} detections={visionAiDown ? [] : v.detections} tone={verdict.tone} />
        ) : (
          <Frame title="정상 기준" camera={v.camera} />
        )}

        <div className="text-[0.72rem] text-[var(--fg-subtle)]">
          {tab === 'current'
            ? visionAiDown ? 'Vision AI 장애로 감지 결과를 표시할 수 없습니다. 시계열 감시는 계속 진행 중입니다.'
              : v.detections.length > 0 ? 'AI가 감지한 외관 이상 영역이 박스로 표시됩니다. 이벤트 전후 클립은 실제 스트림 연결 시 제공됩니다.'
              : '현재 감지된 외관 이상이 없습니다.'
            : '정상 상태의 기준 영상입니다. 현재 스냅샷과 비교해 외관 변화를 확인하세요.'}
        </div>
      </div>
    </Modal>
  );
}
