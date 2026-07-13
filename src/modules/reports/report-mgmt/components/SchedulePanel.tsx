/**
 * ============================================================================
 * 파일: src/modules/reports/report-mgmt/components/SchedulePanel.tsx
 * 목적: 정기 생성 일정 + 템플릿 관리 (페이지 탭)
 * 설명: 정기 자동 생성 일정(주기·다음 생성·데이터 마감·검토/승인·배포)을 목록으로,
 *       템플릿(유형·포함 섹션·기본 수신자·활성/사용자 정의·사용 횟수)을 카드로 보여준다.
 * 주요 export: ScheduleSection, TemplateSection
 * ============================================================================
 */
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { useReportStore } from '../store';
import { CYCLE, type Schedule, type Template } from '../mock';
import { TypeBadge } from './bits';

const SCH_STATE: Record<Schedule['state'], { label: string; tone: string; icon: string }> = {
  today: { label: '오늘 예정', tone: 'blue', icon: 'calendar-clock' },
  soon: { label: '이번 주', tone: 'amber', icon: 'clock' },
  scheduled: { label: '예약', tone: 'neutral', icon: 'calendar' },
  paused: { label: '일시 중지', tone: 'neutral', icon: 'pause' },
};

export function ScheduleSection() {
  const schedules = useReportStore((s) => s.data.schedules);

  const columns: Column<Schedule>[] = [
    { header: '보고서', cell: (r) => <span className="max-w-[200px] truncate font-medium" title={r.reportName}>{r.reportName}</span> },
    { header: '유형', cell: (r) => <TypeBadge type={r.type} /> },
    { header: '주기', cell: (r) => <span className="whitespace-nowrap text-[var(--fg-muted)]">{CYCLE[r.cycle]}</span> },
    { header: '다음 생성', cell: (r) => <span className="tnum whitespace-nowrap">{r.nextAt}</span> },
    { header: '데이터 마감', cell: (r) => <span className="tnum whitespace-nowrap text-[0.78rem] text-[var(--fg-subtle)]">{r.dataDeadline}</span> },
    { header: '검토자 / 승인자', cell: (r) => <span className="whitespace-nowrap text-[0.78rem] text-[var(--fg-muted)]">{r.reviewer ?? '—'} / {r.approver ?? '—'}</span> },
    { header: '배포 시각', cell: (r) => <span className="tnum whitespace-nowrap text-[0.78rem] text-[var(--fg-subtle)]">{r.deployAt}</span> },
    { header: '상태', right: true, cell: (r) => {
      const m = SCH_STATE[r.state];
      return <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[0.72rem] font-medium" style={{ background: m.tone === 'neutral' ? 'var(--surface-2)' : `var(--${m.tone}-soft)`, color: m.tone === 'neutral' ? 'var(--fg-muted)' : `var(--${m.tone})` }}><Icon name={m.icon} size={11} />{m.label}</span>;
    } },
  ];

  if (schedules.length === 0) {
    return <Empty icon="calendar-clock" text="예정된 정기 생성 일정이 없습니다." />;
  }
  return <DataTable columns={columns} rows={schedules} pageSize={8} />;
}

export function TemplateSection() {
  const templates = useReportStore((s) => s.data.templates);
  const notify = useReportStore((s) => s.notify);
  if (templates.length === 0) return <Empty icon="layers" text="템플릿이 없습니다." />;
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {templates.map((t) => (
        <TemplateCard key={t.id} t={t} onEdit={() => notify('템플릿 편집은 시스템 관리자 권한이 필요합니다. (Mock)')} />
      ))}
    </div>
  );
}

function TemplateCard({ t, onEdit }: { t: Template; onEdit: () => void }) {
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate font-semibold" title={t.name}>{t.name}</div>
          <div className="mt-0.5"><TypeBadge type={t.type} /></div>
        </div>
        <span className={cn('inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[0.68rem] font-semibold', t.active ? 'bg-[var(--green-soft)] text-[var(--green)]' : 'bg-[var(--surface-2)] text-[var(--fg-muted)]')}>
          <Icon name={t.active ? 'check-circle' : 'pause'} size={10} />{t.active ? '활성' : '비활성'}
        </span>
      </div>
      <div className="flex flex-wrap gap-1">
        {t.sections.slice(0, 4).map((s) => <span key={s} className="rounded bg-[var(--surface-2)] px-1.5 py-0.5 text-[0.68rem] text-[var(--fg-muted)]">{s}</span>)}
        {t.sections.length > 4 ? <span className="rounded bg-[var(--surface-2)] px-1.5 py-0.5 text-[0.68rem] text-[var(--fg-subtle)]">+{t.sections.length - 4}</span> : null}
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[0.72rem] text-[var(--fg-subtle)]">
        <span>기본 기간 <span className="font-medium text-[var(--fg-muted)]">{t.defaultPeriod}</span></span>
        <span>사용 <span className="tnum font-medium text-[var(--fg-muted)]">{t.usedCount}회</span></span>
        <span className="col-span-2 truncate">기본 수신자 <span className="font-medium text-[var(--fg-muted)]">{t.defaultRecipients}</span></span>
      </div>
      <div className="mt-auto flex items-center justify-between border-t border-[var(--border)] pt-2">
        <span className="text-[0.68rem] text-[var(--fg-subtle)]">수정 {t.updatedAt}{t.custom ? ' · 사용자 정의' : ''}</span>
        <button onClick={onEdit} className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] px-2 py-1 text-[0.72rem] font-medium hover:bg-[var(--surface-2)]"><Icon name="pencil" size={11} />편집</button>
      </div>
    </div>
  );
}

function Empty({ icon, text }: { icon: string; text: string }) {
  return (
    <div className="grid place-items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] py-12 text-center">
      <Icon name={icon} size={24} className="text-[var(--fg-subtle)]" />
      <div className="text-[0.86rem] font-medium">{text}</div>
    </div>
  );
}
