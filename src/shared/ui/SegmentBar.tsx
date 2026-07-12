/**
 * ============================================================================
 * 파일: src/shared/ui/SegmentBar.tsx
 * 목적: 구성 분포 바 (숫자를 구성 요소로 쪼개 보여주는 미터 + 범례)
 * 설명: KPI 값의 내부 구성(예: 미확인/조치중/완료)을 색 세그먼트 바와 범례로
 *       표현한다. 선 그래프보다 "무엇으로 이루어졌는지"를 잘 전달한다.
 * 주요 export: SegmentBar, type Segment
 * ============================================================================
 */
import { useTranslation } from 'react-i18next';

export interface Segment {
  /** 범례 라벨 i18n 키 (dashboard.seg.*) */
  key: string;
  value: number;
  /** 색 톤 (red/amber/green/violet/blue/neutral) */
  tone: string;
}

/** 톤 → 색. neutral은 약한 회색으로 처리 */
function toneColor(tone: string): string {
  return tone === 'neutral' ? 'var(--fg-subtle)' : `var(--${tone})`;
}

export function SegmentBar({ segments, legendAlign = 'left' }: { segments: Segment[]; legendAlign?: 'left' | 'center' }) {
  const { t } = useTranslation();
  const total = segments.reduce((sum, s) => sum + s.value, 0) || 1; // 0 나누기 방지

  return (
    <div>
      {/* 색 세그먼트 미터 (값 비율만큼 폭 배분) */}
      <div className="flex h-2 w-full gap-1">
        {segments.map((s, i) => (
          <span
            key={i}
            className="h-full rounded-full"
            style={{ width: `${(s.value / total) * 100}%`, background: toneColor(s.tone) }}
          />
        ))}
      </div>

      {/* 범례: 점 + 라벨 + 값 (legendAlign으로 가운데 정렬 지원) */}
      <div className={`mt-2.5 flex flex-wrap gap-x-3 gap-y-1 ${legendAlign === 'center' ? 'justify-center' : ''}`}>
        {segments.map((s, i) => (
          <span
            key={i}
            className="inline-flex items-center gap-1.5 text-[0.72rem] text-[var(--fg-muted)]"
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ background: toneColor(s.tone) }}
            />
            {t(`dashboard.seg.${s.key}`, s.key)}
            <span className="tnum font-semibold text-[var(--fg)]">{s.value}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
