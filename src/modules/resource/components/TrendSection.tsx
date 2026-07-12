/**
 * ============================================================================
 * 파일: src/modules/resource/components/TrendSection.tsx
 * 목적: 생산·회수 추세 모달 (탭형 시계열 + 목표선)
 * 설명: 원료 투입량·자원 회수율·금속 회수량·SRF 생산량·잔재물률·CO₂ 저감량을
 *       탭으로 전환해 시계열 영역 그래프로 보여준다. 실제값 라인과 목표값 기준선을
 *       함께 표시한다. KPI ①투입량·②회수율·③금속·⑥CO₂ 카드가 해당 탭으로 이 모달을
 *       연다. (실제 API 연결 시 시간대/일/주/월/사용자 지정 기간으로 확장.)
 * 주요 export: TrendModal
 * ============================================================================
 */
import { useEffect, useState } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { Modal } from '@/shared/ui/Modal';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { useRcStore } from '../store';
import { TREND_META, type MetricTrend, type TrendKey } from '../mock';

const tip = { background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, fontSize: 12, color: 'var(--fg)', boxShadow: 'var(--shadow-md)' };
const axis = { fontSize: 11, fill: 'var(--fg-subtle)' };
const TAB_ORDER: TrendKey[] = ['input', 'recovery', 'metal', 'srf', 'residueRate', 'co2'];

function TrendChart({ trend, height }: { trend: MetricTrend; height: number }) {
  const meta = TREND_META[trend.key];
  const target = trend.series[0]?.target ?? 0;
  const maxV = Math.max(target, ...trend.series.map((p) => p.value)) * 1.14;

  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={trend.series} margin={{ top: 10, right: 52, left: -8, bottom: 0 }}>
          <defs>
            <linearGradient id={`rtrend-${trend.key}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.24} />
              <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
          <XAxis dataKey="t" tick={axis} axisLine={false} tickLine={false} />
          <YAxis tick={axis} axisLine={false} tickLine={false} width={44} domain={[0, Math.ceil(maxV)]} />
          <Tooltip contentStyle={tip} labelStyle={{ color: 'var(--fg-muted)' }} formatter={(v: number) => [`${v} ${meta.unit}`, meta.label]} />
          <ReferenceLine y={target} stroke="var(--amber)" strokeDasharray="5 4" label={{ value: `목표 ${target}`, position: 'right', fill: 'var(--amber)', fontSize: 10 }} />
          <Area type="monotone" dataKey="value" name={meta.label} stroke="var(--accent)" strokeWidth={2} fill={`url(#rtrend-${trend.key})`} dot={{ r: 2, fill: 'var(--accent)' }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

function Tabs({ trends, cur, onPick }: { trends: MetricTrend[]; cur: TrendKey; onPick: (k: TrendKey) => void }) {
  const avail = TAB_ORDER.filter((k) => trends.some((t) => t.key === k));
  return (
    <div className="inline-flex flex-wrap rounded-lg bg-[var(--surface-2)] p-0.5">
      {avail.map((k) => (
        <button key={k} onClick={() => onPick(k)} className={cn('rounded-md px-3 py-1 text-[0.78rem] font-medium', cur === k ? 'bg-[var(--surface)] text-[var(--fg)] shadow-[var(--shadow-sm)]' : 'text-[var(--fg-muted)]')}>
          {TREND_META[k].label}
        </button>
      ))}
    </div>
  );
}

export function TrendModal() {
  const trend = useRcStore((s) => s.trend);
  const close = useRcStore((s) => s.closeTrend);
  const trends = useRcStore((s) => s.data.trends);
  const [cur, setCur] = useState<TrendKey>('recovery');

  useEffect(() => {
    if (trend) setCur(trend.key);
  }, [trend]);

  if (!trend) return null;
  const t = trends.find((x) => x.key === cur) ?? trends[0];

  return (
    <Modal open onClose={close} widthClass="w-[980px]" title={
      <span className="flex items-center gap-2"><Icon name="activity" size={16} />생산·회수 추세 {t ? <span className="text-[0.86rem] font-medium text-[var(--fg-muted)]">{TREND_META[t.key].label}</span> : null}</span>
    }>
      <div className="grid gap-3">
        {trends.length === 0 || !t ? (
          <div className="grid h-[360px] place-items-center text-[0.86rem] text-[var(--fg-muted)]">표시할 추세 데이터가 없습니다.</div>
        ) : (
          <>
            <Tabs trends={trends} cur={cur} onPick={setCur} />
            <TrendChart trend={t} height={360} />
            <p className="text-[0.72rem] text-[var(--fg-subtle)]">
              <span className="text-[var(--accent)]">─ 실제값</span> · <span className="text-[var(--amber)]">┈ 목표값</span>. 실제 API 연결 시 시간대/일/주/월 기간 전환과 라인 중단·정비·원료 변경 시점 표시가 추가됩니다.
            </p>
          </>
        )}
      </div>
    </Modal>
  );
}
