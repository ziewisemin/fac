/**
 * ============================================================================
 * 파일: src/modules/command-center/event-inbox/components/EventDrawer.tsx
 * 목적: 이벤트 상세 드로어 (탭형)
 * 설명: 종합/근거/관련 대상/처리 이력 탭으로 구성한다. 종합 탭에 현재값·기준·AI
 *       신뢰도·권장 조치·원인 후보("확정 아님, 현장 확인")를 보여준다. 근거 탭은
 *       감지 신뢰도와 지표 미니 추세를, 관련 대상 탭은 카메라·라인·LOT·설비·작업지시
 *       를 표기하고 해당 도메인 모듈로 이동하는 링크를 제공한다. 하단 액션(확인·배정·
 *       작업지시·조치요청·기각)은 드로어를 유지한 채 처리하거나 모달을 겹쳐 연다.
 *       위험도와 처리 상태는 분리된 축이다.
 * 주요 export: EventDrawer
 * ============================================================================
 */
import { useState } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Drawer } from '@/shared/ui/Drawer';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { useNavStore } from '@/core/router/navStore';
import { useInboxStore } from '../store';
import { DOMAIN, OPEN_STATUS, type Related } from '../mock';
import { DomainBadge, RiskPill, StatusBadge, ConfBar, SlaBadge, moduleOf } from './bits';

type Tab = 'summary' | 'evidence' | 'related' | 'history';
const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'summary', label: '종합', icon: 'list-checks' },
  { id: 'evidence', label: '근거', icon: 'radar' },
  { id: 'related', label: '관련 대상', icon: 'link' },
  { id: 'history', label: '처리 이력', icon: 'clock' },
];

const tip = { background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, fontSize: 12, color: 'var(--fg)', boxShadow: 'var(--shadow-md)' };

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

/** 관련 대상 행 (라벨 + 값) */
const RELATED_META: { key: keyof Related; label: string; icon: string }[] = [
  { key: 'camera', label: '카메라', icon: 'video' },
  { key: 'line', label: '라인·구역', icon: 'map-pin' },
  { key: 'device', label: '설비', icon: 'settings' },
  { key: 'lot', label: 'LOT', icon: 'boxes' },
  { key: 'workOrder', label: '작업 지시', icon: 'clipboard-list' },
  { key: 'rul', label: '잔여 수명(RUL)', icon: 'activity' },
];

