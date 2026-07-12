/**
 * ============================================================================
 * 파일: src/modules/maintenance/components/AssetTrend.tsx
 * 목적: 설비 상태 추세 모달 (Health / 이상 점수 / RUL / 주요 센서 탭)
 * 설명: Health(낮을수록 위험)와 이상 점수(높을수록 위험)는 방향이 반대인 별도
 *       지표이므로 탭으로 분리한다. 이상 점수 탭에는 WATCH/CRITICAL 임계선을,
 *       Health 탭에는 관찰/주의 기준선을 표시한다.
 * 주요 export: AssetTrendModal
 * ============================================================================
 */
import { AreaChart, Area, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, ReferenceLine } from 'recharts';
import { Modal } from '@/shared/ui/Modal';
import { cn } from '@/shared/utils/cn';
import { useMaintStore, type TrendTab } from '../store';

const TABS: { id: TrendTab; label: string }[] = [
  { id: 'health', label: 'Health' },
  { id: 'anomaly', label: '이상 점수' },
  { id: 'rul', label: 'RUL' },
  { id: 'sensor', label: '주요 센서' },
];
const RANGES = ['최근 1시간', '최근 24시간', '최근 72시간', '최근 7일', '최근 30일'];
const tip = { background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, fontSize: 12, color: 'var(--fg)', boxShadow: 'var(--shadow-md)' };
const axis = { fontSize: 11, fill: 'var(--fg-subtle)' };
const refLabel = (v: string, color: string) => ({ value: v, position: 'insideTopRight' as const, fontSize: 10, fill: color });

export function AssetTrendModal() {
  const open = useMaintStore((s) => s.trendModalOpen);
  const close = useMaintStore((s) => s.closeTrendModal);
  const trend = useMaintStore((s) => s.data.sensorTrend);
  const assets = useMaintStore((s) => s.data.assets);
  const assetId = useMaintStore((s) => s.trendAssetId);
  const setAsset = useMaintStore((s) => s.setTrendAsset);
  const tab = useMaintStore((s) => s.trendTab);
  const setTab = useMaintStore((s) => s.setTrendTab);
  const range = useMaintStore((s) => s.trendRange);
  const setRange = useMaintStore((s) => s.setTrendRange);

  if (!open) return null;
  const asset = assets.find((a) => a.id === assetId) ?? assets[0];

  const areaKey = tab === 'health' ? 'health' : tab === 'anomaly' ? 'anomaly' : 'rul';
  const areaName = tab === 'health' ? 'Health' : tab === 'anomaly' ? '이상 점수' : 'RUL(일)';

  return (
    <Modal open onClose={close} widthClass="w-[860px]" title={<span className="flex items-center gap-2">설비 상태 추세{asset ? <span className="text-[0.82rem] font-medium text-[var(--fg-muted)]">· {asset.name}</span> : null}</span>}>
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <select value={asset?.id ?? ''} onChange={(e) => setAsset(e.target.value)} className="h-8 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 text-[0.8rem] font-medium focus:outline-none">
              {assets.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
            <select value={range} onChange={(e) => setRange(e.target.value)} className="h-8 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 text-[0.76rem] font-medium focus:outline-none">
              {RANGES.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <div className="inline-flex rounded-lg bg-[var(--surface-2)] p-0.5">
            {TABS.map((t) => (
              <button key={t.id} onClick={() => setTab(t.id)} className={cn('rounded-md px-2.5 py-1 text-[0.76rem] font-medium', tab === t.id ? 'bg-[var(--surface)] text-[var(--fg)] shadow-[var(--shadow-sm)]' : 'text-[var(--fg-muted)]')}>
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="h-[360px]">
          {trend.length === 0 ? (
            <div className="grid h-full place-items-center text-[0.86rem] text-[var(--fg-muted)]">표시할 데이터가 없습니다.</div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              {tab === 'sensor' ? (
                <LineChart data={trend} margin={{ top: 6, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="t" tick={axis} axisLine={false} tickLine={false} />
                  <YAxis tick={axis} axisLine={false} tickLine={false} width={36} />
                  <Tooltip contentStyle={tip} labelStyle={{ color: 'var(--fg-muted)' }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Line type="monotone" dataKey="vibration" name="진동(mm/s)" stroke="var(--accent)" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="temp" name="온도(℃)" stroke="var(--amber)" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="pressure" name="압력(bar)" stroke="var(--blue)" strokeWidth={2} dot={false} />
                </LineChart>
              ) : (
                <AreaChart data={trend} margin={{ top: 6, right: 8, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="mtrend" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.22} />
                      <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="t" tick={axis} axisLine={false} tickLine={false} />
                  <YAxis tick={axis} axisLine={false} tickLine={false} width={36} domain={tab === 'rul' ? undefined : [0, 100]} />
                  <Tooltip contentStyle={tip} labelStyle={{ color: 'var(--fg-muted)' }} />
                  {/* 임계선: 이상 점수는 높을수록, Health는 낮을수록 위험 */}
                  {tab === 'anomaly' ? (
                    <>
                      <ReferenceLine y={50} stroke="var(--amber)" strokeDasharray="4 4" label={refLabel('WATCH 50', 'var(--amber)')} />
                      <ReferenceLine y={75} stroke="var(--red)" strokeDasharray="4 4" label={refLabel('CRITICAL 75', 'var(--red)')} />
                    </>
                  ) : null}
                  {tab === 'health' ? (
                    <>
                      <ReferenceLine y={60} stroke="var(--amber)" strokeDasharray="4 4" label={refLabel('주의 60', 'var(--amber)')} />
                      <ReferenceLine y={40} stroke="var(--red)" strokeDasharray="4 4" label={refLabel('위험 40', 'var(--red)')} />
                    </>
                  ) : null}
                  <Area type="monotone" dataKey={areaKey} name={areaName} stroke="var(--accent)" strokeWidth={2} fill="url(#mtrend)" dot={{ r: 2, fill: 'var(--accent)' }} />
                </AreaChart>
              )}
            </ResponsiveContainer>
          )}
        </div>
        <div className="text-[0.72rem] text-[var(--fg-subtle)]">
          {asset ? `${asset.name} · ${range}` : ''} · Health(낮을수록 위험)와 이상 점수(높을수록 위험)는 방향이 반대인 별도 지표입니다.
        </div>
      </div>
    </Modal>
  );
}
