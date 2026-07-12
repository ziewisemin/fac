/**
 * ============================================================================
 * 파일: src/shared/ui/HealthBar.tsx
 * 목적: 설비 건강도(Health Score) 막대
 * 설명: 0~100 값을 색 막대로 표시한다. 값 구간에 따라 초록/앰버/빨강으로
 *       위험도를 색으로 전달한다. (예지보전 테이블 등에서 사용)
 * 주요 export: HealthBar
 * ============================================================================
 */
export function HealthBar({ value }: { value: number }) {
  // 값 구간 → 톤 (70 이상 정상, 40~70 주의, 미만 위험)
  const tone = value >= 70 ? 'green' : value >= 40 ? 'amber' : 'red';
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-24 overflow-hidden rounded-full bg-[var(--surface-3)]">
        <div
          className="h-full rounded-full"
          style={{ width: `${value}%`, background: `var(--${tone})` }}
        />
      </div>
      <span className="tnum w-7 text-right text-[0.78rem] font-medium">{value}</span>
    </div>
  );
}
