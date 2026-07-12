/**
 * ============================================================================
 * 파일: src/modules/resource/components/CarbonSection.tsx
 * 목적: 자원 순환 "탄소 감축 MRV" 요약 카드
 * 설명: 자원 회수·SRF 대체·매립 회피로 발생한 CO₂ 저감량을 tCO₂e 단위와 산정
 *       근거(효과별 내역·운송 배출 차감)와 함께 보여준다. 단순 고정값이 아니라
 *       금속 회수·SRF 대체·매립 회피 효과의 합에서 운송 배출을 차감한 결과임을
 *       드러내고, 산정 기간·기준 시나리오·산식 버전·데이터 완전성을 병기한다.
 *       완전성이 낮거나 검증 상태가 미흡하면 신뢰도 경고를 노출한다. (MRV: 온실
 *       가스 감축 실적의 측정·보고·검증)
 * 주요 export: CarbonSection
 * ============================================================================
 */
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { Icon } from '@/shared/ui/Icon';
import { StatusPill } from '@/shared/ui/StatusPill';
import { CARBON_VERIFY } from '../mock';
import { useRcStore } from '../store';

/** 효과별 저감 내역 타일 (라벨 + 값 + tCO₂e) */
function Tile({
  label,
  value,
  tone,
  sub,
}: {
  label: string;
  value: number;
  tone?: 'red' | 'green';
  sub?: string;
}) {
  const fg = tone === 'red' ? 'var(--red)' : 'var(--fg)';
  const signed = value >= 0 ? value.toLocaleString() : `-${Math.abs(value).toLocaleString()}`;
  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2.5">
      <div className="text-[0.72rem] text-[var(--fg-subtle)]">{label}</div>
      <div className="tnum mt-0.5 text-[1.05rem] font-semibold leading-none" style={{ color: fg }}>
        {signed}
        <span className="ml-0.5 text-[0.68rem] font-normal text-[var(--fg-muted)]">tCO₂e</span>
      </div>
      {sub ? <div className="mt-1 text-[0.68rem] text-[var(--fg-subtle)]">{sub}</div> : null}
    </div>
  );
}

/** 산정 메타 항목 (라벨 위 · 값 아래 · 어절 단위 줄바꿈으로 음절 잘림 방지) */
function MetaItem({ label, value, tone }: { label: string; value: string; tone?: 'amber' }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <span className="text-[0.68rem] text-[var(--fg-subtle)]">{label}</span>
      <span className="break-keep text-[0.8rem] font-semibold" style={{ color: tone ? `var(--${tone})` : 'var(--fg)' }}>{value}</span>
    </div>
  );
}

export function CarbonSection() {
  const c = useRcStore((s) => s.data.carbon);

  const lowTrust = c.completeness < 80 || c.verify === 'lackData' || c.verify === 'needFix';

  return (
    <Card className="flex flex-col">
      <CardHeader
        title={
          <span className="flex items-center gap-2">
            <Icon name="leaf" size={16} className="text-[var(--fg-muted)]" />
            탄소 감축 MRV
          </span>
        }
        actions={<StatusPill tone={CARBON_VERIFY[c.verify].tone as never}>{CARBON_VERIFY[c.verify].label}</StatusPill>}
      />
      <CardBody className="grid gap-4">
        {/* 총 CO₂ 저감량 (단위·목표 대비 강조) */}
        <div
          className="flex items-end justify-between gap-3 rounded-lg border px-4 py-3"
          style={{ background: 'var(--green-soft)', borderColor: 'var(--green)' }}
        >
          <div>
            <div className="text-[0.74rem] text-[var(--fg-muted)]">총 CO₂ 저감량</div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="tnum text-[2rem] font-bold leading-none" style={{ color: 'var(--green)' }}>
                {c.total.toLocaleString()}
              </span>
              <span className="text-[0.9rem] font-medium text-[var(--fg-muted)]">tCO₂e</span>
            </div>
          </div>
          <div className="text-right">
            <div className="text-[0.72rem] text-[var(--fg-subtle)]">목표 대비</div>
            <div
              className="tnum text-[1.25rem] font-bold leading-none"
              style={{ color: c.targetPct >= 100 ? 'var(--green)' : 'var(--amber)' }}
            >
              {c.targetPct}%
            </div>
          </div>
        </div>

        {/* 효과별 저감 내역 (산정 근거) */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Tile label="금속 회수" value={c.byMetal} tone="green" />
          <Tile label="SRF 대체 효과" value={c.bySrf} tone="green" />
          <Tile label="매립 회피 효과" value={c.byLandfill} tone="green" />
          <Tile label="운송 배출" value={c.transport} tone="red" sub="차감" />
        </div>

        {/* 산정 메타 (라벨 위·값 아래 · 어절 단위 줄바꿈) */}
        <div className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-lg bg-[var(--surface-2)] px-3.5 py-3 text-[0.74rem]">
          <MetaItem label="산정 기간" value={c.period} />
          <MetaItem label="기준 시나리오" value={c.baseline} />
          <MetaItem label="산식 버전" value={c.formula} />
          <MetaItem label="데이터 완전성" value={`${c.completeness}%`} tone={c.completeness < 80 ? 'amber' : undefined} />
        </div>

        {lowTrust ? (
          <div
            className="flex items-start gap-2 rounded-lg border px-3 py-2 text-[0.74rem]"
            style={{ background: 'var(--amber-soft)', borderColor: 'var(--amber)', color: 'var(--amber)' }}
          >
            <Icon name="alert-triangle" size={15} className="mt-0.5 shrink-0" />
            <span>
              데이터 완전성 {c.completeness}% — 탄소 저감 산정 신뢰도가 낮습니다. 보완이 필요합니다.
            </span>
          </div>
        ) : null}

        <p className="border-t border-[var(--border)] pt-2.5 text-[0.72rem] text-[var(--fg-subtle)]">
          MRV: 온실가스 감축 실적의 측정·보고·검증
        </p>
      </CardBody>
    </Card>
  );
}
