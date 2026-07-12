/**
 * ============================================================================
 * 파일: src/modules/resource/components/FlowSection.tsx
 * 목적: 자원 순환 "투입·회수·잔재물 흐름" + "질량수지" 카드
 * 설명: 원료 투입 → 전처리·파쇄 → 금속 회수 / 재활용 원료 → SRF 생산 → 잔재물 →
 *       최종 처분까지의 자원 흐름을 단계형(Sankey 스타일)으로 시각화하고, 각
 *       단계의 중량·투입 대비 비율·전일 대비 증감·전 단계 대비 손실을 보여준다.
 *       하단 질량수지 패널은 투입/산출 균형(총 투입·회수·SRF·잔재물·재고·수분
 *       보정)과 질량수지 차이·데이터 완전성을 임계값 기반으로 판정해, 회수율·
 *       탄소 저감량 신뢰도에 영향을 주는 계량 이상을 조기에 드러낸다.
 * 주요 export: FlowSection
 * ============================================================================
 */
import { Fragment } from 'react';
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { Icon } from '@/shared/ui/Icon';
import { StatusPill } from '@/shared/ui/StatusPill';
import { useRcStore } from '../store';
import type { TrendKey, FlowStage } from '../mock';

/** 입력 공정 단계(투입·전처리)와 산출 단계(회수·생산·잔재물) 구분 */
const INPUT_KEYS = ['feed', 'shred'];
const OUTPUT_KEYS = ['metal', 'plastic', 'srf', 'residue'];

/** 흐름 단계 → 대응 추세 탭 (클릭 시 해당 추세 모달로 연결) */
const STAGE_TREND: Record<string, TrendKey> = {
  feed: 'input', shred: 'input', metal: 'metal', plastic: 'recovery',
  srf: 'srf', residue: 'residueRate', disposal: 'residueRate',
};

/** tone 문자열 → CSS 변수 (accent·neutral 예외 처리) */
const toneColor = (t: string) =>
  t === 'neutral' ? 'var(--fg-muted)' : t === 'accent' ? 'var(--accent)' : `var(--${t})`;

/** 소형 지표 타일 (라벨 + 값 + 단위) — 톤 지정 시 강조 */
function Tile({
  label,
  value,
  unit,
  sub,
  tone,
}: {
  label: string;
  value: string | number;
  unit?: string;
  sub?: string;
  tone?: 'red' | 'amber' | 'green';
}) {
  const fg = tone ? `var(--${tone})` : 'var(--fg)';
  const bg = tone ? `var(--${tone}-soft)` : 'var(--surface)';
  const bd = tone ? `var(--${tone})` : 'var(--border)';
  return (
    <div className="rounded-lg border p-2.5" style={{ background: bg, borderColor: bd }}>
      <div className="text-[0.72rem] text-[var(--fg-subtle)]">{label}</div>
      <div className="tnum mt-0.5 text-[1.05rem] font-semibold leading-none" style={{ color: fg }}>
        {value}
        {unit ? <span className="ml-0.5 text-[0.72rem] font-normal text-[var(--fg-muted)]">{unit}</span> : null}
      </div>
      {sub ? <div className="mt-1 text-[0.68rem] text-[var(--fg-subtle)]">{sub}</div> : null}
    </div>
  );
}

