/**
 * ============================================================================
 * 파일: src/modules/environment/components/SensorTable.tsx
 * 목적: 센서·데이터 품질 상태 표 (전폭)
 * 설명: 환경 센서별 측정 항목·현재값·마지막 수신·수신 주기·품질 코드·교정 유효기간·
 *       상태(정상/수신 지연/수신 중단/값 고정/범위 초과/센서 오염 의심/교정 만료/
 *       보정 중)를 보여준다. 데이터 품질 경고 문구(예: "SOx 센서 8분간 동일값
 *       유지")를 상단 배너로 요약한다. 카드 안에 상태 필터를 둔다.
 * 주요 export: SensorTable, sensorColumns
 * ============================================================================
 */
import { useMemo, useState } from 'react';
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { Modal } from '@/shared/ui/Modal';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { StatusPill } from '@/shared/ui/StatusPill';
import { Icon } from '@/shared/ui/Icon';
import { useEnvStore } from '../store';
import { METRIC, SENSOR_STATUS, sensorQuality, type Sensor, type SensorState } from '../mock';
import { MetricBadge } from './bits';

const PAGE_SIZE = 6;

export const sensorColumns: Column<Sensor>[] = [
  { header: '센서명', cell: (r) => <span className="whitespace-nowrap font-medium">{r.name}</span> },
  { header: '측정 항목', cell: (r) => <MetricBadge item={r.item} size={13} /> },
  { header: '현재값', cell: (r) => <span className="tnum whitespace-nowrap font-semibold">{r.value}<span className="ml-0.5 text-[0.72rem] font-normal text-[var(--fg-muted)]">{METRIC[r.item].unit}</span></span> },
  {
    header: '마지막 수신',
    cell: (r) => {
      const q = sensorQuality(r.status);
      return <span className="tnum whitespace-nowrap text-[0.8rem]" style={{ color: q === 'bad' ? 'var(--red)' : q === 'delay' ? 'var(--amber)' : 'var(--fg-muted)' }}>{r.lastRecv}</span>;
    },
  },
  { header: '수신 주기', cell: (r) => <span className="tnum whitespace-nowrap text-[var(--fg-muted)]">{r.interval}</span> },
  { header: '품질 코드', cell: (r) => <span className="tnum whitespace-nowrap text-[var(--fg-muted)]">{r.qualityCode}</span> },
  {
    header: '교정 유효기간',
    cell: (r) => <span className="tnum whitespace-nowrap text-[0.8rem]" style={{ color: r.status === 'calExpired' ? 'var(--amber)' : 'var(--fg-muted)' }}>{r.calValid}</span>,
  },
  { header: '상태', cell: (r) => <StatusPill tone={SENSOR_STATUS[r.status].tone as never}>{SENSOR_STATUS[r.status].label}</StatusPill> },
];

