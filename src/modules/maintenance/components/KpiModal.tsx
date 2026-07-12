/**
 * ============================================================================
 * 파일: src/modules/maintenance/components/KpiModal.tsx
 * 목적: KPI 카드 클릭 시 열리는 상세 목록 모달
 * 설명: 긴급 알람 / 30일 이내 정비 대상 / RUL 관리(일 단위·구간 구분) /
 *       Health 저하 / Vision 이상 감지 / 데이터 품질(TAG 상세 + 상태 합계).
 *       설비 행 클릭 시 상세 드로어로 이어진다.
 * 주요 export: KpiModal, assetCols
 * ============================================================================
 */
import type { ReactNode } from 'react';
import { Modal } from '@/shared/ui/Modal';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { StatusPill } from '@/shared/ui/StatusPill';
import { HealthBar } from '@/shared/ui/HealthBar';
import { useMaintStore } from '../store';
import {
  GRADE, MONITOR_MODE, MAINT_STATUS, TAG_STATUS, anomalyBand, rulLabel, rulTone,
  type Asset, type TagStatus, type VisionFeed,
} from '../mock';
import { alarmColumns } from './EventsSchedule';

const TITLES: Record<string, string> = {
  critical: '긴급 알람 (CRITICAL)',
  maint30: '30일 이내 정비 대상 설비',
  rulManaged: 'RUL 관리 대상 설비',
  healthLow: 'Health 저하 설비',
  visionDetect: 'Vision 이상 감지 영상',
  dataTags: '데이터 수집·품질 상태',
};

/* ── 컬럼 정의 (드릴다운 모달 공유용 축약판) ────────────────────────────── */
export const assetCols: Column<Asset>[] = [
  {
    header: '설비',
    cell: (r) => (
      <div className="whitespace-nowrap">
        <div className="font-medium">{r.name}</div>
        <div className="tnum text-[0.72rem] text-[var(--fg-subtle)]">{r.code} · {r.process}</div>
      </div>
    ),
  },
  { header: '알람 등급', cell: (r) => <StatusPill tone={GRADE[r.grade].tone as never}>{r.grade === 'normal' ? '정상' : GRADE[r.grade].label}</StatusPill> },
  { header: '감시 방식', cell: (r) => <StatusPill tone={MONITOR_MODE[r.monitorMode].tone as never}>{MONITOR_MODE[r.monitorMode].label}</StatusPill> },
  { header: 'Health', cell: (r) => <HealthBar value={r.health} /> },
  {
    header: '이상 점수',
    cell: (r) => {
      const b = anomalyBand(r.anomalyScore);
      return <span className="tnum whitespace-nowrap font-semibold" style={{ color: `var(--${b.tone})` }}>{r.anomalyScore}</span>;
    },
  },
  {
    header: 'RUL / 위험 구간',
    cell: (r) => {
      const t = rulTone(r.rul);
      return <span className="tnum whitespace-nowrap font-medium" style={{ color: t === 'neutral' ? 'var(--fg-muted)' : `var(--${t})` }}>{rulLabel(r.rul)}</span>;
    },
  },
  { header: '정비 상태', cell: (r) => <StatusPill tone={MAINT_STATUS[r.maintStatus].tone as never}>{MAINT_STATUS[r.maintStatus].label}</StatusPill> },
  { header: '담당자', cell: (r) => <span className="whitespace-nowrap text-[var(--fg-muted)]">{r.assignee ?? '미지정'}</span> },
];

const tagCols: Column<TagStatus>[] = [
  { header: 'TAG', cell: (r) => <span className="tnum whitespace-nowrap font-medium">{r.tag}</span> },
  { header: '설비', cell: (r) => <span className="whitespace-nowrap">{r.asset}</span> },
  { header: '데이터', cell: (r) => <span className="whitespace-nowrap text-[var(--fg-muted)]">{r.dataType}</span> },
  { header: '값', cell: (r) => <span className="tnum whitespace-nowrap">{r.value} {r.unit}</span> },
  { header: '주기', cell: (r) => <span className="tnum whitespace-nowrap text-[var(--fg-muted)]">{r.cycle}</span> },
  { header: '마지막 수신', cell: (r) => <span className="tnum whitespace-nowrap text-[var(--fg-muted)]">{r.lastRecv}</span> },
  { header: '품질 코드', cell: (r) => <span className="tnum whitespace-nowrap">{r.qualityCode}</span> },
  { header: '상태', cell: (r) => <StatusPill tone={TAG_STATUS[r.status].tone as never}>{TAG_STATUS[r.status].label}</StatusPill> },
];

/* ── Vision 이상 감지 피드 컬럼 (KPI 'visionDetect' 모달) ────────────────── */
const feedCols: Column<VisionFeed>[] = [
  {
    header: '카메라 / 위치',
    cell: (r) => (
      <div className="whitespace-nowrap text-left">
        <div className="tnum font-medium">{r.camera}</div>
        <div className="text-[0.72rem] text-[var(--fg-subtle)]">{r.location}</div>
      </div>
    ),
  },
  { header: '감지 유형', cell: (r) => <span className="whitespace-nowrap font-medium">{r.detectType ?? '—'}</span> },
  { header: '판정', cell: (r) => <StatusPill tone={GRADE[r.verdict].tone as never}>{GRADE[r.verdict].label}</StatusPill> },
  { header: '신뢰도', cell: (r) => <span className="tnum whitespace-nowrap font-semibold">{r.confidence}%</span> },
  { header: '마지막 프레임', cell: (r) => <span className="tnum whitespace-nowrap text-[var(--fg-muted)]">{r.lastFrame}</span> },
  { header: '연결 설비', cell: (r) => <span className="whitespace-nowrap text-[var(--fg-muted)]">{r.assetId ? '상세 보기 →' : '—'}</span> },
];

