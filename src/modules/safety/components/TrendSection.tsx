/**
 * ============================================================================
 * 파일: src/modules/safety/components/TrendSection.tsx
 * 목적: 안전 이벤트 추세 모달(차원 선택 차트) + 반복 위험 구역 카드
 * 설명: 실시간 안전 이벤트 카드의 "안전 이벤트 추세" 버튼으로 여는 모달. 시간대별/
 *       일별/유형별/구역별/교대조별 차원을 선택하면 그에 맞는 그래프(시계열=영역,
 *       범주=막대)로 표현한다. 반복 위험 구역 카드는 구역×유형 반복 순위를 보여준다.
 * 주요 export: TrendModal, RepeatRisks
 * ============================================================================
 */
import { useState } from 'react';
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { Modal } from '@/shared/ui/Modal';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { useSafetyStore } from '../store';
import { EVENT_TYPE } from '../mock';

const tip = { background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, fontSize: 12, color: 'var(--fg)', boxShadow: 'var(--shadow-md)' };
const axis = { fontSize: 11, fill: 'var(--fg-subtle)' };

type Dim = 'hourly' | 'daily' | 'type' | 'zone' | 'shift';
const DIMS: { id: Dim; label: string; kind: 'area' | 'bar' }[] = [
  { id: 'hourly', label: '시간대별', kind: 'area' },
  { id: 'daily', label: '일별', kind: 'area' },
  { id: 'type', label: '유형별', kind: 'bar' },
  { id: 'zone', label: '구역별', kind: 'bar' },
  { id: 'shift', label: '교대조별', kind: 'bar' },
];

/** 안전 이벤트 추세 모달 — 선택한 차원에 맞춰 그래프로 표현 */
export function TrendModal() {
  const open = useSafetyStore((s) => s.trendOpen);
  const close = useSafetyStore((s) => s.closeTrend);
  const data = useSafetyStore((s) => s.data);
  const [dim, setDim] = useState<Dim>('hourly');

  if (!open) return null;
  const cfg = DIMS.find((d) => d.id === dim)!;

  // 차원별 차트 데이터 (범주형은 라벨/색을 EVENT_TYPE에서 파생)
  const chart = (() => {
    switch (dim) {
      case 'hourly': return { data: data.hourly.map((h) => ({ x: `${h.t}시`, count: h.count })), unit: '시', empty: data.hourly.length === 0 };
      case 'daily': return { data: data.daily.map((d) => ({ x: d.d, count: d.count })), unit: '일', empty: data.daily.length === 0 };
      case 'type': return { data: data.byType.filter((b) => b.count > 0).map((b) => ({ x: EVENT_TYPE[b.type].label, count: b.count, color: `var(--${EVENT_TYPE[b.type].tone})` })), empty: data.byType.length === 0 };
      case 'zone': return { data: data.byZone.map((z) => ({ x: z.zone, count: z.count, color: 'var(--accent)' })), empty: data.byZone.length === 0 };
      case 'shift': return { data: data.byShift.map((s) => ({ x: s.shift, count: s.count, color: 'var(--accent)' })), empty: data.byShift.length === 0 };
    }
  })();

  const total = chart.data.reduce((s, d) => s + d.count, 0);

  return (
    <Modal open onClose={close} widthClass="w-[900px]" title={
      <span className="flex items-center gap-2"><Icon name="activity" size={16} />안전 이벤트 추세<span className="text-[0.8rem] font-normal text-[var(--fg-muted)]">{cfg.label}</span></span>
    }>
      <div className="grid gap-3">
        {/* 차원 선택 */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex flex-wrap rounded-lg bg-[var(--surface-2)] p-0.5">
            {DIMS.map((d) => (
              <button key={d.id} onClick={() => setDim(d.id)} className={cn('rounded-md px-3 py-1 text-[0.78rem] font-medium', dim === d.id ? 'bg-[var(--surface)] text-[var(--fg)] shadow-[var(--shadow-sm)]' : 'text-[var(--fg-muted)]')}>
                {d.label}
              </button>
            ))}
          </div>
          <span className="tnum text-[0.76rem] text-[var(--fg-muted)]">{dim === 'daily' ? '최근 7일' : '오늘'} 합계 {total}건</span>
        </div>

        {/* 선택 차원 그래프 */}
        <div className="h-[340px]">
          {chart.empty || chart.data.length === 0 ? (
            <div className="grid h-full place-items-center text-[0.86rem] text-[var(--fg-muted)]">표시할 데이터가 없습니다.</div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              {cfg.kind === 'area' ? (
                <AreaChart data={chart.data} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="strend" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.24} />
                      <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="x" tick={axis} axisLine={false} tickLine={false} />
                  <YAxis tick={axis} axisLine={false} tickLine={false} width={36} allowDecimals={false} />
                  <Tooltip contentStyle={tip} labelStyle={{ color: 'var(--fg-muted)' }} formatter={(v: number) => [`${v}건`, '발생']} />
                  <Area type="monotone" dataKey="count" name="발생 건수" stroke="var(--accent)" strokeWidth={2} fill="url(#strend)" dot={{ r: 2, fill: 'var(--accent)' }} />
                </AreaChart>
              ) : (
                <BarChart data={chart.data} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="x" tick={{ ...axis, fontSize: 10 }} axisLine={false} tickLine={false} interval={0} />
                  <YAxis tick={axis} axisLine={false} tickLine={false} width={36} allowDecimals={false} />
                  <Tooltip contentStyle={tip} labelStyle={{ color: 'var(--fg-muted)' }} cursor={{ fill: 'var(--surface-2)' }} formatter={(v: number) => [`${v}건`, '발생']} />
                  <Bar dataKey="count" name="발생 건수" radius={[4, 4, 0, 0]} maxBarSize={64}>
                    {chart.data.map((d, i) => <Cell key={i} fill={(d as { color?: string }).color ?? 'var(--accent)'} />)}
                  </Bar>
                </BarChart>
              )}
            </ResponsiveContainer>
          )}
        </div>
        <div className="text-[0.72rem] text-[var(--fg-subtle)]">차원을 선택하면 시계열은 영역 그래프, 범주형은 막대 그래프로 표현됩니다.</div>
      </div>
    </Modal>
  );
}

