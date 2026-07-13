/**
 * ============================================================================
 * 파일: src/modules/command-center/event-inbox/components/RelatedPeek.tsx
 * 목적: 관련 대상 상세 패널 (자체 완결형 — 모듈 이동 없이 필요한 정보를 모두 확인)
 * 설명: 이벤트 상세 드로어의 "관련 대상"에서 설비·카메라·LOT·작업지시·라인·RUL 등
 *       특정 항목을 클릭하면, 그 대상의 상세를 한 화면에 담은 패널을 드로어 위에
 *       겹쳐 띄운다. 상태 배지·핵심 지표 타일·추세 그래프·세부 정보·최근 이력·바로
 *       실행 가능한 조치까지 제공해, 도메인 모듈 전체를 열어 항목을 뒤질 필요가 없다.
 *       상세 값은 이벤트 맥락(도메인·구역·근거·경과·RUL·추세 등)에서 결정적으로
 *       파생한다. (실제 연동 시 통합 API가 이 상세를 내려주는 그림) 모듈 이동은
 *       하단의 보조 링크로만 남긴다.
 * 주요 export: RelatedPeek
 * ============================================================================
 */
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Modal } from '@/shared/ui/Modal';
import { Icon } from '@/shared/ui/Icon';
import { useNavStore } from '@/core/router/navStore';
import { useInboxStore } from '../store';
import { DOMAIN, type InboxEvent, type RelatedKey } from '../mock';

interface Row { label: string; value: string; strong?: boolean; tone?: string }
interface Metric { label: string; value: string; unit?: string; tone?: string }
interface Hist { time: string; label: string; by?: string }
interface QuickAction { label: string; icon: string; run: () => void; accent?: boolean }
interface PeekSpec {
  kind: string;
  icon: string;
  tone: string;
  module: string;
  moduleLabel: string;
  headline: string;
  metrics: Metric[];
  trend?: { label: string; unit: string; data: number[] };
  rows: Row[];
  history: Hist[];
  note?: string;
}

const tip = { background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, fontSize: 12, color: 'var(--fg)', boxShadow: 'var(--shadow-md)' };

/** id 문자열 → 결정적 seed (Math.random/Date 없이 안정적 파생) */
function seedOf(s: string): number {
  return [...s].reduce((a, c) => a + c.charCodeAt(0), 0);
}
/** seed를 [min,max] 범위로 사상 */
function pick(seed: number, min: number, max: number): number {
  return min + (seed % (max - min + 1));
}
/** 값에서 끝나는 완만한 하강 시계열 (RUL 등) */
function declineTo(end: number, seed: number): number[] {
  const step = 2 + (seed % 3);
  return [end + step * 5, end + step * 4, end + step * 3, end + step * 2, end + step, end];
}

const confTone = (v: number) => (v >= 90 ? 'green' : v >= 80 ? 'amber' : 'red');

