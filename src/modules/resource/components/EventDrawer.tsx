/**
 * ============================================================================
 * 파일: src/modules/resource/components/EventDrawer.tsx
 * 목적: 선별 이벤트 상세 드로어 (탭형)
 * 설명: 종합/AI Vision/NIR 분석/생산·회수/관련 LOT/장치 상태/처리 이력 탭으로
 *       구성한다. 종합 탭에 현재값·기준·AI 신뢰도·위험도·처리 상태·권장 조치와
 *       원인 후보(순위·근거·정상 대비 편차·Vision 증거, "확정 원인 아님, 현장 확인"
 *       문구)를 보여준다. 하단 액션은 드로어를 유지한 채 조치·제어 요청 모달을 겹쳐
 *       연다. 위험도(긴급~정보)와 처리 상태(신규~종료)는 분리된 축이다.
 * 주요 export: EventDrawer
 * ============================================================================
 */
import { useState } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Drawer } from '@/shared/ui/Drawer';
import { StatusPill } from '@/shared/ui/StatusPill';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { useRcStore, type ModalKind } from '../store';
import {
  SEVERITY, EVENT_STATUS, EVENT_KIND, STAGE, DET_KIND, NIR_STATUS, DEVICE_KIND, DEVICE_STATE,
  type RcEvent,
} from '../mock';
import { StageBadge, ConfBar, DetChip } from './bits';
import { FeedTile } from './VisionWall';

type Tab = 'summary' | 'vision' | 'nir' | 'production' | 'lot' | 'device' | 'history';
const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'summary', label: '종합', icon: 'list-checks' },
  { id: 'vision', label: 'AI Vision', icon: 'video' },
  { id: 'nir', label: 'NIR 분석', icon: 'scan-search' },
  { id: 'production', label: '생산·회수', icon: 'recycle' },
  { id: 'lot', label: '관련 LOT', icon: 'boxes' },
  { id: 'device', label: '장치 상태', icon: 'settings' },
  { id: 'history', label: '처리 이력', icon: 'clock' },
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

