/**
 * ============================================================================
 * 파일: src/shared/ui/Sparkline.tsx
 * 목적: 추세 그래프(스파크라인) — 그라데이션 면적 채움 + 컨테이너 폭 채움
 * 설명: viewBox 기반으로 그려 컨테이너 폭(width=100%)을 채운다. 선은
 *       non-scaling-stroke로 두께를 유지하고, 마지막 지점에 강조 점을 찍는다.
 * 주요 export: Sparkline
 * ============================================================================
 */
import { useId } from 'react';

interface SparklineProps {
  data: number[];
  /** 내부 좌표계 폭/높이 (뷰박스 기준) */
  vbWidth?: number;
  height?: number;
  /** 선/채움 색 (기본: 액센트) */
  color?: string;
}

export function Sparkline({
  data,
  vbWidth = 100,
  height = 40,
  color = 'var(--accent)',
}: SparklineProps) {
  const gradientId = useId(); // 그라데이션 중복 방지용 고유 id
  if (data.length < 2) return null;

  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1; // 0 나누기 방지
  const stepX = vbWidth / (data.length - 1);

  // 데이터 → SVG 좌표 (위아래 4px 여백)
  const coords = data.map((v, i) => {
    const x = i * stepX;
    const y = height - 4 - ((v - min) / range) * (height - 8);
    return [x, y] as const;
  });

  const line = coords.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const area = `M ${coords[0][0]},${height} L ${line.replaceAll(' ', ' L ')} L ${coords[coords.length - 1][0]},${height} Z`;
  const last = coords[coords.length - 1];

  return (
    <svg
      width="100%"
      height={height}
      viewBox={`0 0 ${vbWidth} ${height}`}
      preserveAspectRatio="none"
      className="block overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.2" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${gradientId})`} />
      <polyline
        points={line}
        fill="none"
        stroke={color}
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
      {/* 마지막 지점 강조 점 (non-scaling으로 크기 유지) */}
      <circle cx={last[0]} cy={last[1]} r={2} fill={color} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