/** 이벤트 맥락에서 관련 대상별 상세를 파생한다. */
function buildSpec(e: InboxEvent, key: RelatedKey): PeekSpec {
  const id = e.related[key] ?? '';
  const dm = DOMAIN[e.domain];
  const seed = seedOf(id || e.id);
  const riskTone = e.risk === 'high' ? 'red' : e.risk === 'medium' ? 'amber' : 'green';
  const trend = e.trend.length > 0 ? e.trend : undefined;

  switch (key) {
    case 'device': {
      const health = e.risk === 'high' ? pick(seed, 55, 66) : e.risk === 'medium' ? pick(seed, 70, 80) : pick(seed, 84, 92);
      const load = e.risk === 'high' ? pick(seed, 82, 92) : pick(seed, 58, 76);
      return {
        kind: '설비', icon: 'settings', tone: riskTone, module: 'maintenance', moduleLabel: '예지보전',
        headline: e.risk === 'high' ? '주의 요망' : '관찰',
        metrics: [
          { label: 'Health', value: `${health}`, unit: '/100', tone: health < 70 ? 'red' : health < 85 ? 'amber' : 'green' },
          { label: '부하율', value: `${load}`, unit: '%', tone: load >= 85 ? 'red' : undefined },
          e.related.rul ? { label: 'RUL 예측', value: e.related.rul } : { label: '통신', value: '정상' },
        ],
        trend: trend ? { label: '설비 지표', unit: '', data: trend } : undefined,
        rows: [
          { label: '설비 상태', value: e.risk === 'high' ? '이상 징후 감지' : '경미 편차', strong: true, tone: riskTone },
          { label: '위치', value: `${e.plant} · ${e.zone}` },
          { label: '최근 근거', value: e.signal },
          { label: '경과 / 기한', value: `${e.elapsedMin}분 / ${e.slaMin}분` },
          { label: '연결 이벤트', value: `${e.title} (${e.id})` },
        ],
        history: [
          { time: e.occurredAt, label: '이상 징후 감지', by: 'AI 진단' },
          { time: `D-${pick(seed, 3, 9)}`, label: '정기 점검 완료', by: '보전팀' },
          { time: `D-${pick(seed, 20, 45)}`, label: '부품 교체 (베어링)', by: '보전팀' },
        ],
        note: 'Health·RUL은 AI 추정값입니다. 확정 정비 판단은 현장 점검으로 확인하세요.',
      };
    }
    case 'camera': {
      const latency = pick(seed, 40, 140);
      return {
        kind: '카메라', icon: 'video', tone: 'blue', module: 'live-wall', moduleLabel: '라이브 관제 월',
        headline: '스트리밍 정상',
        metrics: [
          { label: 'AI 신뢰도', value: `${e.aiConf}`, unit: '%', tone: confTone(e.aiConf) },
          { label: '영상 지연', value: `${latency}`, unit: 'ms', tone: latency > 120 ? 'amber' : undefined },
          { label: '해상도', value: '4K·30fps' },
        ],
        trend: trend ? { label: '감지 지표', unit: '', data: trend } : undefined,
        rows: [
          { label: '위치', value: `${e.plant} · ${e.zone}` },
          { label: '연결 상태', value: '정상', strong: true, tone: 'green' },
          { label: '최근 감지', value: e.signal },
          { label: '최근 프레임', value: `${pick(seed, 1, 4)}초 전` },
          { label: '연결 이벤트', value: `${e.title} (${e.id})` },
        ],
        history: [
          { time: e.occurredAt, label: '이상 감지 프레임 기록', by: 'AI Vision' },
          { time: `${e.occurredAt.slice(0, 2)}:00`, label: '캘리브레이션 정상', by: '자동' },
          { time: `D-${pick(seed, 2, 7)}`, label: '펌웨어 업데이트', by: '관제' },
        ],
        note: 'Vision은 증거·보조 채널이며 판정은 센서·현장 확인으로 이뤄집니다.',
      };
    }
    case 'lot': {
      const qty = pick(seed, 8, 24) * 50;
      return {
        kind: 'LOT', icon: 'boxes', tone: dm.tone, module: dm.module, moduleLabel: dm.label,
        headline: e.risk === 'high' ? '추적·격리 검토' : '추적 대상',
        metrics: [
          { label: '수량', value: `${qty.toLocaleString()}`, unit: 'EA' },
          e.value ? { label: '측정/기준', value: `${e.value}`, tone: riskTone } : { label: '도메인', value: dm.label },
          { label: '판정', value: e.risk === 'high' ? '보류 검토' : '관찰', tone: e.risk === 'high' ? 'red' : 'amber' },
        ],
        trend: trend ? { label: '품질 지표', unit: '', data: trend } : undefined,
        rows: [
          { label: 'LOT', value: id, strong: true },
          { label: '도메인', value: dm.label },
          { label: '발생 구역', value: `${e.plant} · ${e.zone}` },
          e.limit ? { label: '기준', value: e.limit } : { label: '근거', value: e.signal },
          { label: '연결 이벤트', value: `${e.title} (${e.id})` },
        ],
        history: [
          { time: e.occurredAt, label: '품질 이벤트 발생', by: dm.label },
          { time: `${Math.max(0, +e.occurredAt.slice(0, 2) - 1)}:${e.occurredAt.slice(3)}`, label: '해당 라인 투입', by: '공정' },
          { time: `D-${pick(seed, 1, 3)}`, label: '입고 검사 통과', by: '품질' },
        ],
        note: '해당 LOT의 전체 투입·이동 이력 추적은 도메인 모듈에서 확인하세요.',
      };
    }
    case 'workOrder': {
      const issued = e.timeline.find((h) => h.label.includes('작업 지시'))?.time ?? e.occurredAt;
      const progress = e.status === 'workorder' ? pick(seed, 20, 60) : 10;
      return {
        kind: '작업 지시', icon: 'clipboard-list', tone: 'violet', module: 'work-orders', moduleLabel: '작업 지시 관리',
        headline: '진행 중',
        metrics: [
          { label: '진행률', value: `${progress}`, unit: '%', tone: 'violet' },
          { label: '우선순위', value: e.risk === 'high' ? 'P1' : 'P2', tone: e.risk === 'high' ? 'red' : 'amber' },
          { label: '담당', value: e.assignee ?? '미지정' },
        ],
        rows: [
          { label: '작업 지시', value: id, strong: true },
          { label: '상태', value: '진행 중', tone: 'violet' },
          { label: '발행 시각', value: issued },
          { label: '도메인', value: dm.label },
          { label: '연결 이벤트', value: `${e.title} (${e.id})` },
        ],
        history: [
          { time: issued, label: '작업 지시 발행', by: '관제' },
          { time: e.timeline.find((h) => h.label.includes('배정'))?.time ?? issued, label: `담당 배정 · ${e.assignee ?? '미지정'}`, by: '관제' },
          { time: e.occurredAt, label: '원본 이벤트 감지', by: dm.label },
        ],
        note: '작업 완료 결과는 원본 이벤트 상태에 자동 반영됩니다.',
      };
    }
    case 'rul': {
      const rulNum = parseInt(id, 10) || pick(seed, 25, 60);
      return {
        kind: '잔여 수명(RUL)', icon: 'activity', tone: 'amber', module: 'maintenance', moduleLabel: '예지보전',
        headline: 'AI 예측',
        metrics: [
          { label: '예측 RUL', value: `${rulNum}`, unit: '일', tone: rulNum <= 30 ? 'red' : 'amber' },
          { label: '신뢰구간', value: `±${pick(seed, 3, 8)}`, unit: '일' },
          { label: '열화율', value: `${(pick(seed, 8, 22) / 10).toFixed(1)}`, unit: '%/월', tone: 'amber' },
        ],
        trend: { label: 'RUL 추세', unit: '일', data: declineTo(rulNum, seed) },
        rows: [
          { label: '예측 RUL', value: `${rulNum}일`, strong: true, tone: rulNum <= 30 ? 'red' : 'amber' },
          e.related.device ? { label: '대상 설비', value: e.related.device } : { label: '위치', value: e.zone },
          { label: '근거', value: e.signal },
          { label: '연결 이벤트', value: `${e.title} (${e.id})` },
        ],
        history: [
          { time: e.occurredAt, label: `RUL ${rulNum}일로 갱신`, by: 'AI 진단' },
          { time: `D-${pick(seed, 2, 5)}`, label: `RUL ${rulNum + pick(seed, 4, 9)}일`, by: 'AI 진단' },
          { time: `D-${pick(seed, 10, 20)}`, label: '열화 추세 감지 시작', by: 'AI 진단' },
        ],
        note: 'RUL은 열화 추세 기반 추정값이며 확정 고장 시점이 아닙니다.',
      };
    }
    case 'line':
    default: {
      const purity = pick(seed, 90, 98);
      const rate = pick(seed, 12, 24);
      return {
        kind: '라인·구역', icon: 'map-pin', tone: dm.tone, module: dm.module, moduleLabel: dm.label,
        headline: dm.label,
        metrics: [
          { label: '처리량', value: `${rate}.${pick(seed, 0, 9)}`, unit: 't/h' },
          { label: '순도/양품', value: `${purity}`, unit: '%', tone: purity < 92 ? 'amber' : 'green' },
          { label: '상태', value: e.risk === 'high' ? '점검 대기' : '정상', tone: e.risk === 'high' ? 'red' : 'green' },
        ],
        trend: trend ? { label: '라인 지표', unit: '', data: trend } : undefined,
        rows: [
          { label: '라인·구역', value: id || e.zone, strong: true },
          { label: '사업장', value: e.plant },
          { label: '도메인', value: dm.label },
          { label: '최근 근거', value: e.signal },
          { label: '연결 이벤트', value: `${e.title} (${e.id})` },
        ],
        history: [
          { time: e.occurredAt, label: '이벤트 발생', by: dm.label },
          { time: `${e.occurredAt.slice(0, 2)}:00`, label: '가동 정상 확인', by: '공정' },
          { time: `D-${pick(seed, 1, 4)}`, label: '정기 점검 완료', by: '보전팀' },
        ],
      };
    }
  }
}