function MiniTrend({ data }: { data: number[] }) {
  const pts = data.map((v, i) => ({ t: i, value: v }));
  return (
    <div className="h-[160px]">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={pts} margin={{ top: 10, right: 12, left: -14, bottom: 0 }}>
          <defs>
            <linearGradient id="evtrend" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.24} />
              <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
          <XAxis dataKey="t" hide />
          <YAxis tick={{ fontSize: 10, fill: 'var(--fg-subtle)' }} axisLine={false} tickLine={false} width={34} />
          <Tooltip contentStyle={tip} formatter={(v: number) => [`${v}`, '지표']} labelFormatter={() => ''} />
          <Area type="monotone" dataKey="value" stroke="var(--accent)" strokeWidth={2} fill="url(#evtrend)" dot={{ r: 2, fill: 'var(--accent)' }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function EventDrawer() {
  const id = useInboxStore((s) => s.drawerId);
  const events = useInboxStore((s) => s.data.events);
  const close = useInboxStore((s) => s.closeEvent);
  const ack = useInboxStore((s) => s.ack);
  const openModal = useInboxStore((s) => s.openModal);
  const openPeek = useInboxStore((s) => s.openPeek);
  const notify = useInboxStore((s) => s.notify);
  const navigate = useNavStore((s) => s.navigate);
  const [tab, setTab] = useState<Tab>('summary');

  const e = events.find((x) => x.id === id);
  if (!e) return null;
  const dm = DOMAIN[e.domain];
  const relatedRows = RELATED_META.filter((m) => e.related[m.key]);
  const open = OPEN_STATUS.includes(e.status);

  const gotoModule = () => { close(); navigate(moduleOf(e.domain)); };

  return (
    <Drawer
      open onClose={close} widthClass="w-[560px]"
      title={
        <span className="flex flex-wrap items-center gap-2">
          <Icon name={dm.icon} size={17} className="text-[var(--fg-muted)]" />
          {e.title}
          <RiskPill risk={e.risk} />
          <StatusBadge status={e.status} />
        </span>
      }
      subtitle={
        <span className="flex flex-wrap items-center gap-1.5">
          <DomainBadge domain={e.domain} size="sm" /> · {e.id} · {e.occurredAt} 발생 · {e.plant} {e.zone}
        </span>
      }
      footer={
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {e.status === 'new' ? <Act label="확인" icon="check-circle" onClick={() => { ack([e.id]); notify('확인 처리되었습니다.'); }} /> : null}
          <Act label="담당 배정" icon="user" onClick={() => openModal('assign', [e.id])} />
          <Act label="조치 요청" icon="send" onClick={() => openModal('action', [e.id])} />
          <Act label="작업 지시" icon="clipboard-list" accent onClick={() => openModal('workorder', [e.id])} />
          <Act label="오탐·기각" icon="x-circle" onClick={() => openModal('dismiss', [e.id])} />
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
            {e.value ? <KV label="현재 값" value={e.value} tone={e.risk === 'high' ? 'red' : e.risk === 'medium' ? 'amber' : undefined} /> : null}
            {e.limit ? <KV label="기준 값" value={e.limit} /> : null}
            <div className="grid gap-0.5"><span className="text-[0.72rem] text-[var(--fg-subtle)]">AI 신뢰도</span><ConfBar value={e.aiConf} /></div>
            <KV label="담당자" value={e.assignee ?? '미지정'} />
            <div className="grid gap-0.5"><span className="text-[0.72rem] text-[var(--fg-subtle)]">경과 / 기한</span><span className="text-[0.84rem]"><SlaBadge e={e} /> <span className="text-[0.72rem] text-[var(--fg-subtle)]">/ {e.slaMin}분</span></span></div>
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
            <div className="mb-1 text-[0.82rem] font-semibold">권장 조치</div>
            <p className="text-[0.82rem] text-[var(--fg-muted)]">{e.recommend}</p>
          </div>

          {e.causes.length > 0 ? (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
              <div className="mb-2 text-[0.82rem] font-semibold">원인 후보 <span className="font-normal text-[var(--fg-subtle)]">(AI 추정)</span></div>
              <ul className="grid gap-1.5">
                {e.causes.map((c) => (
                  <li key={c.rank} className="rounded-lg bg-[var(--surface-2)] px-2.5 py-2 text-[0.8rem]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium"><span className="tnum mr-1.5 text-[var(--fg-subtle)]">{c.rank}순위</span>{c.label}</span>
                      {c.deviation ? <span className="tnum shrink-0 text-[0.72rem] text-[var(--amber)]">{c.deviation}</span> : null}
                    </div>
                    <div className="mt-0.5 flex flex-wrap gap-x-3 text-[0.72rem] text-[var(--fg-subtle)]">
                      <span>근거: {c.source}</span>
                      {c.evidence ? <span>Vision 증거: {c.evidence}</span> : null}
                    </div>
                  </li>
                ))}
              </ul>
              <p className="mt-2 flex items-center gap-1.5 text-[0.72rem] text-[var(--fg-subtle)]">
                <Icon name="info" size={12} />확정 원인이 아닙니다. 현장 확인으로 실제 원인을 확인하세요.
              </p>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* 근거 */}
      {tab === 'evidence' ? (
        <div className="grid gap-3">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[0.82rem] font-semibold">감지 근거</span>
              <ConfBar value={e.aiConf} />
            </div>
            <p className="text-[0.82rem] text-[var(--fg-muted)]">{e.signal}</p>
          </div>
          {e.trend.length > 0 ? (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
              <div className="mb-1 text-[0.82rem] font-semibold">지표 추세 (최근)</div>
              <MiniTrend data={e.trend} />
              <p className="mt-1 text-[0.72rem] text-[var(--fg-subtle)]">Vision은 증거·보조 채널이며 최종 판정은 센서·현장 확인으로 이뤄집니다.</p>
            </div>
          ) : (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-center text-[0.82rem] text-[var(--fg-muted)]">추세 데이터가 없는 이벤트입니다.</div>
          )}
        </div>
      ) : null}

      {/* 관련 대상 */}
      {tab === 'related' ? (
        <div className="grid gap-3">
          {relatedRows.length > 0 ? (
            <div className="grid gap-1.5">
              {relatedRows.map((m) => (
                <button
                  key={m.key}
                  onClick={() => openPeek(m.key, e.id)}
                  className="group flex items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-left transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)]"
                >
                  <span className="flex items-center gap-1.5 text-[0.78rem] text-[var(--fg-muted)]"><Icon name={m.icon} size={13} />{m.label}</span>
                  <span className="flex items-center gap-1.5">
                    <span className="tnum text-[0.82rem] font-medium">{e.related[m.key]}</span>
                    <Icon name="chevron-right" size={14} className="text-[var(--fg-subtle)] transition-colors group-hover:text-[var(--accent)]" />
                  </span>
                </button>
              ))}
              <p className="flex items-center gap-1.5 px-1 text-[0.72rem] text-[var(--fg-subtle)]">
                <Icon name="info" size={12} className="shrink-0" />항목을 클릭하면 상세 정보를 바로 볼 수 있습니다.
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-center text-[0.82rem] text-[var(--fg-muted)]">연결된 대상 정보가 없습니다.</div>
          )}
          <button onClick={gotoModule} className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border)] px-3 py-2 text-[0.8rem] font-medium hover:bg-[var(--surface-2)]">
            <Icon name={dm.icon} size={14} />{dm.label} 모듈 전체 열기 <Icon name="arrow-right" size={13} />
          </button>
        </div>
      ) : null}

      {/* 처리 이력 */}
      {tab === 'history' ? (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
          <div className="mb-2 text-[0.82rem] font-semibold">처리 이력</div>
          <ul className="grid gap-0.5">
            {e.timeline.map((h, i) => {
              const last = i === e.timeline.length - 1;
              return (
                <li key={i} className="flex gap-2.5">
                  <div className="flex flex-col items-center">
                    <span className={cn('mt-1 h-2 w-2 shrink-0 rounded-full', last && open ? 'bg-[var(--accent)]' : 'bg-[var(--fg-subtle)]')} />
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
