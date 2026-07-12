/**
 * ============================================================================
 * 파일: src/modules/environment/components/TrendSection.tsx
 * 목적: 배출 추세 차트(카드 + 모달) + 반복 주의 배출구 + 주요 이상 원인
 * 설명:
 *   - 배출 추세: 항목 탭(분진/SOx/NOx/HCl/VOC/집진 차압)별 시계열을 영역 그래프로
 *     그리고, 법적기준선·사내관리기준선·경고선을 ReferenceLine으로 표시한다.
 *     기준 초과 시점(사내 기준 이상)은 강조 점으로 나타낸다. 카드와 모달이 동일한
 *     차트를 공유하며, KPI ③분진/④SOx 카드는 이 모달을 해당 항목으로 연다.
 *   - 반복 주의 배출구: 배출구×항목 반복 발생 순위(최근 30일). 클릭 시 이벤트 필터.
 *   - 주요 이상 원인: 미처리 이벤트의 1순위 원인 빈도 순위. 클릭 시 이벤트 필터.
 * 주요 export: TrendCard, TrendModal, RepeatPoints, CauseRanks
 * ============================================================================
 */
import { useEffect, useState } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { Modal } from '@/shared/ui/Modal';
import { DataTable } from '@/shared/ui/DataTable';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { useEnvStore } from '../store';
import { METRIC, type MetricTrend, type MetricKey } from '../mock';
import { MetricBadge } from './bits';
import { eventColumns } from './EnvEvents';

const tip = { background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, fontSize: 12, color: 'var(--fg)', boxShadow: 'var(--shadow-md)' };
const axis = { fontSize: 11, fill: 'var(--fg-subtle)' };

const TAB_ORDER: MetricKey[] = ['dust', 'sox', 'nox', 'hcl', 'voc', 'dp'];

