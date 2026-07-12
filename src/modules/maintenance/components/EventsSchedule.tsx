/**
 * ============================================================================
 * 파일: src/modules/maintenance/components/EventsSchedule.tsx
 * 목적: 최근 예지 보전 알람 + 정비 우선순위 + 정비 일정
 * 설명:
 *   - 알람: 시계열/Vision 판정을 각각 표시해 최종 등급이 어떻게 결합됐는지 보여준다.
 *   - 우선순위: RUL 오름차순이 아니라 등급·중요도·영향도 종합 산정(P1~P4)이다.
 *   - 일정: 권장/확정 정비일 + 예상 작업 시간 + 설비 정지 필요 여부를 표시한다.
 * 주요 export: AlarmsSection, PrioritySection, Schedule
 * ============================================================================
 */
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { StatusPill } from '@/shared/ui/StatusPill';
import { useMaintStore } from '../store';
import { GRADE, ALARM_STATUS, SCHED_STATUS, PRIORITY_RANK, type Alarm, type PriorityItem, type ScheduleItem, type Grade } from '../mock';
import { MoreButton } from './AssetSection';

/** 카드에는 최대 6건만 노출하고, 그 이상은 "더 보기" 모달에서 페이지네이션한다. */
const CARD_ROWS = 6;

/** 채널 판정 셀 (시계열/Vision) */
function VerdictCell({ v }: { v: Grade | 'none' }) {
  if (v === 'none') return <span className="whitespace-nowrap text-[0.72rem] text-[var(--fg-subtle)]">미설치</span>;
  const g = GRADE[v];
  return <span className="tnum whitespace-nowrap text-[0.76rem] font-semibold" style={{ color: `var(--${g.tone})` }}>{g.label}</span>;
}

/* ── 최근 예지 보전 알람 ─────────────────────────────────────────────────── */

export const alarmColumns: Column<Alarm>[] = [
  { header: '발생 시각', cell: (r) => <span className="tnum whitespace-nowrap text-[var(--fg-muted)]">{r.time}</span> },
  {
    header: '설비 / 고장모드',
    cell: (r) => (
      <div className="whitespace-nowrap">
        <div className="font-medium">{r.asset}</div>
        <div className="text-[0.72rem] text-[var(--fg-subtle)]">{r.failureMode}</div>
      </div>
    ),
  },
  {
    header: '채널 판정 (TS / V)',
    cell: (r) => (
      <span className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap">
        <VerdictCell v={r.ts} /><span className="text-[var(--fg-subtle)]">/</span><VerdictCell v={r.vision} />
      </span>
    ),
  },
  { header: '최종 등급', cell: (r) => <StatusPill tone={GRADE[r.final].tone as never}>{`${GRADE[r.final].label} · ${GRADE[r.final].ko}`}</StatusPill> },
  { header: '처리 상태', cell: (r) => <StatusPill tone={ALARM_STATUS[r.status].tone as never}>{ALARM_STATUS[r.status].label}</StatusPill> },
  { header: '담당자', cell: (r) => <span className="whitespace-nowrap text-[var(--fg-muted)]">{r.assignee ?? '미지정'}</span> },
];

export function AlarmsSection() {
  const alarms = useMaintStore((s) => s.data.alarms);
  const assets = useMaintStore((s) => s.data.assets);
  const openAsset = useMaintStore((s) => s.openAsset);
  const openList = useMaintStore((s) => s.openList);

  const openByName = (name: string) => {
    const a = assets.find((x) => x.name === name);
    if (a) openAsset(a.id);
  };

  return (
    <Card className="flex h-full flex-col">
      <CardHeader
        title={<span className="flex items-center gap-2">최근 예지 보전 알람<span className="tnum text-[0.78rem] font-normal text-[var(--fg-subtle)]">{alarms.length}건</span></span>}
        actions={alarms.length > 0 ? <MoreButton onClick={() => openList('alarms')} /> : undefined}
      />
      <CardBody className="flex flex-1 flex-col p-1">
        {alarms.length === 0 ? (
          <div className="grid flex-1 place-items-center py-8 text-[0.86rem] text-[var(--fg-muted)]">알람이 없습니다.</div>
        ) : (
          <DataTable columns={alarmColumns} rows={alarms.slice(0, CARD_ROWS)} align="center" onRowClick={(r) => openByName(r.asset)} />
        )}
      </CardBody>
    </Card>
  );
}

/* ── 정비 우선순위 ───────────────────────────────────────────────────────── */

