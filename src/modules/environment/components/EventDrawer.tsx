/**
 * ============================================================================
 * 파일: src/modules/environment/components/EventDrawer.tsx
 * 목적: 환경 이벤트 상세 드로어 (탭형)
 * 설명: 종합/배출 추세/방지시설/Vision AI/이벤트 이력/조치 이력/데이터 품질 탭으로
 *       구성한다. 종합 탭에 현재값·적용 기준·기준 대비 %·상태·추세·마지막 수신·
 *       담당자·권장 조치와 원인 후보(순위·관련 센서·정상 대비 편차·Vision 증거,
 *       "확정 원인 아님, 현장 점검 확인" 문구)를 보여준다. 하단 액션은 드로어를
 *       유지한 채 조치 모달을 겹쳐 연다. 일정/날짜 입력은 DateField(달력)를 쓴다.
 * 주요 export: EventDrawer
 * ============================================================================
 */
import { useState } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { Drawer } from '@/shared/ui/Drawer';
import { StatusPill } from '@/shared/ui/StatusPill';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { useEnvStore, type ModalKind } from '../store';
import { SEVERITY, EVENT_STATUS, METRIC, FACILITY_KIND, FACILITY_STATUS, SENSOR_STATUS, type EnvEvent } from '../mock';
import { MetricBadge, RatioBar, TrendArrow } from './bits';
import { FeedTile } from './VisionWall';
import { DataQualityPill } from './EnvEvents';

type Tab = 'summary' | 'trend' | 'facility' | 'vision' | 'history' | 'action' | 'quality';
const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'summary', label: '종합', icon: 'list-checks' },
  { id: 'trend', label: '배출 추세', icon: 'activity' },
  { id: 'facility', label: '방지시설', icon: 'wind' },
  { id: 'vision', label: 'Vision AI', icon: 'video' },
  { id: 'history', label: '이벤트 이력', icon: 'clock' },
  { id: 'action', label: '조치 이력', icon: 'clipboard-list' },
  { id: 'quality', label: '데이터 품질', icon: 'database' },
];

function KV({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="grid gap-0.5">
      <span className="text-[0.72rem] text-[var(--fg-subtle)]">{label}</span>
      <span className="text-[0.84rem] font-medium" style={tone ? { color: `var(--${tone})` } : undefined}>{value}</span>
    </div>
  );
}

function Act({ label, icon, accent, onClick }: { label: string; icon: string; accent?: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      style={accent ? { background: 'var(--accent)', color: 'var(--accent-fg)' } : undefined}
      className={cn('inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-[0.8rem] font-medium', !accent && 'border border-[var(--border)] hover:bg-[var(--surface-2)]')}
    >
      <Icon name={icon} size={14} strokeWidth={2} />{label}
    </button>
  );
}

const tip = { background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, fontSize: 12, color: 'var(--fg)', boxShadow: 'var(--shadow-md)' };

