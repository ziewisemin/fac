/**
 * ============================================================================
 * 파일: src/modules/workflow/rules/components/RuleList.tsx
 * 목적: 자동화 규칙 목록 + 필터 + 충돌 경고
 * 설명: 규칙명·도메인·트리거·주요 조건·실행 액션·승인 수준·우선순위·상태·최근 실행·
 *       결과·실행 횟수·담당자를 표로 보여준다. 활성 토글·복제·편집을 인라인 제공하고,
 *       규칙 충돌이 감지되면 상단에 경고 배너를 띄운다.
 * 주요 export: RuleList
 * ============================================================================
 */
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { Icon } from '@/shared/ui/Icon';
import { Toggle } from '@/shared/ui/Toggle';
import { WfBadge, EmptyState } from '../../shared/bits';
import { WfSelect } from '../../shared/Select';
import { useRulesStore, type RulesFilters } from '../store';
import { RULE_STATUS, APPROVAL_TONE, ACTION_BY_ID, detectConflicts, type AutoRule } from '../mock';

const DOMAINS = ['전체', '전체 도메인', '품질 검사', '예지 보전', '안전 관리', '환경 관리', '자원 순환'];
const STATUSES = ['전체', '활성', '비활성', '초안', '검토 중', '승인 대기', '오류', '일시 중지'];

function filterRules(rules: AutoRule[], f: RulesFilters): AutoRule[] {
  return rules.filter((r) => {
    if (f.q && !`${r.name} ${r.id} ${r.trigger}`.toLowerCase().includes(f.q.toLowerCase())) return false;
    if (f.domain !== '전체' && f.domain !== '전체 도메인' && r.domain !== f.domain) return false;
    if (f.status !== '전체' && r.status !== f.status) return false;
    if (f.trigger !== '전체' && r.trigger !== f.trigger) return false;
    return true;
  });
}

function ActionChips({ ids }: { ids: string[] }) {
  const shown = ids.slice(0, 3);
  return (
    <div className="flex flex-wrap justify-center gap-1">
      {shown.map((id) => { const a = ACTION_BY_ID[id]; if (!a) return null; return <WfBadge key={id} tone={a.highRisk ? 'red' : a.group === '알림' ? 'blue' : 'green'} icon={a.icon}>{a.label}</WfBadge>; })}
      {ids.length > 3 ? <span className="text-[0.72rem] text-[var(--fg-subtle)]">+{ids.length - 3}</span> : null}
    </div>
  );
}

export function RuleList() {
  const rules = useRulesStore((s) => s.data.rules);
  const filters = useRulesStore((s) => s.filters);
  const setFilter = useRulesStore((s) => s.setFilter);
  const openEditor = useRulesStore((s) => s.openEditor);
  const toggleActive = useRulesStore((s) => s.toggleActive);

  const rows = filterRules(rules, filters);
  const conflicts = detectConflicts(rules);

  const columns: Column<AutoRule>[] = [
    { header: '규칙명', className: 'min-w-[200px]', cell: (r) => (
      <div><div className="mx-auto max-w-[240px] truncate font-medium" title={r.name}>{r.name}</div><div className="tnum text-[0.72rem] text-[var(--fg-subtle)]">{r.id} · {r.domain}</div></div>
    ) },
    { header: '트리거', cell: (r) => <span className="whitespace-nowrap text-[0.78rem] text-[var(--fg-muted)]">{r.trigger}</span> },
    { header: '실행 액션', className: 'min-w-[200px]', cell: (r) => <ActionChips ids={r.actions} /> },
    { header: '승인 수준', cell: (r) => <WfBadge tone={APPROVAL_TONE[r.approval]} icon={r.approval === '자동 실행' ? 'zap' : 'shield-check'}>{r.approval}</WfBadge> },
    { header: '우선순위', cell: (r) => <span className="tnum text-[0.8rem] font-semibold">P{r.priority}</span> },
    { header: '상태', cell: (r) => <WfBadge tone={RULE_STATUS[r.status].tone} icon={RULE_STATUS[r.status].icon}>{r.status}</WfBadge> },
    { header: '최근 실행', cell: (r) => <div className="whitespace-nowrap text-[0.76rem]"><span className="tnum text-[var(--fg-muted)]">{r.lastRun}</span><br /><span className={r.lastResult === '실패' ? 'text-[var(--red)]' : r.lastResult === '승인 대기' ? 'text-[var(--amber)]' : 'text-[var(--fg-subtle)]'}>{r.lastResult}</span></div> },
    { header: '실행', cell: (r) => <span className="tnum text-[0.78rem] text-[var(--fg-muted)]">{r.runCount}</span> },
    { header: '사용', cell: (r) => <span onClick={(e) => e.stopPropagation()}><Toggle checked={r.status === '활성'} label={`${r.name} 사용`} onChange={() => toggleActive(r.id)} /></span> },
    { header: '', cell: () => <Icon name="chevron-right" size={15} className="text-[var(--fg-subtle)]" /> },
  ];

  return (
    <div className="grid gap-3">
      {/* 충돌 경고 */}
      {conflicts.length ? (
        <div className="flex items-start gap-2.5 rounded-xl border border-[var(--amber)]/40 bg-[var(--amber-soft)] px-4 py-2.5 text-[0.82rem]">
          <Icon name="git-merge" size={16} className="mt-0.5 shrink-0 text-[var(--amber)]" />
          <div className="min-w-0">
            <div className="font-semibold text-[var(--amber)]">규칙 충돌 {conflicts.length}건 감지</div>
            {conflicts.slice(0, 2).map((c, i) => <div key={i} className="mt-0.5 text-[0.78rem] text-[var(--fg-muted)] break-keep">· {c.a} ↔ {c.b}: {c.reason}</div>)}
          </div>
        </div>
      ) : null}

      {/* 필터 */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5">
        <div className="flex h-8 items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5">
          <Icon name="search" size={14} className="text-[var(--fg-subtle)]" />
          <input value={filters.q} onChange={(e) => setFilter({ q: e.target.value })} placeholder="규칙명·트리거" className="w-44 bg-transparent text-[0.8rem] outline-none placeholder:text-[var(--fg-subtle)]" />
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            <span className="text-[0.72rem] text-[var(--fg-subtle)]">도메인</span>
            <WfSelect value={filters.domain} options={DOMAINS} onChange={(v) => setFilter({ domain: v })} minWidth="7.5rem" />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[0.72rem] text-[var(--fg-subtle)]">상태</span>
            <WfSelect value={filters.status} options={STATUSES} onChange={(v) => setFilter({ status: v })} minWidth="7rem" />
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
        {rows.length ? <DataTable columns={columns} rows={rows} align="center" pageSize={8} unit="개" onRowClick={(r) => openEditor(r.id)} />
          : <EmptyState title="조건에 맞는 규칙이 없습니다." hint="필터를 조정하거나 새 규칙을 만드세요." />}
      </div>
    </div>
  );
}