/** 배출 추세 차트 (기준선 3종 + 초과 시점 강조) — 카드/모달 공유 */
function TrendChart({ trend, height }: { trend: MetricTrend; height: number }) {
  const met = METRIC[trend.item];
  // 초과 시점(사내 기준 이상)을 강조하기 위한 파생 시리즈
  const data = trend.series.map((p) => ({ ...p, over: p.value >= trend.inhouse ? p.value : null }));
  const maxV = Math.max(trend.legal, ...trend.series.map((p) => p.value)) * 1.12;

  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 48, left: -12, bottom: 0 }}>
          <defs>
            <linearGradient id={`etrend-${trend.item}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.24} />
              <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
          <XAxis dataKey="t" tick={axis} axisLine={false} tickLine={false} />
          <YAxis tick={axis} axisLine={false} tickLine={false} width={40} domain={[0, Math.ceil(maxV)]} allowDecimals={false} />
          <Tooltip contentStyle={tip} labelStyle={{ color: 'var(--fg-muted)' }} formatter={(v: number) => [`${v} ${met.unit}`, met.short]} />
          {/* 기준선: 법적 / 사내 / 경고 */}
          <ReferenceLine y={trend.legal} stroke="var(--red)" strokeDasharray="5 4" label={{ value: `법적 ${trend.legal}`, position: 'right', fill: 'var(--red)', fontSize: 10 }} />
          <ReferenceLine y={trend.inhouse} stroke="var(--amber)" strokeDasharray="5 4" label={{ value: `사내 ${trend.inhouse}`, position: 'right', fill: 'var(--amber)', fontSize: 10 }} />
          <ReferenceLine y={trend.warn} stroke="var(--fg-subtle)" strokeDasharray="2 4" label={{ value: `경고 ${trend.warn}`, position: 'right', fill: 'var(--fg-subtle)', fontSize: 10 }} />
          <Area type="monotone" dataKey="value" name={met.short} stroke="var(--accent)" strokeWidth={2} fill={`url(#etrend-${trend.item})`} dot={{ r: 2, fill: 'var(--accent)' }} />
          {/* 초과 시점 강조 점 */}
          <Area type="monotone" dataKey="over" stroke="none" fill="none" dot={{ r: 4, fill: 'var(--red)', stroke: 'var(--bg)', strokeWidth: 1 }} isAnimationActive={false} legendType="none" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/** 항목 탭 */
function Tabs({ trends, item, onPick }: { trends: MetricTrend[]; item: MetricKey; onPick: (i: MetricKey) => void }) {
  const avail = TAB_ORDER.filter((k) => trends.some((t) => t.item === k));
  return (
    <div className="inline-flex flex-wrap rounded-lg bg-[var(--surface-2)] p-0.5">
      {avail.map((k) => (
        <button key={k} onClick={() => onPick(k)} className={cn('rounded-md px-3 py-1 text-[0.78rem] font-medium', item === k ? 'bg-[var(--surface)] text-[var(--fg)] shadow-[var(--shadow-sm)]' : 'text-[var(--fg-muted)]')}>
          {METRIC[k].short}
        </button>
      ))}
    </div>
  );
}

/** 배출 추세 모달 (KPI 분진/SOx 카드·배출 현황 행에서 해당 항목으로 열림) */
export function TrendModal() {
  const trend = useEnvStore((s) => s.trend);
  const close = useEnvStore((s) => s.closeTrend);
  const trends = useEnvStore((s) => s.data.trends);
  const [item, setItem] = useState<MetricKey>('sox');

  // 모달이 열릴 때 store가 지정한 항목으로 초기화
  useEffect(() => {
    if (trend) setItem(trend.item);
  }, [trend]);

  if (!trend) return null;
  const t = trends.find((x) => x.item === item) ?? trends[0];

  return (
    <Modal open onClose={close} widthClass="w-[980px]" title={
      <span className="flex items-center gap-2"><Icon name="activity" size={16} />배출 추세 {t ? <MetricBadge item={t.item} /> : null}</span>
    }>
      <div className="grid gap-3">
        {trends.length === 0 || !t ? (
          <div className="grid h-[360px] place-items-center text-[0.86rem] text-[var(--fg-muted)]">표시할 추세 데이터가 없습니다.</div>
        ) : (
          <>
            <Tabs trends={trends} item={item} onPick={setItem} />
            <TrendChart trend={t} height={360} />
            <p className="text-[0.72rem] text-[var(--fg-subtle)]">
              <span className="text-[var(--red)]">─ 법적 기준</span> · <span className="text-[var(--amber)]">─ 사내 관리 기준</span> · <span className="text-[var(--fg-subtle)]">┈ 경고선</span>. 빨간 점은 사내 기준 초과 시점입니다.
            </p>
          </>
        )}
      </div>
    </Modal>
  );
}

/** 반복 주의 배출구 (배출구×항목 반복 발생 순위) */
export function RepeatPoints() {
  const points = useEnvStore((s) => s.data.repeatPoints);
  const setEventFocus = useEnvStore((s) => s.setEventFocus);
  const max = Math.max(1, ...points.map((p) => p.count30d));

  return (
    <Card className="flex h-full flex-col">
      <CardHeader title="반복 주의 배출구" actions={<span className="text-[0.74rem] text-[var(--fg-subtle)]">최근 30일</span>} />
      <CardBody className="grid flex-1 content-start gap-1.5">
        {points.length === 0 ? (
          <div className="grid flex-1 place-items-center text-[0.86rem] text-[var(--fg-muted)]">반복 주의 배출구가 없습니다.</div>
        ) : (
          points.map((p, i) => (
            <button key={`${p.point}-${p.item}`} onClick={() => setEventFocus({ kind: 'point', value: p.point })} className="w-full rounded-lg px-2 py-1 text-left transition-colors hover:bg-[var(--surface-2)]">
              <div className="flex items-center justify-between text-[0.82rem]">
                <span className="flex items-center gap-1.5 font-medium">
                  <span className="tnum text-[var(--fg-subtle)]">{i + 1}</span>
                  <Icon name={METRIC[p.item].icon} size={13} style={{ color: `var(--${METRIC[p.item].tone})` }} />
                  {p.point} · {METRIC[p.item].short}
                </span>
                <span className="tnum font-semibold">{p.count30d}건</span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[var(--surface-2)]">
                <div className="h-full rounded-full" style={{ width: `${(p.count30d / max) * 100}%`, background: `var(--${METRIC[p.item].tone})` }} />
              </div>
              <div className="mt-0.5 flex justify-between text-[0.68rem] text-[var(--fg-subtle)]">
                <span>최근 최고 {p.maxValue}{METRIC[p.item].unit} · 기준 대비 {p.maxRatio}%</span>
                <span className="tnum">미처리 {p.open} · 최근 {p.lastTime}</span>
              </div>
            </button>
          ))
        )}
        {points.length > 0 ? <div className="mt-auto pt-1 text-[0.7rem] text-[var(--fg-subtle)]">배출구를 선택하면 해당 배출구의 관련 이벤트 목록이 모달로 열립니다.</div> : null}
      </CardBody>
    </Card>
  );
}

/** 주요 이상 원인 (미처리 이벤트 1순위 원인 빈도) */
export function CauseRanks() {
  const causes = useEnvStore((s) => s.data.byCause);
  const setEventFocus = useEnvStore((s) => s.setEventFocus);
  const max = Math.max(1, ...causes.map((c) => c.count));

  return (
    <Card className="flex h-full flex-col">
      <CardHeader title="주요 이상 원인" actions={<span className="text-[0.74rem] text-[var(--fg-subtle)]">미처리 기준</span>} />
      <CardBody className="grid flex-1 content-start gap-1.5">
        {causes.length === 0 ? (
          <div className="grid flex-1 place-items-center text-[0.86rem] text-[var(--fg-muted)]">미처리 이벤트가 없어 원인 집계가 없습니다.</div>
        ) : (
          causes.map((c, i) => (
            <button key={c.label} onClick={() => setEventFocus({ kind: 'cause', value: c.label })} className="w-full rounded-lg px-2 py-1 text-left transition-colors hover:bg-[var(--surface-2)]">
              <div className="flex items-center justify-between text-[0.82rem]">
                <span className="flex items-center gap-1.5 font-medium"><span className="tnum text-[var(--fg-subtle)]">{i + 1}</span>{c.label}</span>
                <span className="tnum font-semibold">{c.count}건</span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[var(--surface-2)]">
                <div className="h-full rounded-full" style={{ width: `${(c.count / max) * 100}%`, background: 'var(--accent)' }} />
              </div>
            </button>
          ))
        )}
        {causes.length > 0 ? <div className="mt-auto pt-1 text-[0.7rem] text-[var(--fg-subtle)]">원인은 AI 추정이며 확정이 아닙니다. 원인을 선택하면 관련 이벤트 목록이 모달로 열립니다.</div> : null}
      </CardBody>
    </Card>
  );
}

/* ── 원인·반복 배출구 드릴다운 모달 ─────────────────────────────────────── */

export function EventFocusModal() {
  const focus = useEnvStore((s) => s.eventFocus);
  const setFocus = useEnvStore((s) => s.setEventFocus);
  const events = useEnvStore((s) => s.data.events);
  const openEvent = useEnvStore((s) => s.openEvent);

  if (!focus) return null;
  const close = () => setFocus(null);
  const rows = focus.kind === 'cause'
    ? events.filter((e) => e.causes[0]?.label === focus.value)
    : events.filter((e) => e.point === focus.value);

  return (
    <Modal open onClose={close} widthClass="w-[1040px]" title={
      <span className="flex items-center gap-2">
        {focus.kind === 'cause' ? '주요 이상 원인' : '반복 주의 배출구'} · {focus.value}
        <span className="tnum rounded-md bg-[var(--surface-2)] px-1.5 py-0.5 text-[0.74rem] font-semibold text-[var(--fg-muted)]">{rows.length}건</span>
      </span>
    }>
      {rows.length === 0 ? (
        <div className="py-10 text-center text-[0.88rem] text-[var(--fg-muted)]">관련 환경 이벤트가 없습니다.</div>
      ) : (
        <div className="-mx-1">
          <DataTable columns={eventColumns} rows={rows} align="center" onRowClick={(r) => { setFocus(null); openEvent(r.id); }} />
        </div>
      )}
    </Modal>
  );
}
