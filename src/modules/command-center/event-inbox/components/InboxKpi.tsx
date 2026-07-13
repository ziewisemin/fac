/**
 * ============================================================================
 * 파일: src/modules/command-center/event-inbox/components/InboxKpi.tsx
 * 목적: 이벤트 인박스 KPI 요약 스트립
 * 설명: 미확인·미배정·High 위험·SLA 임박/초과·오늘 처리율을 카드로 보여준다.
 *       카드를 클릭하면 대응하는 목록 필터 프리셋이 적용(토글)된다. 숫자는 모두
 *       store의 파생 KPI(deriveKpi)에서 오므로 목록과 정합이 유지된다.
 * 주요 export: InboxKpi
 * ============================================================================
 */
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { useInboxStore, type KpiCard } from '../store';

interface CardDef {
  key: Exclude<KpiCard, null>;
  label: string;
  icon: string;
  tone: string;
  value: (k: ReturnType<typeof useInboxStore.getState>['data']['kpi']) => number;
  unit: string;
  sub?: (k: ReturnType<typeof useInboxStore.getState>['data']['kpi']) => string;
}

const CARDS: CardDef[] = [
  { key: 'unseen', label: '확인 대기', icon: 'inbox', tone: 'red', value: (k) => k.unseen, unit: '건', sub: (k) => `열린 ${k.open}건 중` },
  { key: 'unassigned', label: '미배정', icon: 'user-x', tone: 'amber', value: (k) => k.unassigned, unit: '건', sub: () => '담당자 없음' },
  { key: 'high', label: 'High 위험', icon: 'flame', tone: 'red', value: (k) => k.high, unit: '건', sub: () => '즉시 대응' },
  { key: 'sla', label: 'SLA 임박·초과', icon: 'timer', tone: 'violet', value: (k) => k.slaRisk, unit: '건', sub: () => '응답 기한' },
];

export function InboxKpi() {
  const kpi = useInboxStore((s) => s.data.kpi);
  const kpiCard = useInboxStore((s) => s.kpiCard);
  const setKpiCard = useInboxStore((s) => s.setKpiCard);

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
      {CARDS.map((c) => {
        const active = kpiCard === c.key;
        return (
          <button
            key={c.key}
            type="button"
            onClick={() => setKpiCard(c.key)}
            className={cn(
              'flex flex-col items-center gap-1 rounded-xl border p-3 text-center transition-all',
              active
                ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                : 'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)]',
            )}
          >
            <span className="flex items-center gap-1.5 text-[0.74rem] font-medium text-[var(--fg-muted)]">
              <span className="grid h-5 w-5 place-items-center rounded-md" style={{ background: `var(--${c.tone}-soft)`, color: `var(--${c.tone})` }}>
                <Icon name={c.icon} size={12} />
              </span>
              {c.label}
            </span>
            <span className="tnum text-[1.6rem] font-semibold leading-none" style={{ color: `var(--${c.tone})` }}>
              {c.value(kpi)}
              <span className="ml-0.5 text-[0.72rem] font-normal text-[var(--fg-muted)]">{c.unit}</span>
            </span>
            {c.sub ? <span className="text-[0.68rem] text-[var(--fg-subtle)]">{c.sub(kpi)}</span> : null}
          </button>
        );
      })}

      {/* 오늘 처리율 (필터 없음, 참고 지표) */}
      <div className="flex flex-col items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-center">
        <span className="flex items-center gap-1.5 text-[0.74rem] font-medium text-[var(--fg-muted)]">
          <span className="grid h-5 w-5 place-items-center rounded-md" style={{ background: 'var(--green-soft)', color: 'var(--green)' }}>
            <Icon name="check-check" size={12} />
          </span>
          오늘 처리율
        </span>
        <span className="tnum text-[1.6rem] font-semibold leading-none text-[var(--green)]">
          {kpi.handledPct}
          <span className="ml-0.5 text-[0.72rem] font-normal text-[var(--fg-muted)]">%</span>
        </span>
        <span className="text-[0.68rem] text-[var(--fg-subtle)]">완료·기각 기준</span>
      </div>
    </div>
  );
}