function MiniTrend({ e }: { e: RcEvent }) {
  const data = e.trend.map((v, i) => ({ t: i, value: v }));
  return (
    <div className="h-[180px]">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 12, left: -14, bottom: 0 }}>
          <defs>
            <linearGradient id="rdtrend" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.24} />
              <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
          <XAxis dataKey="t" tick={{ fontSize: 10, fill: 'var(--fg-subtle)' }} axisLine={false} tickLine={false} hide />
          <YAxis tick={{ fontSize: 10, fill: 'var(--fg-subtle)' }} axisLine={false} tickLine={false} width={34} />
          <Tooltip contentStyle={tip} formatter={(v: number) => [`${v}`, '지표']} labelFormatter={() => ''} />
          <Area type="monotone" dataKey="value" stroke="var(--accent)" strokeWidth={2} fill="url(#rdtrend)" dot={{ r: 2, fill: 'var(--accent)' }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function EventDrawer() {
  const id = useRcStore((s) => s.drawerEventId);
  const events = useRcStore((s) => s.data.events);
  const visionFeeds = useRcStore((s) => s.data.visionFeeds);
  const visionDown = useRcStore((s) => s.data.visionDown);
  const nir = useRcStore((s) => s.data.nir);
  const devices = useRcStore((s) => s.data.devices);
  const robots = useRcStore((s) => s.data.robots);
  const lots = useRcStore((s) => s.data.lots);
  const srfLots = useRcStore((s) => s.data.srfLots);
  const close = useRcStore((s) => s.closeEvent);
  const openModal = useRcStore((s) => s.openModal);
  const openWall = useRcStore((s) => s.openVisionWall);
  const openDevice = useRcStore((s) => s.openDevice);
  const openRobot = useRcStore((s) => s.openRobot);
  const openLot = useRcStore((s) => s.openLot);
  const openSrf = useRcStore((s) => s.openSrf);
  const openCtrl = useRcStore((s) => s.openCtrl);
  const updateEvent = useRcStore((s) => s.updateEvent);
  const appendHistory = useRcStore((s) => s.appendHistory);
  const notify = useRcStore((s) => s.notify);
  const [tab, setTab] = useState<Tab>('summary');

  const e = events.find((x) => x.id === id);
  if (!e) return null;
  const kind = EVENT_KIND[e.kind];
  const sev = SEVERITY[e.severity];
  const st = EVENT_STATUS[e.status];
  // Vision 연결: 명시 링크(visionId)가 없어도 같은 라인·단계 카메라를 연결한다.
  const feed = (e.visionId ? visionFeeds.find((f) => f.id === e.visionId) : undefined)
    ?? visionFeeds.find((f) => f.line === e.line && f.stage === e.stage);
  const reading = e.nirId ? nir.find((n) => n.id === e.nirId) : nir.find((n) => n.line === e.line);
  const device = e.deviceId ? devices.find((d) => d.id === e.deviceId) : undefined;
  const robot = e.robotId ? robots.find((r) => r.id === e.robotId) : undefined;
  const matLot = e.lotId ? lots.find((l) => l.id === e.lotId) : undefined;
  const srfLot = e.lotId ? srfLots.find((l) => l.id === e.lotId) : undefined;
  const open = (kd: ModalKind) => openModal(kd, { eventId: e.id });

  const confirm = () => { updateEvent(e.id, { status: 'confirmed' }); appendHistory(e.id, '관제 확인', '순환관제'); notify('확인 처리되었습니다.'); };

  return (
    <Drawer
      open onClose={close} widthClass="w-[540px]"
      title={
        <span className="flex items-center gap-2">
          <Icon name={kind.icon} size={17} className="text-[var(--fg-muted)]" />
          {e.line} · {kind.label}
          <StatusPill tone={sev.tone as never}>{sev.label}</StatusPill>
          <StatusPill tone={st.tone as never}>{st.label}</StatusPill>
        </span>
      }
      subtitle={<span className="flex items-center gap-1.5">{e.time} 발생 · <StageBadge stage={e.stage} size={12} /> · {e.value} / {e.limit}</span>}
      footer={
        <div className="grid grid-cols-2 gap-2">
          <Act label="확인 처리" icon="check-circle" onClick={confirm} />
          <Act label="담당자 배정" icon="user" onClick={() => open('assign')} />
          <Act label="재선별 요청" icon="recycle" onClick={() => open('resort')} />
          <Act label="라인 점검 요청" icon="map-pin" onClick={() => open('lineCheck')} />
          <Act label="일시 중지 요청" icon="pause" onClick={() => openCtrl({ line: e.line })} />
          <Act label="작업 지시 생성" icon="clipboard-list" accent onClick={() => open('workorder')} />
          <Act label="조치 결과 기록" icon="file-text" onClick={() => open('actionResult')} />
          <Act label="오탐 등록" icon="brain-circuit" onClick={() => open('falsePositive')} />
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
            <KV label="현재 값" value={e.value} tone={e.severity === 'urgent' ? 'red' : e.severity === 'warn' ? 'amber' : undefined} />
            <KV label="기준 값" value={e.limit} />
            <div className="grid gap-0.5"><span className="text-[0.72rem] text-[var(--fg-subtle)]">AI 신뢰도</span><ConfBar value={e.aiConf} /></div>
            <KV label="공정 단계" value={STAGE[e.stage].label} />
            <KV label="감지 물질" value={e.material ? DET_KIND[e.material].label : '—'} />
            <KV label="담당자" value={e.assignee ?? '미지정'} />
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
            <div className="mb-1 text-[0.82rem] font-semibold">권장 조치</div>
            <p className="text-[0.82rem] text-[var(--fg-muted)]">{e.recommend}</p>
          </div>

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
                    <span>근거: {c.source}</span>
                    {c.evidence ? <span>Vision 증거: {c.evidence}</span> : null}
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-2 flex items-center gap-1.5 text-[0.72rem] text-[var(--fg-subtle)]">
              <Icon name="info" size={12} />확정 원인이 아닙니다. 현장 확인·재선별로 실제 원인을 확인하세요.
            </p>
          </div>
        </div>
      ) : null}

      {/* AI Vision */}
      {tab === 'vision' ? (
        feed ? (
          <div className="grid gap-2">
            <div className="flex items-center justify-between">
              <span className="tnum text-[0.78rem] font-medium">{feed.camera} · {feed.line}</span>
              {visionDown ? <StatusPill tone="neutral">AI 감지 비활성</StatusPill>
                : feed.detail ? <StatusPill tone={SEVERITY[feed.severity ?? 'info'].tone as never}>{feed.detail}</StatusPill>
                : <StatusPill tone="green">이상 감지 없음</StatusPill>}
            </div>
            <button onClick={() => { close(); openWall(feed.id); }} className="block w-full" aria-label="영상 크게 보기">
              <FeedTile feed={feed} aiDown={visionDown} size="lg" />
            </button>
            {feed.boxes.length > 0 && !visionDown ? (
              <div className="flex flex-wrap gap-1.5">
                <span className="text-[0.76rem] font-medium text-[var(--fg-muted)]">감지 객체:</span>
                {feed.boxes.map((b, i) => <DetChip key={i} kind={b.kind} />)}
                {feed.robotResult ? <span className="text-[0.72rem] text-[var(--fg-subtle)]">· 로봇 처리: {feed.robotResult}</span> : null}
              </div>
            ) : null}
            <div className="flex flex-wrap gap-1.5">
              <button onClick={() => open('falsePositive')} className="rounded-md border border-[var(--border)] px-2 py-1 text-[0.74rem] font-medium hover:bg-[var(--surface-2)]">오탐 등록</button>
              <button onClick={() => open('resort')} className="rounded-md border border-[var(--border)] px-2 py-1 text-[0.74rem] font-medium hover:bg-[var(--surface-2)]">재선별 요청</button>
            </div>
            <p className="flex items-center gap-1.5 text-[0.72rem] text-[var(--fg-subtle)]">
              <Icon name="info" size={12} />영상 지연 {feed.latencyMs}ms. Vision은 증거·보조 채널이며 판정은 선별·계량 데이터로 확인합니다.
            </p>
          </div>
        ) : (
          <div className="grid place-items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center">
            <Icon name="video" size={22} className="text-[var(--fg-subtle)]" />
            <div className="text-[0.84rem] font-medium">이 라인·단계에는 연결된 Vision 카메라가 없습니다.</div>
            <p className="text-[0.76rem] text-[var(--fg-muted)]">센서·계량 데이터 기반으로 감시 중입니다.</p>
          </div>
        )
      ) : null}

      {/* NIR 분석 */}
      {tab === 'nir' ? (
        reading ? (
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold">{reading.line} · {reading.material}</span>
              <StatusPill tone={NIR_STATUS[reading.status].tone as never}>{NIR_STATUS[reading.status].label}</StatusPill>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2 text-[0.8rem] text-[var(--fg-muted)]">
              <span style={{ color: reading.pvc > reading.pvcLimit ? 'var(--red)' : undefined }}>PVC 비율 {reading.pvc}% (기준 {reading.pvcLimit}%)</span>
              <span>PET {reading.pet}%</span>
              <span>PE {reading.pe}%</span>
              <span>기타 {reading.etc}%</span>
              <span>분류 신뢰도 {reading.confidence}%</span>
              <span>스펙트럼 {reading.spectrum === 'good' ? '양호' : reading.spectrum === 'noisy' ? '잡음' : '불량'}</span>
            </div>
            {reading.pvc > reading.pvcLimit ? (
              <div className="mt-2 flex items-center gap-1.5 text-[0.76rem] font-medium text-[var(--red)]"><Icon name="alert-triangle" size={13} />PVC 기준 초과 — 재선별 권고 (관련 원료 {reading.lot ?? '—'})</div>
            ) : null}
          </div>
        ) : <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-center text-[0.82rem] text-[var(--fg-muted)]">연결된 NIR 분석 데이터가 없습니다.</div>
      ) : null}

      {/* 생산·회수 */}
      {tab === 'production' ? (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
          <div className="mb-2 text-[0.82rem] font-semibold">해당 지표 추세 (최근)</div>
          <MiniTrend e={e} />
          <p className="mt-1 text-[0.72rem] text-[var(--fg-subtle)]">이벤트 지표({kind.label})의 최근 변화입니다. 생산·회수 실적은 상단 추세·흐름 카드에서 확인하세요.</p>
        </div>
      ) : null}

      {/* 관련 LOT */}
      {tab === 'lot' ? (
        matLot || srfLot ? (
          <button onClick={() => { close(); matLot ? openLot(matLot.id) : openSrf(srfLot!.id); }} className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5 text-left hover:bg-[var(--surface-2)]">
            <div className="flex items-center justify-between">
              <span className="tnum font-semibold">{(matLot ?? srfLot)!.id}</span>
              <span className="text-[0.76rem] text-[var(--fg-muted)]">{matLot ? '원료 LOT' : '생산 LOT'}</span>
            </div>
            {matLot ? (
              <div className="mt-1 text-[0.78rem] text-[var(--fg-muted)]">{matLot.supplier} · {matLot.material ? matLot.material : ''} · {matLot.weight}t {matLot.hazard ? <span className="font-semibold text-[var(--red)]">· 위험물 감지</span> : ''}</div>
            ) : (
              <div className="mt-1 text-[0.78rem] text-[var(--fg-muted)]">SRF {srfLot!.grade} · {srfLot!.amount}t</div>
            )}
            <div className="mt-2 text-[0.72rem] text-[var(--accent)]">클릭하여 LOT 추적 보기 →</div>
          </button>
        ) : <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-center text-[0.82rem] text-[var(--fg-muted)]">연결된 LOT 정보가 없습니다.</div>
      ) : null}

      {/* 장치 상태 */}
      {tab === 'device' ? (
        device || robot ? (
          <button onClick={() => { close(); device ? openDevice(device.id) : openRobot(robot!.id); }} className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5 text-left hover:bg-[var(--surface-2)]">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-semibold">
                <Icon name={device ? DEVICE_KIND[device.kind].icon : 'bot'} size={15} />
                {(device ?? robot)!.name}
              </span>
              <StatusPill tone={DEVICE_STATE[(device ?? robot)!.state].tone as never}>{DEVICE_STATE[(device ?? robot)!.state].label}</StatusPill>
            </div>
            {device ? (
              <div className="mt-2 grid grid-cols-2 gap-2 text-[0.78rem] text-[var(--fg-muted)]">
                <span>처리량 {device.throughput}</span><span>부하율 {device.load}%</span>
                <span>통신 {device.comm === 'ok' ? '정상' : device.comm === 'delay' ? '지연' : '중단'}</span><span>마지막 수신 {device.lastRecv}</span>
              </div>
            ) : (
              <div className="mt-2 grid grid-cols-2 gap-2 text-[0.78rem] text-[var(--fg-muted)]">
                <span>성공률 {robot!.successRate}%</span><span>미선별 {robot!.missCount}건</span>
                <span>그리퍼 {robot!.gripper === 'ok' ? '정상' : robot!.gripper === 'worn' ? '마모' : '이상'}</span><span>분당 픽 {robot!.picksPerMin}</span>
              </div>
            )}
            {(device?.alarm ?? robot?.lastError) ? <div className="mt-2 text-[0.76rem] font-medium text-[var(--amber)]">{device?.alarm ?? robot?.lastError}</div> : null}
            <div className="mt-2 text-[0.72rem] text-[var(--accent)]">클릭하여 장치 상세 보기 →</div>
          </button>
        ) : <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-center text-[0.82rem] text-[var(--fg-muted)]">연결된 장치 정보가 없습니다.</div>
      ) : null}

      {/* 처리 이력 */}
      {tab === 'history' ? (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
          <div className="mb-2 text-[0.82rem] font-semibold">처리 이력</div>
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
    </Drawer>
  );
}
