/**
 * ============================================================================
 * 파일: src/modules/command-center/components/CameraTile.tsx
 * 목적: 카메라 타일 (라이브 관제 월 · 대시보드 미리보기 공용)
 * 설명: 카메라 영상 자리(그라데이션 목업) 위에 AI 감지 프레임·카메라명·LIVE·구역을
 *       표시한다. compact 옵션으로 대시보드 미리보기용 축소 버전을 렌더한다.
 * 주요 export: CameraTile
 * ============================================================================
 */
import { Icon } from '@/shared/ui/Icon';
import type { FactoryEvent } from '../api';

const RISK_TONE = { high: 'red', medium: 'amber', low: 'green' } as const;

export function CameraTile({ ev, compact = false }: { ev: FactoryEvent; compact?: boolean }) {
  const tone = RISK_TONE[ev.risk];
  return (
    <div className="group relative aspect-video overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface-2)]">
      {/* 영상 자리 (그라데이션 목업) */}
      <div className="absolute inset-0 bg-gradient-to-br from-[var(--surface-3)] to-[var(--surface)]" />

      {/* AI 감지 프레임 */}
      <div
        className="absolute left-[18%] top-[22%] h-[42%] w-[40%] rounded-md border-2"
        style={{ borderColor: `var(--${tone})` }}
      >
        {!compact ? (
          <span
            className="absolute -top-6 left-0 rounded px-1.5 py-0.5 text-[0.66rem] font-semibold text-white"
            style={{ background: `var(--${tone})` }}
          >
            {ev.title}
          </span>
        ) : null}
      </div>

      {/* 상단: 카메라명 + LIVE */}
      <div className="absolute inset-x-0 top-0 flex items-center justify-between p-2">
        <span className="rounded-md bg-black/45 px-1.5 py-0.5 text-[0.66rem] font-medium text-white backdrop-blur-sm">
          {ev.camera}
        </span>
        <span className="flex items-center gap-1 rounded-md bg-black/45 px-1.5 py-0.5 text-[0.6rem] font-semibold text-white backdrop-blur-sm">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--red)]" />
          LIVE
        </span>
      </div>

      {/* 하단: 구역 */}
      <div className="absolute inset-x-0 bottom-0 flex items-center gap-1.5 p-2">
        <Icon name="camera" size={12} className="text-white/80" />
        <span className="truncate text-[0.68rem] font-medium text-white/90">{ev.zone}</span>
      </div>
    </div>
  );
}
