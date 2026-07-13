/**
 * ============================================================================
 * 파일: src/modules/ai-models/assistant/components/UsageDashboard.tsx
 * 목적: AI 비서 사용량·비용 대시보드 카드
 * 설명: 오늘 요청 수·토큰·비용·평균 응답 시간과 예산 사용률, 시간대별 요청 추세,
 *       역할별·도구별 사용량, 응답 시간 분포를 보여준다. 집계는 요청 이력(requests)에서
 *       파생하므로 시나리오가 바뀌면 값이 자동 반영된다. (실제 연결 시 사용량·과금 API로 대체)
 * 주요 export: UsageDashboard
 * ============================================================================
 */
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { Icon } from '@/shared/ui/Icon';
import { useAssistantStore } from '../store';
import { HeadTitle, SubHead } from './bits';

const tip = { background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, fontSize: 12, color: 'var(--fg)', boxShadow: 'var(--shadow-md)' };

function Metric({ label, value, unit, tone }: { label: string; value: string; unit?: string; tone?: string }) {
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-center">
      <div className="text-[0.72rem] text-[var(--fg-subtle)] break-keep">{label}</div>
      <div className="mt-1 flex items-baseline justify-center gap-1">
        <span className="tnum text-[1.3rem] font-bold leading-none" style={tone ? { color: `var(--${tone})` } : undefined}>{value}</span>
        {unit ? <span className="text-[0.72rem] font-medium text-[var(--fg-muted)]">{unit}</span> : null}
      </div>
    </div>
  );
}

/** 소형 랭킹 바 */
function MiniBars({ rows, tone }: { rows: { label: string; count: number }[]; tone: string }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  if (rows.length === 0) return <div className="py-3 text-center text-[0.74rem] text-[var(--fg-muted)]">데이터 없음</div>;
  return (
    <div className="grid gap-1">
      {rows.map((r) => (
        <div key={r.label} className="relative flex items-center gap-2 overflow-hidden rounded-md px-2 py-1 text-[0.76rem]">
          <span className="absolute inset-y-[3px] left-0 rounded" style={{ width: `${(r.count / max) * 100}%`, background: `var(--${tone}-soft)` }} />
          <span className="relative z-10 min-w-0 flex-1 truncate text-[var(--fg-muted)]" title={r.label}>{r.label}</span>
          <span className="tnum relative z-10 shrink-0 font-semibold" style={{ color: `var(--${tone})` }}>{r.count}</span>
        </div>
      ))}
    </div>
  );
}

export function UsageDashboard() {
  const usage = useAssistantStore((s) => s.data.usage);
  const security = useAssistantStore((s) => s.data.security);

  const overBudget = usage.budgetUsedPct >= 90;
  const budgetTone = usage.budgetUsedPct >= 90 ? 'red' : usage.budgetUsedPct >= 70 ? 'amber' : 'green';

  return (
    <Card className="flex flex-col">
      <CardHeader title={<HeadTitle icon="bar-chart-3">사용량·비용</HeadTitle>} actions={<span className="tnum text-[0.72rem] text-[var(--fg-subtle)]">오늘 기준</span>} />
      <CardBody className="grid gap-4">
        {/* 핵심 지표 */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Metric label="오늘 요청 수" value={`${usage.todayRequests}`} unit="건" />
          <Metric label="토큰 사용" value={`${usage.todayTokens.toLocaleString('en-US')}`} unit="K" />
          <Metric label="비용" value={`${usage.todayCost.toLocaleString('en-US')}`} unit="원" />
          <Metric label="평균 응답" value={`${(usage.avgResponseMs / 1000).toFixed(1)}`} unit="초" />
        </div>

        {/* 예산 사용률 */}
        <div>
          <div className="mb-1 flex items-center justify-between text-[0.76rem]">
            <span className="font-medium text-[var(--fg-muted)]">일 토큰 예산 사용률</span>
            <span className="tnum font-semibold" style={{ color: `var(--${budgetTone})` }}>{usage.budgetUsedPct}% <span className="font-normal text-[var(--fg-subtle)]">/ {security.dailyTokenBudget.toLocaleString('en-US')}K</span></span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-2)]"><div className="h-full rounded-full" style={{ width: `${Math.min(100, usage.budgetUsedPct)}%`, background: `var(--${budgetTone})` }} /></div>
          {overBudget ? <p className="mt-1 flex items-center gap-1 text-[0.7rem] text-[var(--red)]"><Icon name="alert-triangle" size={11} />예산 임계 도달 — 초과 시 요청이 제한될 수 있습니다.</p> : null}
        </div>

        {/* 시간대별 요청 추세 */}
        <div>
          <SubHead icon="activity">시간대별 요청 추세</SubHead>
          <div className="h-[150px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={usage.trend} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="usageReq" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.24} />
                    <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="t" tick={{ fontSize: 11, fill: 'var(--fg-subtle)' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--fg-subtle)' }} axisLine={false} tickLine={false} width={32} allowDecimals={false} />
                <Tooltip contentStyle={tip} labelStyle={{ color: 'var(--fg-muted)' }} formatter={(v: number, n) => [n === 'requests' ? `${v}건` : `${v}K`, n === 'requests' ? '요청' : '토큰']} />
                <Area type="monotone" dataKey="requests" name="requests" stroke="var(--accent)" strokeWidth={2} fill="url(#usageReq)" dot={{ r: 2, fill: 'var(--accent)' }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 역할별 · 도구별 · 응답 분포 */}
        <div className="grid gap-3 sm:grid-cols-3">
          <div><SubHead icon="users">역할별 사용량</SubHead><MiniBars rows={usage.byRole.map((r) => ({ label: r.role, count: r.count }))} tone="blue" /></div>
          <div><SubHead icon="settings">도구별 호출</SubHead><MiniBars rows={usage.byTool.map((r) => ({ label: r.tool, count: r.count }))} tone="violet" /></div>
          <div><SubHead icon="clock">응답 시간 분포</SubHead><MiniBars rows={usage.respBuckets} tone="green" /></div>
        </div>
      </CardBody>
    </Card>
  );
}