export function FlowSection() {
  const flow = useRcStore((s) => s.data.flow);
  const mass = useRcStore((s) => s.data.mass);
  const openTrend = useRcStore((s) => s.openTrend);

  // 질량수지 차이 판정 (임계값: ≤1% 정상 · ≤3% 확인 필요 · 초과 점검)
  const diffTone: 'green' | 'amber' | 'red' = mass.diffPct <= 1 ? 'green' : mass.diffPct <= 3 ? 'amber' : 'red';
  const diffLabel = diffTone === 'green' ? '정상' : diffTone === 'amber' ? '확인 필요' : '데이터·계량 점검';
  const lowTrust = mass.diffPct > 3 || mass.completeness < 80;

  return (
    <Card className="flex flex-col">
      <CardHeader
        title={
          <span className="flex items-center gap-2">
            <Icon name="arrow-left-right" size={16} className="text-[var(--fg-muted)]" />
            투입·회수·잔재물 흐름
          </span>
        }
      />
      <CardBody className="grid gap-4">
        {flow.length === 0 ? (
          <p className="rounded-lg bg-[var(--surface-2)] px-4 py-6 text-center text-[0.82rem] text-[var(--fg-muted)]">
            자원 흐름 데이터가 없습니다.
          </p>
        ) : (
          <>
            {/* (A) 자원 흐름 — 투입/전처리 요약 → 산출 분배 바 → 범례 */}
            {(() => {
              const inputs = flow.filter((f) => INPUT_KEYS.includes(f.key));
              const outputs = OUTPUT_KEYS.map((k) => flow.find((f) => f.key === k)).filter(Boolean) as FlowStage[];
              const outTotal = outputs.reduce((a, o) => a + o.weight, 0) || 1;
              return (
                <div className="grid gap-4">
                  {/* 투입 → 전처리 요약 (절제된 인라인) */}
                  {inputs.length > 0 ? (
                    <div className="flex flex-wrap items-center gap-x-1 gap-y-2">
                      {inputs.map((st, i) => (
                        <Fragment key={st.key}>
                          {i > 0 ? <Icon name="chevron-down" size={15} className="mx-1.5 -rotate-90 text-[var(--fg-subtle)]" /> : null}
                          <div className="flex items-baseline gap-1.5">
                            <span className="text-[0.78rem] font-medium text-[var(--fg-muted)]">{st.label}</span>
                            <span className="tnum text-[1.15rem] font-bold tracking-tight text-[var(--fg)]">{st.weight.toLocaleString()}</span>
                            <span className="text-[0.72rem] text-[var(--fg-muted)]">t</span>
                            {st.lossFromPrev ? <span className="tnum ml-0.5 text-[0.68rem] text-[var(--fg-subtle)]">손실 −{st.lossFromPrev}t</span> : null}
                          </div>
                        </Fragment>
                      ))}
                    </div>
                  ) : null}

                  {/* 산출 분배 바 */}
                  {outputs.length > 0 ? (
                    <div className="grid gap-2.5">
                      <div className="flex items-center justify-between text-[0.74rem]">
                        <span className="font-semibold text-[var(--fg)]">산출 분배</span>
                        <span className="tnum text-[var(--fg-subtle)]">회수·생산·잔재물 {outTotal.toLocaleString()} t</span>
                      </div>
                      <div className="flex h-14 w-full overflow-hidden rounded-xl border border-[var(--border)]">
                        {outputs.map((o) => {
                          const w = (o.weight / outTotal) * 100;
                          const c = toneColor(o.tone);
                          const trendKey = STAGE_TREND[o.key];
                          return (
                            <button
                              key={o.key}
                              type="button"
                              onClick={trendKey ? () => openTrend(trendKey) : undefined}
                              disabled={!trendKey}
                              title={`${o.label} · ${o.weight.toLocaleString()}t · 투입 대비 ${o.ratio}%`}
                              style={{ width: `${w}%`, background: `color-mix(in oklab, ${c} 14%, var(--surface))` }}
                              className="group relative flex flex-col justify-center overflow-hidden border-r border-[var(--border)] px-2.5 text-left transition-colors last:border-r-0 enabled:hover:brightness-[0.97] disabled:cursor-default"
                            >
                              <span className="absolute inset-y-0 left-0 w-[3px]" style={{ background: c }} />
                              <span className="truncate text-[0.74rem] font-semibold leading-tight" style={{ color: c }}>{o.label}</span>
                              <span className="tnum truncate text-[0.68rem] leading-tight text-[var(--fg-muted)]">{o.weight.toLocaleString()}t · {o.ratio}%</span>
                            </button>
                          );
                        })}
                      </div>

                      {/* 범례 (전일 대비) */}
                      <div className="grid grid-cols-2 gap-x-5 gap-y-2 sm:grid-cols-4">
                        {outputs.map((o) => {
                          const up = o.vsYesterday >= 0;
                          const c = toneColor(o.tone);
                          return (
                            <div key={o.key} className="flex items-center justify-between gap-2 text-[0.76rem]">
                              <span className="flex min-w-0 items-center gap-1.5">
                                <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: c }} />
                                <span className="truncate text-[var(--fg-muted)]">{o.label}</span>
                              </span>
                              <span className="inline-flex shrink-0 items-center gap-0.5 tnum text-[0.72rem] font-semibold" style={{ color: up ? 'var(--green)' : 'var(--red)' }}>
                                <Icon name={up ? 'trending-up' : 'trending-down'} size={11} strokeWidth={2.5} />
                                {up ? '+' : ''}{o.vsYesterday}%p
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : null}
                </div>
              );
            })()}

            {/* (B) 질량수지 패널 */}
            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)]/40 p-3">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[0.82rem] font-semibold text-[var(--fg)]">
                  <Icon name="recycle" size={14} className="text-[var(--fg-muted)]" />
                  질량수지
                </span>
                <StatusPill tone={diffTone}>
                  질량수지 차이 {mass.diffPct}% · {diffLabel}
                </StatusPill>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <Tile label="총 투입량" value={mass.input.toLocaleString()} unit="t" />
                <Tile label="총 회수량" value={mass.recovered.toLocaleString()} unit="t" />
                <Tile label="SRF 생산량" value={mass.srf.toLocaleString()} unit="t" />
                <Tile label="잔재물량" value={mass.residue.toLocaleString()} unit="t" />
                <Tile label="공정 중 재고" value={mass.inProcess.toLocaleString()} unit="t" />
                <Tile label="수분 보정량" value={mass.moisture.toLocaleString()} unit="t" />
                <Tile
                  label="질량수지 차이"
                  value={mass.diffPct}
                  unit="%"
                  tone={diffTone}
                  sub={diffLabel}
                />
                <Tile
                  label="데이터 완전성"
                  value={mass.completeness}
                  unit="%"
                  tone={mass.completeness < 80 ? 'amber' : undefined}
                />
              </div>

              {lowTrust ? (
                <div
                  className="mt-2.5 flex items-start gap-2 rounded-lg border px-3 py-2 text-[0.74rem]"
                  style={{ background: 'var(--amber-soft)', borderColor: 'var(--amber)', color: 'var(--amber)' }}
                >
                  <Icon name="alert-triangle" size={15} className="mt-0.5 shrink-0" />
                  <span>
                    {mass.note ? <span className="font-semibold">{mass.note} · </span> : null}
                    질량수지 차이가 커 회수율·탄소 저감량 신뢰도가 낮을 수 있습니다.
                  </span>
                </div>
              ) : mass.note ? (
                <p className="mt-2.5 text-[0.72rem] text-[var(--fg-subtle)]">{mass.note}</p>
              ) : null}
            </div>
          </>
        )}

        <p className="flex items-center gap-1.5 border-t border-[var(--border)] pt-2.5 text-[0.72rem] text-[var(--fg-subtle)]">
          <Icon name="info" size={12} className="shrink-0" />
          각 흐름 단계를 클릭하면 해당 자원의 추세 그래프가 열립니다. · 질량수지: 투입량과 산출량의 균형을 확인하는 계산
        </p>
      </CardBody>
    </Card>
  );
}
