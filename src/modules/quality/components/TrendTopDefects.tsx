/**
 * ============================================================================
 * 파일: src/modules/quality/components/TrendTopDefects.tsx
 * 목적: 시간대별 양품률 추세(복합 요약형) + 주요 불량 유형
 * 설명:
 *   - 양품률 추세: 상단(현재 양품률 + 목표 달성/미달 배지) · 중앙(라인+면적 차트,
 *     y축을 실제 범위로 좁혀 변동을 크게) · 하단(목표 미달 시간대 칩)으로 구성해
 *     세로로 긴 카드를 정보로 채우고 전달력을 높인다.
 *   - 주요 불량 유형: 순위 막대. 카드 높이를 채워(h-full) 옆 카드와 높이를 맞춘다.
 * 주요 export: YieldTrend, TopDefects
 * ============================================================================
 */
import {
  ComposedChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, ResponsiveContainer,
} from 'recharts';
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { useQualityStore } from '../store';

/** 시간대별 양품률 추세 (복합 요약형) */
export function YieldTrend() {
  const trend = useQualityStore((s) => s.data.trend);
  const target = trend[0]?.target ?? 99.2;

  if (trend.length === 0) {
    return (
      <Card className="flex h-full flex-col">
        <CardHeader title="시간대별 양품률 추세" actions={<Goal target={target} />} />
        <CardBody className="grid flex-1 place-items-center text-[0.86rem] text-[var(--fg-muted)]">표시할 데이터가 없습니다.</CardBody>
      </Card>
    );
  }

  const current = trend[trend.length - 1].yield;
  const diff = +(current - target).toFixed(1);
  const met = current >= target;
  const ys = trend.map((t) => t.yield);
  const lo = Math.min(...ys, target) - 0.2;
  const hi = Math.max(...ys, target) + 0.2;
  const below = trend.filter((t) => t.yield < target);

  return (
    <Card className="flex h-full flex-col">
      <CardHeader title="시간대별 양품률 추세" actions={<Goal target={target} />} />
      <CardBody className="flex flex-1 flex-col gap-3">
        {/* 상단 요약 */}
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[0.74rem] text-[var(--fg-muted)]">현재 양품률</div>
            <div className="flex items-baseline gap-2">
              <span className="tnum text-[1.8rem] font-semibold leading-none tracking-tight">{current}%</span>
              <span className="tnum text-[0.78rem] font-medium" style={{ color: diff >= 0 ? 'var(--green)' : 'var(--red)' }}>
                목표 대비 {diff >= 0 ? '+' : ''}{diff}%p
              </span>
            </div>
          </div>
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.76rem] font-semibold"
            style={{ background: met ? 'var(--green-soft)' : 'var(--red-soft)', color: met ? 'var(--green)' : 'var(--red)' }}
          >
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: met ? 'var(--green)' : 'var(--red)' }} />
            {met ? '목표 달성' : '목표 미달'}
          </span>
        </div>

        {/* 중앙 차트 */}
        <div className="min-h-[140px] flex-1">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={trend} margin={{ top: 6, right: 10, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="yieldFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.22} />
                  <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="hour" tick={{ fontSize: 11, fill: 'var(--fg-subtle)' }} axisLine={false} tickLine={false} />
              <YAxis
                domain={[lo, hi]}
                tickFormatter={(v) => Number(v).toFixed(1)}
                tick={{ fontSize: 11, fill: 'var(--fg-subtle)' }}
                axisLine={false}
                tickLine={false}
                width={42}
              />
              <Tooltip
                contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, fontSize: 12, color: 'var(--fg)', boxShadow: 'var(--shadow-md)' }}
                labelStyle={{ color: 'var(--fg-muted)' }}
                formatter={(v) => [`${v}%`, '양품률']}
              />
              <ReferenceLine y={target} stroke="var(--amber)" strokeDasharray="4 4" />
              {/* 선 + 면적을 하나의 Area로 (툴팁에 양품률이 한 번만 나오도록) */}
              <Area
                type="monotone"
                dataKey="yield"
                name="양품률"
                stroke="var(--accent)"
                strokeWidth={2}
                fill="url(#yieldFill)"
                dot={{ r: 2, fill: 'var(--accent)' }}
                activeDot={{ r: 4 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {/* 하단 목표 미달 시간대 */}
        <div>
          <div className="mb-1.5 text-[0.74rem] font-medium text-[var(--fg-muted)]">목표 미달 시간대</div>
          {below.length === 0 ? (
            <span className="text-[0.78rem] font-medium text-[var(--green)]">모든 시간대 목표 달성</span>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {below.slice(0, 8).map((t) => (
                <span key={t.hour} className="tnum inline-flex items-center rounded-md bg-[var(--red-soft)] px-1.5 py-0.5 text-[0.72rem] font-medium text-[var(--red)]">
                  {t.hour}시 · {t.yield}%
                </span>
              ))}
              {below.length > 8 ? <span className="self-center text-[0.72rem] text-[var(--fg-subtle)]">외 {below.length - 8}개</span> : null}
            </div>
          )}
        </div>
      </CardBody>
    </Card>
  );
}

/** 목표 표시 (헤더 우측) */
function Goal({ target }: { target: number }) {
  return <span className="text-[0.74rem] text-[var(--fg-subtle)]">목표 {target}%</span>;
}

/** 주요 불량 유형 */
export function TopDefects() {
  const top = useQualityStore((s) => s.data.topDefects);
  const typeFilter = useQualityStore((s) => s.typeFilter);
  const setTypeFilter = useQualityStore((s) => s.setTypeFilter);
  const max = Math.max(1, ...top.map((t) => t.count));

  return (
    <Card className="flex h-full flex-col">
      <CardHeader title="주요 불량 유형" />
      <CardBody className="grid flex-1 content-start gap-3">
        {top.length === 0 ? (
          <div className="grid flex-1 place-items-center text-[0.86rem] text-[var(--fg-muted)]">불량이 없습니다.</div>
        ) : (
          top.map((t, i) => {
            const active = typeFilter === t.type;
            return (
              <button key={t.type} onClick={() => setTypeFilter(t.type)} className={cnBtn(active)}>
                <div className="flex items-center justify-between text-[0.82rem]">
                  <span className="font-medium">
                    <span className="tnum mr-1.5 text-[var(--fg-subtle)]">{i + 1}</span>
                    {t.type}
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="tnum font-semibold">{t.count}건</span>
                    <span className="tnum text-[0.74rem] font-medium" style={{ color: t.delta > 0 ? 'var(--red)' : t.delta < 0 ? 'var(--green)' : 'var(--fg-subtle)' }}>
                      {t.delta > 0 ? '▲' : t.delta < 0 ? '▼' : ''}{t.delta !== 0 ? Math.abs(t.delta) : ''}
                    </span>
                  </span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[var(--surface-2)]">
                  <div className="h-full rounded-full" style={{ width: `${(t.count / max) * 100}%`, background: 'var(--accent)' }} />
                </div>
                <div className="mt-1 text-right text-[0.7rem] text-[var(--fg-subtle)]">전체 불량 중 {t.ratio}%</div>
              </button>
            );
          })
        )}
      </CardBody>
    </Card>
  );
}

/** 활성 상태에 따른 버튼 클래스 */
function cnBtn(active: boolean): string {
  return [
    'w-full rounded-lg px-2 py-1.5 text-left transition-colors',
    active ? 'bg-[var(--accent-soft)]' : 'hover:bg-[var(--surface-2)]',
  ].join(' ');
}