/** 반복 위험 구역 (구역×유형 반복 발생 순위) */
export function RepeatRisks() {
  const risks = useSafetyStore((s) => s.data.repeatRisks);
  const zones = useSafetyStore((s) => s.data.zones);
  const openZone = useSafetyStore((s) => s.openZone);
  const max = Math.max(1, ...risks.map((r) => r.count));

  const openByName = (name: string) => {
    const z = zones.find((x) => x.name === name);
    if (z) openZone(z.id);
  };

  return (
    <Card className="flex h-full flex-col">
      <CardHeader title="반복 위험 구역" actions={<span className="text-[0.74rem] text-[var(--fg-subtle)]">최근 7일</span>} />
      <CardBody className="grid flex-1 content-start gap-1.5">
        {risks.length === 0 ? (
          <div className="grid flex-1 place-items-center text-[0.86rem] text-[var(--fg-muted)]">반복 위험 구역이 없습니다.</div>
        ) : (
          risks.map((r, i) => (
            <button key={`${r.zone}-${r.type}`} onClick={() => openByName(r.zone)} className="w-full rounded-lg px-2 py-1 text-left transition-colors hover:bg-[var(--surface-2)]">
              <div className="flex items-center justify-between text-[0.82rem]">
                <span className="flex items-center gap-1.5 font-medium">
                  <span className="tnum text-[var(--fg-subtle)]">{i + 1}</span>
                  <Icon name={EVENT_TYPE[r.type].icon} size={13} style={{ color: `var(--${EVENT_TYPE[r.type].tone})` }} />
                  {r.zone} · {EVENT_TYPE[r.type].label}
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="tnum font-semibold">{r.count}건</span>
                  <span className="tnum text-[0.72rem] font-medium" style={{ color: r.delta > 0 ? 'var(--red)' : r.delta < 0 ? 'var(--green)' : 'var(--fg-subtle)' }}>
                    {r.delta > 0 ? '▲' : r.delta < 0 ? '▼' : ''}{r.delta !== 0 ? Math.abs(r.delta) : ''}
                  </span>
                </span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[var(--surface-2)]">
                <div className="h-full rounded-full" style={{ width: `${(r.count / max) * 100}%`, background: `var(--${EVENT_TYPE[r.type].tone})` }} />
              </div>
              <div className="mt-0.5 flex justify-between text-[0.68rem] text-[var(--fg-subtle)]">
                <span>미처리 {r.open}건</span>
                <span className="tnum">최근 {r.lastTime}</span>
              </div>
            </button>
          ))
        )}
        {risks.length > 0 ? (
          <div className="mt-auto pt-1 text-[0.7rem] text-[var(--fg-subtle)]">구역을 선택하면 카메라·이벤트·연락처를 확인할 수 있습니다. · ▲▼는 전주 대비 증감</div>
        ) : null}
      </CardBody>
    </Card>
  );
}