export function SensorTable() {
  const sensors = useEnvStore((s) => s.data.sensors);
  const openSensor = useEnvStore((s) => s.openSensor);
  const [status, setStatus] = useState<'all' | SensorState>('all');
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => (status === 'all' ? sensors : sensors.filter((s) => s.status === status)), [sensors, status]);
  const notes = useMemo(() => sensors.filter((s) => s.note).map((s) => s.note as string), [sensors]);
  const bad = sensors.filter((s) => sensorQuality(s.status) !== 'ok').length;

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pages - 1);
  const rows = filtered.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);

  const sel = 'h-8 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 text-[0.78rem] font-medium focus:outline-none';

  return (
    <Card className="flex flex-col">
      <CardHeader
        title={<span className="flex items-center gap-2"><Icon name="database" size={16} className="text-[var(--fg-muted)]" />센서·데이터 품질 상태<span className="tnum text-[0.78rem] font-normal text-[var(--fg-subtle)]">{sensors.length}개</span></span>}
        actions={
          <div className="flex items-center gap-1.5">
            {bad > 0 ? <span className="tnum text-[0.74rem] font-semibold text-[var(--amber)]">이상 {bad}개</span> : <span className="text-[0.74rem] text-[var(--green)]">전체 정상</span>}
            <select value={status} onChange={(e) => { setStatus(e.target.value as never); setPage(0); }} className={sel}>
              <option value="all">전체 상태</option>
              {Object.entries(SENSOR_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          </div>
        }
      />
      <CardBody className="flex flex-col gap-2 p-1">
        {notes.length > 0 ? (
          <div className="mx-1 flex flex-col gap-1 rounded-lg border border-[var(--amber)]/40 bg-[var(--amber-soft)] px-3 py-2 text-[0.78rem] font-medium">
            {notes.slice(0, 3).map((n, i) => (
              <span key={i} className="flex items-center gap-1.5"><Icon name="alert-triangle" size={13} className="shrink-0 text-[var(--amber)]" />{n}</span>
            ))}
          </div>
        ) : null}
        {filtered.length === 0 ? (
          <div className="grid place-items-center py-10 text-[0.86rem] text-[var(--fg-muted)]">표시할 센서가 없습니다.</div>
        ) : (
          <>
            <DataTable columns={sensorColumns} rows={rows} align="center" onRowClick={(r) => openSensor(r.id)} />
            {pages > 1 ? (
              <div className="mt-2 flex items-center justify-end gap-2 px-3 text-[0.78rem]">
                <button onClick={() => setPage(Math.max(0, safePage - 1))} disabled={safePage === 0} className="rounded-md border border-[var(--border)] px-2 py-1 disabled:opacity-40">이전</button>
                <span className="tnum text-[var(--fg-muted)]">{safePage + 1} / {pages}</span>
                <button onClick={() => setPage(Math.min(pages - 1, safePage + 1))} disabled={safePage >= pages - 1} className="rounded-md border border-[var(--border)] px-2 py-1 disabled:opacity-40">다음</button>
              </div>
            ) : null}
          </>
        )}
      </CardBody>
    </Card>
  );
}

/* ── 센서 상세 모달 ──────────────────────────────────────────────────────── */

function Stat({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2.5 text-center">
      <div className="text-[0.7rem] text-[var(--fg-subtle)]">{label}</div>
      <div className="tnum mt-0.5 text-[0.9rem] font-semibold" style={tone ? { color: `var(--${tone})` } : undefined}>{value}</div>
    </div>
  );
}

export function SensorModal() {
  const id = useEnvStore((s) => s.sensorModalId);
  const sensors = useEnvStore((s) => s.data.sensors);
  const measurements = useEnvStore((s) => s.data.measurements);
  const close = useEnvStore((s) => s.closeSensor);
  const openModal = useEnvStore((s) => s.openModal);

  const s = sensors.find((x) => x.id === id);
  if (!s) return null;
  const st = SENSOR_STATUS[s.status];
  const q = sensorQuality(s.status);
  const rel = measurements.filter((m) => m.item === s.item);

  return (
    <Modal
      open onClose={close} widthClass="w-[720px]"
      title={
        <span className="flex items-center gap-2">
          <Icon name="database" size={16} />
          {s.name}
          <MetricBadge item={s.item} size={13} />
          <StatusPill tone={st.tone as never}>{st.label}</StatusPill>
        </span>
      }
      footer={
        <>
          <button onClick={close} className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-[0.84rem] font-medium hover:bg-[var(--surface-2)]">닫기</button>
          <button onClick={() => { close(); openModal('workorder'); }} className="rounded-lg px-3.5 py-2 text-[0.84rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>센서 점검 지시</button>
        </>
      }
    >
      <div className="grid gap-4">
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          <Stat label="현재값" value={`${s.value} ${METRIC[s.item].unit}`} />
          <Stat label="마지막 수신" value={s.lastRecv} tone={q === 'bad' ? 'red' : q === 'delay' ? 'amber' : undefined} />
          <Stat label="수신 주기" value={s.interval} />
          <Stat label="품질 코드" value={s.qualityCode} />
          <Stat label="교정 유효기간" value={s.calValid} tone={s.status === 'calExpired' ? 'amber' : undefined} />
          <Stat label="측정 항목" value={METRIC[s.item].short} />
        </div>

        {s.note ? (
          <div className="flex items-center gap-2 rounded-lg border border-[var(--amber)]/40 bg-[var(--amber-soft)] px-3 py-2 text-[0.8rem] font-medium">
            <Icon name="alert-triangle" size={14} className="text-[var(--amber)]" />
            {s.note} — 데이터 품질 저하 시 해당 측정값의 신뢰도가 낮아질 수 있습니다.
          </div>
        ) : null}

        {/* 동일 측정 항목의 배출구 측정값 (센서 데이터가 영향을 주는 곳) */}
        <div>
          <div className="mb-1.5 text-[0.8rem] font-semibold">이 항목의 배출구 측정값 <span className="tnum font-normal text-[var(--fg-muted)]">{rel.length}개</span></div>
          {rel.length === 0 ? (
            <div className="rounded-lg bg-[var(--surface-2)] px-3 py-2 text-[0.8rem] text-[var(--fg-muted)]">연결된 배출구 측정값이 없습니다.</div>
          ) : (
            <div className="grid gap-1.5 sm:grid-cols-2">
              {rel.map((m) => (
                <div key={m.id} className="flex items-center justify-between rounded-lg border border-[var(--border)] px-3 py-2 text-[0.8rem]">
                  <span className="whitespace-nowrap">{m.point}</span>
                  <span className="tnum font-semibold">{m.value} {METRIC[m.item].unit}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
