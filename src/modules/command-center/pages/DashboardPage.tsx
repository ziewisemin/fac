/**
 * ============================================================================
 * 파일: src/modules/command-center/pages/DashboardPage.tsx
 * 목적: 통합 대시보드 (Premium · 종합 현황판)
 * 설명: KPI 타일 + 시간대별 추세 차트 + 도메인 상태 요약 + 실시간 카메라
 *       미리보기 + 이벤트 큐 + 설비 위험/작업지시 요약을 한 화면에 구성한다.
 *       요약 위젯의 항목을 누르면 해당 모듈로 이동한다.
 * 주요 export: DashboardPage (default)
 * ============================================================================
 */
import { useTranslation } from 'react-i18next';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { SegmentBar } from '@/shared/ui/SegmentBar';
import { StatusPill } from '@/shared/ui/StatusPill';
import { Icon } from '@/shared/ui/Icon';
import { useNavStore } from '@/core/router/navStore';
import { CameraTile } from '../components/CameraTile';
import { useEvents, useKpi, useTrend, type FactoryEvent, type Metric } from '../api';

type Tone = 'red' | 'amber' | 'green' | 'violet';

const RISK_TONE: Record<FactoryEvent['risk'], Tone> = { high: 'red', medium: 'amber', low: 'green' };
const RISK_LABEL: Record<FactoryEvent['risk'], string> = { high: 'High', medium: 'Medium', low: 'Low' };

/* ── KPI 타일 ────────────────────────────────────────────────────────────── */
function StatTile({
  label,
  caption,
  icon,
  chipText,
  tone,
  metric,
  deltaGoodWhenUp,
}: {
  label: string;
  caption: string;
  icon: string;
  chipText?: string;
  tone: Tone;
  metric?: Metric;
  deltaGoodWhenUp: boolean;
}) {
  const { t, i18n } = useTranslation();
  const delta = metric?.delta ?? 0;
  const up = delta >= 0;
  const good = deltaGoodWhenUp ? up : !up;
  const deltaColor = delta === 0 ? 'var(--fg-subtle)' : good ? 'var(--green)' : 'var(--red)';
  const deltaBg = delta === 0 ? 'var(--surface-2)' : good ? 'var(--green-soft)' : 'var(--red-soft)';
  const unit = metric && (metric.unit === '%' || i18n.language === 'ko') ? metric.unit : '';

  return (
    <Card className="flex flex-col p-5">
      <div className="flex items-center gap-2.5">
        <span
          className="grid h-9 w-9 shrink-0 place-items-center rounded-xl"
          style={{ background: `var(--${tone}-soft)`, color: `var(--${tone})` }}
        >
          {chipText ? (
            <span className="text-[0.72rem] font-extrabold tracking-tight">{chipText}</span>
          ) : (
            <Icon name={icon} size={18} strokeWidth={2} />
          )}
        </span>
        <span className="flex-1 truncate text-[0.85rem] font-medium text-[var(--fg)]">{label}</span>
        <span className="flex flex-col items-end gap-0.5">
          <span
            className="tnum inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[0.72rem] font-semibold"
            style={{ color: deltaColor, background: deltaBg }}
          >
            {up ? '▲' : '▼'} {Math.abs(delta)}
          </span>
          <span className="text-[0.62rem] text-[var(--fg-subtle)]">{t('dashboard.vsYesterday')}</span>
        </span>
      </div>
      <div className="mt-4 flex items-baseline gap-1">
        <span className="tnum text-[2.1rem] font-semibold leading-none tracking-tight">
          {metric?.value ?? '—'}
        </span>
        <span className="text-[0.95rem] font-medium text-[var(--fg-muted)]">{unit}</span>
      </div>
      <div className="mt-1.5 text-[0.76rem] text-[var(--fg-muted)]">{caption}</div>
      {metric ? (
        <div className="mt-4">
          <SegmentBar segments={metric.breakdown} />
        </div>
      ) : null}
    </Card>
  );
}

/* ── 추세 차트 ────────────────────────────────────────────────────────────── */
function TrendChart() {
  const { data: trend } = useTrend();
  return (
    <Card>
      <CardHeader title="시간대별 감지량 추세" />
      <CardBody>
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={trend ?? []} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
            <defs>
              <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.32} />
                <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
            <XAxis
              dataKey="hour"
              tick={{ fontSize: 11, fill: 'var(--fg-subtle)' }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fontSize: 11, fill: 'var(--fg-subtle)' }}
              axisLine={false}
              tickLine={false}
              width={36}
            />
            <Tooltip
              cursor={{ stroke: 'var(--border)' }}
              contentStyle={{
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                borderRadius: 10,
                fontSize: 12,
                color: 'var(--fg)',
                boxShadow: 'var(--shadow-md)',
              }}
              labelStyle={{ color: 'var(--fg-muted)' }}
            />
            <Area
              type="monotone"
              dataKey="detect"
              name="감지량"
              stroke="var(--accent)"
              strokeWidth={2}
              fill="url(#trendFill)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </CardBody>
    </Card>
  );
}

