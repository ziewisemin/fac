/**
 * ============================================================================
 * 파일: src/modules/reports/report-mgmt/components/ReportKpi.tsx
 * 목적: 보고서 관리 핵심 현황 카드 6종
 * 설명: 이번 주 생성·검토 대기·예약·생성 실패·배포 완료·템플릿을 카드로 보여준다.
 *       각 카드는 하위 분해(생성 완료/중, 담당자/승인 대기 등)를 함께 표기하고,
 *       클릭 시 대응하는 목록 필터/탭 프리셋을 적용(토글)한다. 숫자는 store 파생
 *       KPI에서 오므로 목록과 정합이 유지된다.
 * 주요 export: ReportKpi
 * ============================================================================
 */
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { useReportStore, type KpiCard } from '../store';
import type { ReportKpi as Kpi } from '../mock';

interface Card {
  key: KpiCard;
  label: string;
  icon: string;
  tone: string;
  value: (k: Kpi) => number;
  unit: string;
  sub: (k: Kpi) => string;
}

const CARDS: Card[] = [
  { key: 'weekGen', label: '이번 주 생성', icon: 'file-bar-chart', tone: 'green', value: (k) => k.weekGenerated, unit: '건', sub: (k) => `생성 완료 ${k.weekGenerated} · 생성 중 ${k.weekGenerating}` },
  { key: 'reviewWait', label: '검토 대기', icon: 'eye', tone: 'amber', value: (k) => k.reviewWait + k.approvalWait, unit: '건', sub: (k) => `담당자 ${k.reviewWait} · 승인 ${k.approvalWait}` },
  { key: 'scheduled', label: '예약 보고서', icon: 'calendar-clock', tone: 'blue', value: (k) => k.scheduledWeek, unit: '건', sub: (k) => `오늘 ${k.scheduledToday} · 이번 주 ${k.scheduledWeek}` },
  { key: 'failed', label: '생성 실패', icon: 'alert-octagon', tone: 'red', value: (k) => k.failed, unit: '건', sub: (k) => `재시도 가능 ${k.retriable} · 데이터 부족 ${k.failed - k.retriable}` },
  { key: 'deployed', label: '배포 완료', icon: 'send', tone: 'green', value: (k) => k.deployed, unit: '건', sub: () => '메일·다운로드·시스템' },
  { key: null, label: '템플릿', icon: 'layers', tone: 'violet', value: (k) => k.templatesActive, unit: '개', sub: (k) => `활성 ${k.templatesActive} · 사용자 정의 ${k.templatesCustom}` },
];

export function ReportKpi() {
  const kpi = useReportStore((s) => s.data.kpi);
  const kpiCard = useReportStore((s) => s.kpiCard);
  const setKpiCard = useReportStore((s) => s.setKpiCard);
  const setPageTab = useReportStore((s) => s.setPageTab);

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
      {CARDS.map((c) => {
        const active = c.key !== null && kpiCard === c.key;
        const isTemplate = c.key === null;
        return (
          <button
            key={c.label}
            type="button"
            onClick={() => (isTemplate ? setPageTab('template') : setKpiCard(c.key))}
            className={cn(
              'flex flex-col gap-1 rounded-xl border p-3 text-left transition-all',
              active ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : 'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)]',
            )}
          >
            <span className="flex items-center gap-1.5 text-[0.74rem] font-medium text-[var(--fg-muted)]">
              <span className="grid h-5 w-5 place-items-center rounded-md" style={{ background: `var(--${c.tone}-soft)`, color: `var(--${c.tone})` }}><Icon name={c.icon} size={12} /></span>
              {c.label}
            </span>
            <span className="tnum text-[1.5rem] font-semibold leading-none" style={{ color: `var(--${c.tone})` }}>
              {c.value(kpi)}<span className="ml-0.5 text-[0.72rem] font-normal text-[var(--fg-muted)]">{c.unit}</span>
            </span>
            <span className="truncate text-[0.68rem] text-[var(--fg-subtle)]" title={c.sub(kpi)}>{c.sub(kpi)}</span>
          </button>
        );
      })}
    </div>
  );
}