/** 미니 추세 (면적 차트) */
function MiniTrend({ data }: { data: number[] }) {
  const pts = data.map((v, i) => ({ t: i, value: v }));
  return (
    <div className="h-[120px]">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={pts} margin={{ top: 8, right: 10, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="peektrend" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.24} />
              <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
          <XAxis dataKey="t" hide />
          <YAxis tick={{ fontSize: 10, fill: 'var(--fg-subtle)' }} axisLine={false} tickLine={false} width={30} />
          <Tooltip contentStyle={tip} formatter={(v: number) => [`${v}`, '지표']} labelFormatter={() => ''} />
          <Area type="monotone" dataKey="value" stroke="var(--accent)" strokeWidth={2} fill="url(#peektrend)" dot={{ r: 2, fill: 'var(--accent)' }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function RelatedPeek() {
  const peek = useInboxStore((s) => s.peek);
  const events = useInboxStore((s) => s.data.events);
  const close = useInboxStore((s) => s.closePeek);
  const closeEvent = useInboxStore((s) => s.closeEvent);
  const openModal = useInboxStore((s) => s.openModal);
  const navigate = useNavStore((s) => s.navigate);

  if (!peek) return null;
  const e = events.find((x) => x.id === peek.eventId);
  if (!e) return null;
  const spec = buildSpec(e, peek.key);
  const go = () => { close(); closeEvent(); navigate(spec.module); };

  // 대상별 바로 조치 (이벤트 액션 재사용)
  const quick: QuickAction[] =
    peek.key === 'device' || peek.key === 'rul'
      ? [{ label: '점검·조치 요청', icon: 'send', run: () => openModal('action', [e.id]) }, { label: '작업 지시', icon: 'clipboard-list', run: () => openModal('workorder', [e.id]), accent: true }]
      : peek.key === 'camera'
        ? [{ label: '오탐·기각', icon: 'x-circle', run: () => openModal('dismiss', [e.id]) }, { label: '조치 요청', icon: 'send', run: () => openModal('action', [e.id]), accent: true }]
        : [{ label: '조치 요청', icon: 'send', run: () => openModal('action', [e.id]) }, { label: '작업 지시', icon: 'clipboard-list', run: () => openModal('workorder', [e.id]), accent: true }];

  return (
    <Modal
      open onClose={close} widthClass="w-[560px]" bodyMaxHeight="76vh"
      title={
        <span className="flex items-center gap-2">
          <Icon name={spec.icon} size={16} className="text-[var(--fg-muted)]" />
          <span className="text-[0.82rem] text-[var(--fg-subtle)]">{spec.kind}</span>
          <span className="tnum font-semibold">{e.related[peek.key]}</span>
        </span>
      }
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          <button onClick={go} className="inline-flex items-center gap-1 text-[0.78rem] font-medium text-[var(--fg-muted)] hover:text-[var(--fg)]">
            <Icon name="arrow-up-right" size={13} />{spec.moduleLabel} 모듈에서 열기
          </button>
          <button onClick={close} className="rounded-lg px-3.5 py-2 text-[0.84rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>닫기</button>
        </div>
      }
    >
      <div className="grid gap-3">
        {/* 상태 배지 */}
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[0.76rem] font-semibold" style={{ background: `var(--${spec.tone}-soft)`, color: `var(--${spec.tone})` }}>
            <Icon name={spec.icon} size={13} />{spec.headline}
          </span>
        </div>

        {/* 핵심 지표 타일 */}
        <div className="grid grid-cols-3 gap-2">
          {spec.metrics.map((m) => (
            <div key={m.label} className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2.5 text-center">
              <div className="text-[0.68rem] text-[var(--fg-subtle)]">{m.label}</div>
              <div className="tnum mt-0.5 text-[1.05rem] font-semibold leading-none" style={m.tone ? { color: `var(--${m.tone})` } : undefined}>
                {m.value}{m.unit ? <span className="ml-0.5 text-[0.66rem] font-normal text-[var(--fg-muted)]">{m.unit}</span> : null}
              </div>
            </div>
          ))}
        </div>

        {/* 추세 */}
        {spec.trend ? (
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
            <div className="mb-1 flex items-center gap-1.5 text-[0.78rem] font-semibold"><Icon name="bar-chart-3" size={13} className="text-[var(--fg-muted)]" />{spec.trend.label}<span className="font-normal text-[var(--fg-subtle)]">최근</span></div>
            <MiniTrend data={spec.trend.data} />
          </div>
        ) : null}

        {/* 세부 정보 */}
        <div className="divide-y divide-[var(--border)] overflow-hidden rounded-xl border border-[var(--border)]">
          {spec.rows.map((r) => (
            <div key={r.label} className="flex items-center justify-between gap-3 px-3 py-2 text-[0.83rem]">
              <span className="shrink-0 text-[var(--fg-subtle)]">{r.label}</span>
              <span className={`min-w-0 truncate text-right ${r.strong ? 'font-semibold' : 'font-medium'}`} style={r.tone ? { color: `var(--${r.tone})` } : undefined}>{r.value}</span>
            </div>
          ))}
        </div>

        {/* 최근 이력 */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
          <div className="mb-2 flex items-center gap-1.5 text-[0.78rem] font-semibold"><Icon name="clock" size={13} className="text-[var(--fg-muted)]" />최근 이력</div>
          <ul className="grid gap-0.5">
            {spec.history.map((h, i) => {
              const last = i === spec.history.length - 1;
              return (
                <li key={i} className="flex gap-2.5">
                  <div className="flex flex-col items-center">
                    <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${i === 0 ? 'bg-[var(--accent)]' : 'bg-[var(--fg-subtle)]'}`} />
                    {!last ? <span className="w-px flex-1 bg-[var(--border)]" /> : null}
                  </div>
                  <div className="pb-2 text-[0.8rem]">
                    <span className="tnum mr-2 text-[var(--fg-subtle)]">{h.time}</span>
                    <span className={i === 0 ? 'font-medium' : ''}>{h.label}</span>
                    {h.by ? <span className="ml-1.5 text-[0.72rem] text-[var(--fg-subtle)]">{h.by}</span> : null}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        {/* 바로 조치 */}
        <div className="grid grid-cols-2 gap-2">
          {quick.map((q) => (
            <button
              key={q.label}
              onClick={q.run}
              style={q.accent ? { background: 'var(--accent)', color: 'var(--accent-fg)' } : undefined}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-[0.8rem] font-medium ${q.accent ? '' : 'border border-[var(--border)] hover:bg-[var(--surface-2)]'}`}
            >
              <Icon name={q.icon} size={14} />{q.label}
            </button>
          ))}
        </div>

        {spec.note ? (
          <p className="flex items-start gap-1.5 break-keep text-[0.74rem] text-[var(--fg-subtle)]">
            <Icon name="info" size={13} className="mt-0.5 shrink-0" />{spec.note}
          </p>
        ) : null}
      </div>
    </Modal>
  );
}