/* ── 도메인 상태 요약 ─────────────────────────────────────────────────────── */
const DOMAINS: { id: string; icon: string; name: string; metric: string; tone: Tone }[] = [
  { id: 'quality', icon: 'scan-search', name: '품질검사', metric: '양품률 98.9%', tone: 'green' },
  { id: 'maintenance', icon: 'activity', name: '예지보전', metric: '주의 17대', tone: 'amber' },
  { id: 'safety', icon: 'shield-alert', name: '안전 관리', metric: '무사고 187일', tone: 'green' },
  { id: 'environment', icon: 'leaf', name: '환경 관리', metric: 'SOx 42ppm', tone: 'amber' },
  { id: 'resource', icon: 'recycle', name: '자원순환', metric: '전환율 82.4%', tone: 'green' },
];
function DomainStatus() {
  const { t } = useTranslation();
  const navigate = useNavStore((s) => s.navigate);
  return (
    <Card>
      <CardHeader title="도메인 상태" />
      <CardBody className="p-2">
        <ul className="flex flex-col">
          {DOMAINS.map((d) => (
            <li key={d.id}>
              <button
                type="button"
                onClick={() => navigate(d.id)}
                className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2.5 text-left transition-colors hover:bg-[var(--surface-2)]"
              >
                <span
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-lg"
                  style={{ background: `var(--${d.tone}-soft)`, color: `var(--${d.tone})` }}
                >
                  <Icon name={d.icon} size={16} strokeWidth={1.75} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-[0.85rem] font-medium">{t(`${d.id}.title`, d.name)}</div>
                  <div className="text-[0.74rem] text-[var(--fg-muted)]">{d.metric}</div>
                </div>
                <span className="h-2 w-2 rounded-full" style={{ background: `var(--${d.tone})` }} />
                <Icon name="chevron-down" size={14} className="-rotate-90 text-[var(--fg-subtle)]" />
              </button>
            </li>
          ))}
        </ul>
      </CardBody>
    </Card>
  );
}

/* ── 설비 위험 Top ────────────────────────────────────────────────────────── */
// RUL 임박 순(오름차순) 정렬. 상위 2건은 KPI 'RUL 우선 관리 설비'의
// 7일 이내(d7=2) 세그먼트와 일치한다. V-217(28일)은 30일 이내(d30) 밴드.
const RISKS: { name: string; rul: string; tone: Tone }[] = [
  { name: 'ID Fan #2 Bearing', rul: 'RUL 5일', tone: 'red' },
  { name: 'Slurry Pump P-3', rul: 'RUL 7일', tone: 'red' },
  { name: 'V-217 HCl Valve', rul: 'RUL 28일', tone: 'amber' },
  { name: 'RHK-2 Kiln Drive', rul: 'RUL 43일', tone: 'amber' },
  { name: 'Dust Collector A', rul: 'RUL 66일', tone: 'amber' },
];
function RiskTop() {
  const navigate = useNavStore((s) => s.navigate);
  return (
    <Card>
      <CardHeader
        title="설비 위험 (RUL)"
        actions={
          <button
            onClick={() => navigate('maintenance')}
            className="rounded-md px-2 py-1 text-[0.78rem] font-medium text-[var(--accent)] hover:bg-[var(--accent-soft)]"
          >
            예지보전
          </button>
        }
      />
      <CardBody className="p-2">
        <ul className="flex flex-col">
          {RISKS.map((r) => (
            <li
              key={r.name}
              className="flex items-center justify-between gap-3 rounded-lg px-2 py-2.5 hover:bg-[var(--surface-2)]"
            >
              <span className="truncate text-[0.85rem] font-medium">{r.name}</span>
              <StatusPill tone={r.tone}>{r.rul}</StatusPill>
            </li>
          ))}
        </ul>
      </CardBody>
    </Card>
  );
}

/* ── 작업지시 요약 ────────────────────────────────────────────────────────── */
const WORKS: { title: string; team: string; status: string; tone: 'blue' | 'amber' | 'green' }[] = [
  { title: 'V-217 밸브 계획 정비', team: '보전팀', status: '진행중', tone: 'blue' },
  { title: '집진기 A 필터 교체', team: '보전팀', status: '대기', tone: 'amber' },
  { title: '위험구역 방책 보수', team: '안전관리', status: '진행중', tone: 'blue' },
];
function WorkSummary() {
  const navigate = useNavStore((s) => s.navigate);
  return (
    <Card>
      <CardHeader
        title="작업지시"
        actions={
          <button
            onClick={() => navigate('work-orders')}
            className="rounded-md px-2 py-1 text-[0.78rem] font-medium text-[var(--accent)] hover:bg-[var(--accent-soft)]"
          >
            전체 보기
          </button>
        }
      />
      <CardBody className="p-2">
        <ul className="flex flex-col">
          {WORKS.map((w) => (
            <li
              key={w.title}
              className="flex items-center justify-between gap-3 rounded-lg px-2 py-2.5 hover:bg-[var(--surface-2)]"
            >
              <div className="min-w-0">
                <div className="truncate text-[0.85rem] font-medium">{w.title}</div>
                <div className="text-[0.74rem] text-[var(--fg-muted)]">{w.team}</div>
              </div>
              <StatusPill tone={w.tone}>{w.status}</StatusPill>
            </li>
          ))}
        </ul>
      </CardBody>
    </Card>
  );
}

