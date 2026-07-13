/**
 * ============================================================================
 * 파일: src/modules/reports/carbon-mrv/components/DisclosurePanel.tsx
 * 목적: 공시 준비 현황 + 활동 성과(보조 지표)
 * 설명: 공시 준비 항목의 진행률·완료/미완료·담당자·예정일을 보여준다(미완료 항목을
 *       명확히 표시). 활동 성과는 탄소 감축량과 별개의 보조 지표(자원화율·처분율·SRF
 *       생산량 등)를 표기하고 각 지표가 연결된 감축 활동을 함께 보여준다.
 * 주요 export: DisclosurePanel, PerformancePanel
 * ============================================================================
 */
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { Icon } from '@/shared/ui/Icon';
import { useMrvStore } from '../store';

export function DisclosurePanel() {
  const disclosure = useMrvStore((s) => s.data.disclosure);
  const done = disclosure.filter((d) => d.done).length;
  const pct = disclosure.length ? Math.round((done / disclosure.length) * 100) : 0;

  return (
    <Card>
      <CardHeader title={<span className="flex items-center gap-2"><Icon name="file-bar-chart" size={16} className="text-[var(--fg-muted)]" />공시 준비</span>}
        actions={<span className="tnum text-[0.8rem] font-semibold" style={{ color: pct >= 90 ? 'var(--green)' : 'var(--amber)' }}>{pct}%</span>} />
      <CardBody className="grid gap-3">
        <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-2)]">
          <span className="block h-full rounded-full" style={{ width: `${pct}%`, background: pct >= 90 ? 'var(--green)' : 'var(--amber)' }} />
        </div>
        {disclosure.length > 0 ? (
          <ul className="grid gap-1">
            {disclosure.map((d) => (
              <li key={d.label} className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-[0.8rem]">
                <span className="flex items-center gap-2">
                  <Icon name={d.done ? 'check-circle' : 'clock'} size={14} style={{ color: d.done ? 'var(--green)' : 'var(--amber)' }} />
                  <span className={d.done ? 'text-[var(--fg-muted)] line-through' : 'font-medium'}>{d.label}</span>
                </span>
                <span className="flex items-center gap-2 text-[0.72rem] text-[var(--fg-subtle)]">{d.owner}<span className="tnum">· {d.dueAt}</span></span>
              </li>
            ))}
          </ul>
        ) : <Empty text="공시 대상이 없습니다." />}
        <p className="flex items-center gap-1.5 text-[0.72rem] text-[var(--fg-subtle)]"><Icon name="info" size={12} />미완료 항목이 모두 완료되어야 공시에 사용할 수 있습니다.</p>
      </CardBody>
    </Card>
  );
}

export function PerformancePanel() {
  const performance = useMrvStore((s) => s.data.performance);
  return (
    <Card>
      <CardHeader title={<span className="flex items-center gap-2"><Icon name="bar-chart-3" size={16} className="text-[var(--fg-muted)]" />활동 성과<span className="text-[0.76rem] font-normal text-[var(--fg-subtle)]">감축량과 별개의 보조 지표</span></span>} />
      <CardBody>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
          {performance.map((p) => (
            <div key={p.label} className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
              <div className="text-[0.72rem] text-[var(--fg-subtle)]">{p.label}</div>
              <div className="tnum mt-0.5 text-[1.05rem] font-semibold leading-none">{p.value}<span className="ml-0.5 text-[0.68rem] font-normal text-[var(--fg-muted)]">{p.unit}</span></div>
              <div className="mt-1 flex items-center gap-1 text-[0.66rem] text-[var(--fg-subtle)]"><Icon name="link" size={10} />{p.linkedActivity}</div>
            </div>
          ))}
        </div>
      </CardBody>
    </Card>
  );
}

function Empty({ text }: { text: string }) {
  return <div className="grid place-items-center py-6 text-center text-[0.84rem] text-[var(--fg-muted)]">{text}</div>;
}