/** 이벤트 추세 미니 차트 (사내 기준선 표시) */
function MiniTrend({ e }: { e: EnvEvent }) {
  const data = e.trend.map((v, i) => ({ t: i, value: v, over: v >= e.inhouseLimit ? v : null }));
  return (
    <div className="h-[200px]">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 44, left: -14, bottom: 0 }}>
          <defs>
            <linearGradient id="edtrend" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.24} />
              <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
          <XAxis dataKey="t" tick={{ fontSize: 10, fill: 'var(--fg-subtle)' }} axisLine={false} tickLine={false} hide />
          <YAxis tick={{ fontSize: 10, fill: 'var(--fg-subtle)' }} axisLine={false} tickLine={false} width={34} allowDecimals={false} />
          <Tooltip contentStyle={tip} formatter={(v: number) => [`${v} ${METRIC[e.item].unit}`, METRIC[e.item].short]} labelFormatter={() => ''} />
          <ReferenceLine y={e.legalLimit} stroke="var(--red)" strokeDasharray="5 4" label={{ value: `법적 ${e.legalLimit}`, position: 'right', fill: 'var(--red)', fontSize: 9 }} />
          <ReferenceLine y={e.inhouseLimit} stroke="var(--amber)" strokeDasharray="5 4" label={{ value: `사내 ${e.inhouseLimit}`, position: 'right', fill: 'var(--amber)', fontSize: 9 }} />
          <Area type="monotone" dataKey="value" stroke="var(--accent)" strokeWidth={2} fill="url(#edtrend)" dot={{ r: 2, fill: 'var(--accent)' }} />
          <Area type="monotone" dataKey="over" stroke="none" fill="none" dot={{ r: 4, fill: 'var(--red)', stroke: 'var(--bg)', strokeWidth: 1 }} isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function EventDrawer() {
  const id = useEnvStore((s) => s.drawerEventId);
  const events = useEnvStore((s) => s.data.events);
  const facilities = useEnvStore((s) => s.data.facilities);
  const sensors = useEnvStore((s) => s.data.sensors);
  const visionFeeds = useEnvStore((s) => s.data.visionFeeds);
  const visionDown = useEnvStore((s) => s.data.visionDown);
  const close = useEnvStore((s) => s.closeEvent);
  const openModal = useEnvStore((s) => s.openModal);
  const openWall = useEnvStore((s) => s.openVisionWall);
  const openFacility = useEnvStore((s) => s.openFacility);
  const updateEvent = useEnvStore((s) => s.updateEvent);
  const appendHistory = useEnvStore((s) => s.appendHistory);
  const notify = useEnvStore((s) => s.notify);
  const [tab, setTab] = useState<Tab>('summary');

  const e = events.find((x) => x.id === id);
  if (!e) return null;
  const met = METRIC[e.item];
  const sev = SEVERITY[e.severity];
  const st = EVENT_STATUS[e.status];
  const facility = e.facilityId ? facilities.find((f) => f.id === e.facilityId) : undefined;
  const sensor = e.sensorId ? sensors.find((s) => s.id === e.sensorId) : undefined;
  // Vision 연결: 명시 링크(visionId)가 없어도 같은 배출구에 카메라가 있으면 실시간
  // 영상을 연결한다(감지 오버레이는 실제 감지 시에만 표시). 카메라 미설치 배출구만
  // "미설치" 안내를 보여준다.
  const feed = (e.visionId ? visionFeeds.find((f) => f.id === e.visionId) : undefined)
    ?? visionFeeds.find((f) => f.place.includes(e.point) || (e.point.length >= 3 && f.place.startsWith(e.point.slice(0, 3))));
  const open = (kind: ModalKind) => openModal(kind, { eventId: e.id });

  const confirm = () => { updateEvent(e.id, { status: 'confirmed' }); appendHistory(e.id, '관제 확인', '환경관제'); notify('확인 처리되었습니다.'); };

  return (
    <Drawer
      open onClose={close} widthClass="w-[520px]"
      title={
        <span className="flex items-center gap-2">
          <Icon name={met.icon} size={17} style={{ color: `var(--${met.tone})` }} />
          {e.point} · {met.short}
          <StatusPill tone={sev.tone as never}>{sev.label}</StatusPill>
          <StatusPill tone={st.tone as never}>{st.label}</StatusPill>
        </span>
      }
      subtitle={`${e.time} 발생 · ${e.process} · 기준 대비 ${e.ratio}%`}
      footer={
        <div className="grid grid-cols-2 gap-2">
          <Act label="확인 처리" icon="check-circle" onClick={confirm} />
          <Act label="담당자 배정" icon="user" onClick={() => open('assign')} />
          <Act label="현장 점검 요청" icon="map-pin" onClick={() => open('fieldCheck')} />
          <Act label="작업 지시 생성" icon="clipboard-list" accent onClick={() => open('workorder')} />
          <Act label="조치 결과 기록" icon="file-text" onClick={() => open('actionResult')} />
          <Act label="메모" icon="paperclip" onClick={() => open('memo')} />
          <Act label="오탐 등록" icon="brain-circuit" onClick={() => open('falsePositive')} />
          <Act label="종료 처리" icon="x" onClick={() => open('close')} />
        </div>
      }
    >
      {/* 탭 */}
      <div className="mb-3 flex flex-wrap gap-1">
        {TABS.map((tb) => (
          <button key={tb.id} onClick={() => setTab(tb.id)} className={cn('inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[0.76rem] font-medium transition-colors', tab === tb.id ? 'bg-[var(--accent-soft)] text-[var(--accent)]' : 'text-[var(--fg-muted)] hover:bg-[var(--surface-2)]')}>
            <Icon name={tb.icon} size={13} />{tb.label}
          </button>
        ))}
      </div>

      {/* 종합 */}
      {tab === 'summary' ? (
        <div className="grid gap-3">
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
            <KV label="현재값" value={`${e.value} ${met.unit}`} tone={e.ratio >= 100 ? 'red' : e.ratio >= 90 ? 'amber' : undefined} />
            <KV label="적용 기준 (사내)" value={`${e.inhouseLimit} ${met.unit}`} />
            <KV label="법적 기준" value={`${e.legalLimit} ${met.unit}`} />
            <KV label="마지막 수신" value={e.lastRecv} />
            <div className="grid gap-0.5"><span className="text-[0.72rem] text-[var(--fg-subtle)]">기준 대비</span><RatioBar ratio={e.ratio} /></div>
            <div className="grid gap-0.5"><span className="text-[0.72rem] text-[var(--fg-subtle)]">추세</span><TrendArrow dir={e.trendDir} /></div>
            <KV label="담당자" value={e.assignee ?? '미지정'} />
            <div className="grid gap-0.5"><span className="text-[0.72rem] text-[var(--fg-subtle)]">데이터 신뢰도</span><DataQualityPill q={e.dataQuality} /></div>
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
            <div className="mb-1 text-[0.82rem] font-semibold">권장 조치</div>
            <p className="text-[0.82rem] text-[var(--fg-muted)]">{e.recommend}</p>
          </div>

          {/* 원인 후보 */}
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
            <div className="mb-2 text-[0.82rem] font-semibold">원인 후보 <span className="font-normal text-[var(--fg-subtle)]">(AI 추정)</span></div>
            <ul className="grid gap-1.5">
              {e.causes.map((c) => (
                <li key={c.rank} className="rounded-lg bg-[var(--surface-2)] px-2.5 py-2 text-[0.8rem]">
                  <div className="flex items-center justify-between">
                    <span className="font-medium"><span className="tnum mr-1.5 text-[var(--fg-subtle)]">{c.rank}순위</span>{c.label}</span>
                    <span className="tnum text-[0.72rem] text-[var(--amber)]">{c.deviation}</span>
                  </div>
                  <div className="mt-0.5 flex flex-wrap gap-x-3 text-[0.72rem] text-[var(--fg-subtle)]">
                    <span>관련 센서: {c.sensor}</span>
                    {c.evidence ? <span>Vision 증거: {c.evidence}</span> : null}
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-2 flex items-center gap-1.5 text-[0.72rem] text-[var(--fg-subtle)]">
              <Icon name="info" size={12} />확정 원인이 아닙니다. 현장 점검으로 실제 원인을 확인하세요.
            </p>
          </div>
        </div>
      ) : null}

      {/* 배출 추세 */}
      {tab === 'trend' ? (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[0.82rem] font-semibold">배출 추세 (최근)</span>
            <MetricBadge item={e.item} size={13} />
          </div>
          <MiniTrend e={e} />
        </div>
      ) : null}

      {/* 방지시설 */}
      {tab === 'facility' ? (
        facility ? (
          <button onClick={() => { close(); openFacility(facility.id); }} className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5 text-left hover:bg-[var(--surface-2)]">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-semibold"><Icon name={FACILITY_KIND[facility.kind].icon} size={15} />{facility.name}</span>
              <StatusPill tone={FACILITY_STATUS[facility.status].tone as never}>{FACILITY_STATUS[facility.status].label}</StatusPill>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2 text-[0.78rem] text-[var(--fg-muted)]">
              <span>차압 {facility.dp ? `${facility.dp} mmAq` : '—'}</span>
              <span>유량 {facility.flow} m³/min</span>
              <span>팬 전류 {facility.fanCurrent} A</span>
              <span>예상 점검일 {facility.nextInspect}</span>
            </div>
            {facility.alarm ? <div className="mt-2 text-[0.76rem] font-medium text-[var(--amber)]">{facility.alarm}</div> : null}
            <div className="mt-2 text-[0.72rem] text-[var(--accent)]">클릭하여 방지시설 상세 보기 →</div>
          </button>
        ) : <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-center text-[0.82rem] text-[var(--fg-muted)]">연결된 방지시설이 없습니다.</div>
      ) : null}

      {/* Vision AI */}
      {tab === 'vision' ? (
        feed ? (
          <div className="grid gap-2">
            <div className="flex items-center justify-between">
              <span className="tnum text-[0.78rem] font-medium">{feed.camera} · {feed.place}</span>
              {visionDown ? <StatusPill tone="neutral">AI 감지 비활성</StatusPill>
                : feed.detail ? <StatusPill tone={SEVERITY[feed.severity ?? 'info'].tone as never}>{feed.detail}</StatusPill>
                : <StatusPill tone="green">외관 이상 없음</StatusPill>}
            </div>
            <button onClick={() => { close(); openWall(feed.id); }} className="block w-full" aria-label="영상 크게 보기">
              <FeedTile feed={feed} aiDown={visionDown} size="lg" />
            </button>
            <p className="flex items-center gap-1.5 text-[0.72rem] text-[var(--fg-subtle)]">
              <Icon name="info" size={12} />
              {feed.detail ? 'AI가 감지한 외관 이상 영역이 표시됩니다.' : '현재 외관 이상은 없으며 실시간 영상만 표시됩니다.'} Vision은 증거·보조 채널이며 판정은 측정값·현장 점검으로 확인합니다.
            </p>
          </div>
        ) : (
          <div className="grid place-items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center">
            <Icon name="video" size={22} className="text-[var(--fg-subtle)]" />
            <div className="text-[0.84rem] font-medium">이 배출구에는 Vision AI 카메라가 설치되어 있지 않습니다.</div>
            <p className="text-[0.76rem] text-[var(--fg-muted)]">해당 배출구는 센서 측정값 기반으로 감시 중입니다. Vision AI는 고위험 배출구에 우선 적용됩니다.</p>
          </div>
        )
      ) : null}

      {/* 이벤트 이력 / 조치 이력 */}
      {tab === 'history' || tab === 'action' ? (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
          <div className="mb-2 text-[0.82rem] font-semibold">{tab === 'history' ? '이벤트 처리 이력' : '조치 이력'}</div>
          <ul className="grid gap-0.5">
            {e.history.map((h, i) => {
              const last = i === e.history.length - 1;
              return (
                <li key={i} className="flex gap-2.5">
                  <div className="flex flex-col items-center">
                    <span className={cn('mt-1 h-2 w-2 shrink-0 rounded-full', last ? 'bg-[var(--accent)]' : 'bg-[var(--fg-subtle)]')} />
                    {!last ? <span className="w-px flex-1 bg-[var(--border)]" /> : null}
                  </div>
                  <div className="pb-2 text-[0.8rem]">
                    <span className="tnum mr-2 text-[var(--fg-subtle)]">{h.time}</span>
                    <span className={cn(last && 'font-medium')}>{h.label}</span>
                    {h.by ? <span className="ml-1.5 text-[0.72rem] text-[var(--fg-subtle)]">{h.by}</span> : null}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      {/* 데이터 품질 */}
      {tab === 'quality' ? (
        sensor ? (
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold">{sensor.name}</span>
              <StatusPill tone={SENSOR_STATUS[sensor.status].tone as never}>{SENSOR_STATUS[sensor.status].label}</StatusPill>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2 text-[0.78rem] text-[var(--fg-muted)]">
              <span>현재값 {sensor.value} {met.unit}</span>
              <span>수신 주기 {sensor.interval}</span>
              <span>품질 코드 {sensor.qualityCode}</span>
              <span>교정 유효 {sensor.calValid}</span>
              <span>마지막 수신 {sensor.lastRecv}</span>
            </div>
            {sensor.note ? <div className="mt-2 flex items-center gap-1.5 text-[0.76rem] font-medium text-[var(--amber)]"><Icon name="alert-triangle" size={13} />{sensor.note}</div> : null}
          </div>
        ) : <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-center text-[0.82rem] text-[var(--fg-muted)]">연결된 센서 정보가 없습니다.</div>
      ) : null}
    </Drawer>
  );
}