/* ── 이벤트 큐 ────────────────────────────────────────────────────────────── */
function EventQueue() {
  const { t } = useTranslation();
  const { data: events } = useEvents();
  return (
    <Card>
      <CardHeader
        title={t('dashboard.eventQueue')}
        actions={
          <span className="rounded-md px-2 py-1 text-[0.78rem] font-medium text-[var(--accent)]">
            {t('dashboard.viewAll')}
          </span>
        }
      />
      <CardBody className="p-2">
        <ul className="flex flex-col">
          {(events ?? []).map((ev) => {
            const tone = RISK_TONE[ev.risk];
            return (
              <li
                key={ev.id}
                className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-[var(--surface-2)]"
              >
                <span
                  className="grid h-6 w-6 shrink-0 place-items-center rounded-full"
                  style={{ background: `var(--${tone}-soft)` }}
                >
                  <span className="h-2 w-2 rounded-full" style={{ background: `var(--${tone})` }} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[0.88rem] font-medium">{ev.title}</div>
                  <div className="truncate text-[0.78rem] text-[var(--fg-muted)]">
                    {ev.zone} · {ev.signal}
                  </div>
                </div>
                <span
                  className="hidden rounded-md px-2 py-0.5 text-[0.72rem] font-semibold sm:inline-block"
                  style={{ background: `var(--${tone}-soft)`, color: `var(--${tone})` }}
                >
                  {RISK_LABEL[ev.risk]}
                </span>
                <time className="tnum w-11 shrink-0 text-right text-[0.78rem] text-[var(--fg-subtle)]">
                  {ev.time}
                </time>
              </li>
            );
          })}
        </ul>
      </CardBody>
    </Card>
  );
}

/* ── 실시간 카메라 미리보기 ───────────────────────────────────────────────── */
function CameraPreview() {
  const navigate = useNavStore((s) => s.navigate);
  const { data: events } = useEvents();
  return (
    <Card>
      <CardHeader
        title="실시간 영상"
        actions={
          <button
            onClick={() => navigate('live-wall')}
            className="rounded-md px-2 py-1 text-[0.78rem] font-medium text-[var(--accent)] hover:bg-[var(--accent-soft)]"
          >
            관제 화면
          </button>
        }
      />
      <CardBody>
        <div className="grid grid-cols-2 gap-3">
          {(events ?? []).slice(0, 4).map((ev) => (
            <CameraTile key={ev.id} ev={ev} compact />
          ))}
        </div>
      </CardBody>
    </Card>
  );
}

/* ── 대시보드 ─────────────────────────────────────────────────────────────── */
export default function DashboardPage() {
  const { t } = useTranslation();
  const { data: kpi } = useKpi();

  return (
    <div className="grid gap-5">
      {/* KPI 4종 */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label={t('dashboard.kpiHighRisk')} caption={t('dashboard.capHighRisk')} icon="alert-triangle" tone="red" metric={kpi?.highRisk} deltaGoodWhenUp={false} />
        <StatTile label={t('dashboard.kpiRul')} caption={t('dashboard.capRul')} icon="gauge" tone="amber" metric={kpi?.rulWarning} deltaGoodWhenUp={false} />
        <StatTile label={t('dashboard.kpiCompletion')} caption={t('dashboard.capCompletion')} icon="check-circle" tone="green" metric={kpi?.completionRate} deltaGoodWhenUp />
        <StatTile label={t('dashboard.kpiAssistant')} caption={t('dashboard.capAssistant')} icon="sparkles" chipText="AI" tone="violet" metric={kpi?.assistantHandled} deltaGoodWhenUp />
      </div>

      {/* 추세 차트 + 도메인 상태 */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <TrendChart />
        </div>
        <DomainStatus />
      </div>

      {/* 카메라 미리보기 + 이벤트 큐 */}
      <div className="grid gap-4 xl:grid-cols-2">
        <CameraPreview />
        <EventQueue />
      </div>

      {/* 설비 위험 + 작업지시 */}
      <div className="grid gap-4 md:grid-cols-2">
        <RiskTop />
        <WorkSummary />
      </div>
    </div>
  );
}
