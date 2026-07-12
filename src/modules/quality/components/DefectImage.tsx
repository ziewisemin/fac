/**
 * ============================================================================
 * 파일: src/modules/quality/components/DefectImage.tsx
 * 목적: 검사 이미지/영상 목업 + AI 감지 박스 + 뷰 전환
 * 설명: 실제 영상 스트림 연결 전, 그라데이션 목업 위에 AI 감지 박스·결함 라벨·
 *       신뢰도를 표시한다. 뷰 모드(원본/AI 판정/정상 기준)를 지원한다.
 *       (실시간 검사 화면, 불량 상세 드로어에서 공용 사용)
 * 주요 export: DefectImage, ImageView
 * ============================================================================
 */
import type { Defect } from '../mock';
import { SEVERITY } from '../mock';

export type ImageView = 'original' | 'ai' | 'ref';

export function DefectImage({
  defect,
  view,
  camera,
}: {
  defect?: Defect;
  view: ImageView;
  camera?: string;
}) {
  const tone = defect ? SEVERITY[defect.severity].tone : 'neutral';
  const showBox = view === 'ai' && defect;

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface-2)]">
      {/* 영상/이미지 자리 (그라데이션 목업) */}
      <div className="absolute inset-0 bg-gradient-to-br from-[var(--surface-3)] to-[var(--surface)]" />

      {/* AI 감지 박스 */}
      {showBox ? (
        <div
          className="absolute left-[22%] top-[26%] h-[40%] w-[34%] rounded-md border-2"
          style={{ borderColor: `var(--${tone})` }}
        >
          <span
            className="absolute -top-6 left-0 whitespace-nowrap rounded px-1.5 py-0.5 text-[0.66rem] font-semibold text-white"
            style={{ background: `var(--${tone})` }}
          >
            {defect!.type} · {defect!.aiConfidence}%
          </span>
        </div>
      ) : null}

      {/* 상단 라벨 (뷰 모드 · 카메라) */}
      <div className="absolute inset-x-0 top-0 flex items-center justify-between p-2">
        <span className="rounded-md bg-black/45 px-1.5 py-0.5 text-[0.64rem] font-medium text-white backdrop-blur-sm">
          {view === 'original' ? '원본' : view === 'ai' ? 'AI 판정' : '정상 기준'}
        </span>
        {camera ? (
          <span className="rounded-md bg-black/45 px-1.5 py-0.5 text-[0.62rem] font-medium text-white backdrop-blur-sm">
            {camera}
          </span>
        ) : null}
      </div>

      {/* 정상 기준 안내 */}
      {view === 'ref' ? (
        <div className="absolute inset-0 grid place-items-center text-[0.78rem] font-medium text-[var(--fg-subtle)]">
          정상 기준 이미지
        </div>
      ) : null}
    </div>
  );
}