/** RUL 일 수 헬퍼 (30일 이내 판정) */
function rulDays(a: Asset): number | null {
  if (a.rul.state === 'days' && a.rul.days != null) return a.rul.days;
  if (a.rul.state === 'band') return a.rul.band === '7일 이내' ? 7 : a.rul.band === '7~30일' ? 30 : 90;
  return null;
}

export function KpiModal() {
  const kpiFilter = useMaintStore((s) => s.kpiFilter);
  const setKpiFilter = useMaintStore((s) => s.setKpiFilter);
  const assets = useMaintStore((s) => s.data.assets);
  const alarms = useMaintStore((s) => s.data.alarms);
  const tags = useMaintStore((s) => s.data.tags);
  const feeds = useMaintStore((s) => s.data.visionFeeds);
  const visionAiDown = useMaintStore((s) => s.data.visionAiDown);
  const dataTags = useMaintStore((s) => s.data.kpi.dataTags);
  const openAsset = useMaintStore((s) => s.openAsset);

  if (!kpiFilter) return null;
  const close = () => setKpiFilter(null);
  const toDrawer = (id: string) => { setKpiFilter(null); openAsset(id); };
  const openByName = (name: string) => {
    const a = assets.find((x) => x.name === name);
    if (a) toDrawer(a.id);
  };

  let body: ReactNode;
  let count = 0;

  if (kpiFilter === 'critical') {
    const rows = alarms.filter((a) => a.final === 'critical');
    count = rows.length;
    body = rows.length ? <DataTable columns={alarmColumns} rows={rows} align="center" onRowClick={(r) => openByName(r.asset)} /> : <Empty text="CRITICAL 알람이 없습니다." />;
  } else if (kpiFilter === 'dataTags') {
    const bad = tags.filter((t) => t.status !== 'ok');
    count = bad.length;
    const sums: [string, number, string][] = [
      ['정상', dataTags.normal, 'green'], ['지연', dataTags.delay, 'amber'], ['수신 중단', dataTags.stopped, 'red'],
      ['값 고정', dataTags.fixed, 'amber'], ['범위 초과', dataTags.outOfRange, 'red'], ['보간 중', dataTags.interpolated, 'blue'], ['품질 불량', dataTags.badQuality, 'red'],
    ];
    body = (
      <div className="grid gap-3">
        {/* 상태 합계 */}
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
          {sums.map(([label, val, tone]) => (
            <div key={label} className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2 text-center">
              <div className="text-[0.68rem] text-[var(--fg-subtle)]">{label}</div>
              <div className="tnum text-[0.95rem] font-semibold" style={{ color: `var(--${tone})` }}>{val.toLocaleString()}</div>
            </div>
          ))}
        </div>
        <div>
          <div className="mb-1 text-[0.78rem] font-semibold">비정상 TAG 상세</div>
          {bad.length ? <div className="-mx-1"><DataTable columns={tagCols} rows={bad} align="center" /></div> : <Empty text="비정상 TAG가 없습니다." />}
        </div>
        <div className="text-[0.7rem] text-[var(--fg-subtle)]">데이터 품질이 낮은 설비는 Health·이상 점수·RUL 신뢰도가 함께 낮아질 수 있습니다.</div>
      </div>
    );
  } else if (kpiFilter === 'visionDetect') {
    // Vision 이상 감지: 감지 유형이 있고 정상이 아닌 실시간 피드 (KPI 파생 기준과 동일)
    const rows = visionAiDown ? [] : feeds.filter((f) => f.status === 'ok' && f.detectType && f.verdict !== 'normal');
    count = rows.length;
    body = rows.length
      ? <div className="-mx-1"><DataTable columns={feedCols} rows={rows} align="center" onRowClick={(r) => r.assetId && toDrawer(r.assetId)} /></div>
      : <Empty text="Vision 이상 감지가 없습니다." />;
  } else {
    const rows =
      kpiFilter === 'maint30'
        ? assets.filter((a) => { const d = rulDays(a); return (d != null && d <= 30) || a.maintStatus === 'immediate'; }).slice().sort((a, b) => (rulDays(a) ?? 999) - (rulDays(b) ?? 999))
        : kpiFilter === 'rulManaged'
        ? assets.filter((a) => a.rul.state === 'days' || a.rul.state === 'band').slice().sort((a, b) => (rulDays(a) ?? 999) - (rulDays(b) ?? 999))
        : assets.filter((a) => a.health < 60).slice().sort((a, b) => a.health - b.health); // healthLow
    count = rows.length;
    body = rows.length ? <div className="-mx-1"><DataTable columns={assetCols} rows={rows} align="center" onRowClick={(r) => toDrawer(r.id)} /></div> : <Empty text="해당 설비가 없습니다." />;
  }

  return (
    <Modal open onClose={close} widthClass="w-[920px]" title={
      <span className="flex items-center gap-2">
        {TITLES[kpiFilter]}
        <span className="tnum rounded-md bg-[var(--surface-2)] px-1.5 py-0.5 text-[0.74rem] font-semibold text-[var(--fg-muted)]">{count}건</span>
      </span>
    }>
      {body}
    </Modal>
  );
}

function Empty({ text }: { text: string }) {
  return <div className="py-10 text-center text-[0.88rem] text-[var(--fg-muted)]">{text}</div>;
}