// 긴 텍스트(사유·영향·부품)는 줄바꿈을 허용해 표가 카드 폭을 넘지 않게 한다.
// 담당자는 표의 가장 뒤에 배치한다.
export const priorityColumns: Column<PriorityItem>[] = [
  { header: '우선순위', cell: (r) => <StatusPill tone={PRIORITY_RANK[r.rank].tone as never}>{PRIORITY_RANK[r.rank].label}</StatusPill> },
  {
    header: '설비 / 권장일',
    cell: (r) => (
      <div className="whitespace-nowrap">
        <div className="font-medium">{r.asset}</div>
        <div className="tnum text-[0.72rem] text-[var(--fg-subtle)]">권장 {r.recommended}</div>
      </div>
    ),
  },
  { header: '정비 권고 사유', className: 'min-w-[160px] max-w-[240px]', cell: (r) => <span className="text-[0.78rem] leading-tight">{r.reason}</span> },
  {
    header: '예상 영향 / 필요 부품', className: 'min-w-[150px] max-w-[220px]',
    cell: (r) => (
      <div className="text-[0.76rem] leading-tight">
        <div>{r.impact}</div>
        <div className="text-[var(--fg-subtle)]">부품: {r.parts}</div>
      </div>
    ),
  },
  { header: '작업 상태', cell: (r) => <StatusPill tone={SCHED_STATUS[r.status].tone as never}>{SCHED_STATUS[r.status].label}</StatusPill> },
  { header: '담당자', cell: (r) => <span className="whitespace-nowrap text-[var(--fg-muted)]">{r.assignee ?? '미지정'}</span> },
];

export function PrioritySection() {
  const priorities = useMaintStore((s) => s.data.priorities);
  const assets = useMaintStore((s) => s.data.assets);
  const openAsset = useMaintStore((s) => s.openAsset);
  const openList = useMaintStore((s) => s.openList);
  const openByName = (name: string) => {
    const a = assets.find((x) => x.name === name);
    if (a) openAsset(a.id);
  };
  return (
    <Card className="flex h-full flex-col">
      <CardHeader
        title={<span className="flex items-center gap-2">정비 우선순위<span className="tnum text-[0.78rem] font-normal text-[var(--fg-subtle)]">{priorities.length}건</span></span>}
        actions={
          <div className="flex items-center gap-3">
            <span className="hidden text-[0.72rem] text-[var(--fg-subtle)] sm:inline">등급·중요도·영향도 종합 산정</span>
            {priorities.length > 0 ? <MoreButton onClick={() => openList('priorities')} /> : null}
          </div>
        }
      />
      <CardBody className="flex-1 p-1">
        {priorities.length === 0 ? (
          <div className="grid h-full place-items-center py-8 text-[0.86rem] text-[var(--fg-muted)]">정비 우선순위 대상이 없습니다.</div>
        ) : (
          <DataTable columns={priorityColumns} rows={priorities.slice(0, CARD_ROWS)} align="center" onRowClick={(r) => openByName(r.asset)} />
        )}
      </CardBody>
    </Card>
  );
}

/* ── 정비 일정 ───────────────────────────────────────────────────────────── */

export const schedColumns: Column<ScheduleItem>[] = [
  { header: '설비', cell: (r) => <span className="whitespace-nowrap font-medium">{r.asset}</span> },
  {
    header: '정비일 (권장 / 확정)',
    cell: (r) => (
      <div className="whitespace-nowrap leading-tight">
        <div className="tnum text-[var(--fg-muted)]">권장 {r.recommended}</div>
        <div className="tnum">확정 {r.confirmed}</div>
      </div>
    ),
  },
  {
    header: '작업 유형 / 시간',
    cell: (r) => (
      <div className="whitespace-nowrap">
        <div>{r.workType}</div>
        <div className="tnum text-[0.72rem] text-[var(--fg-subtle)]">예상 {r.estHours}</div>
      </div>
    ),
  },
  { header: '설비 정지', cell: (r) => (r.stopRequired ? <StatusPill tone="red">정지 필요</StatusPill> : <span className="text-[0.76rem] text-[var(--fg-muted)]">무정지</span>) },
  { header: '상태', cell: (r) => <StatusPill tone={SCHED_STATUS[r.status].tone as never}>{SCHED_STATUS[r.status].label}</StatusPill> },
  { header: '담당자', cell: (r) => <span className="whitespace-nowrap text-[var(--fg-muted)]">{r.assignee ?? '미지정'}</span> },
];

export function Schedule() {
  const schedule = useMaintStore((s) => s.data.schedule);
  const openList = useMaintStore((s) => s.openList);

  return (
    <Card className="flex h-full flex-col">
      <CardHeader
        title={<span className="flex items-center gap-2">정비 일정<span className="tnum text-[0.78rem] font-normal text-[var(--fg-subtle)]">{schedule.length}건</span></span>}
        actions={<MoreButton onClick={() => openList('schedule')} />}
      />
      <CardBody className="flex flex-1 flex-col p-1">
        {schedule.length === 0 ? (
          <div className="grid flex-1 place-items-center text-[0.86rem] text-[var(--fg-muted)]">등록된 정비 일정이 없습니다.</div>
        ) : (
          <DataTable columns={schedColumns} rows={schedule.slice(0, CARD_ROWS)} align="center" />
        )}
      </CardBody>
    </Card>
  );
}
