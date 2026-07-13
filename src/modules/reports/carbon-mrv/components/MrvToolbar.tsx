/**
 * ============================================================================
 * 파일: src/modules/reports/carbon-mrv/components/MrvToolbar.tsx
 * 목적: MRV 산정 목록 조회 툴바 (필터·검색)
 * 설명: 검색(산정 ID·활동·기간) + 공장·감축활동·배출범위·산정상태·검증상태 필터를
 *       제공한다. 필터는 커스텀 드롭다운(WfSelect)으로 값·옵션을 가운데 정렬한다.
 * 주요 export: MrvToolbar
 * ============================================================================
 */
import { Icon } from '@/shared/ui/Icon';
import { WfSelect } from '@/modules/workflow/shared/Select';
import { useMrvStore } from '../store';
import { REDUCTION, SCOPE, CALC_STATUS, VERIFY, type Activity, type Scope, type CalcStatus, type Verify } from '../mock';

const PLANTS = ['전체 공장', '구지 3공장', '천안 성거공장', '울산 자원순환센터'];
const ACT_OPTS = ['전체 활동', ...Object.keys(REDUCTION).map((k) => REDUCTION[k as Activity].label)];
const SCOPE_OPTS = ['전체 범위', ...Object.keys(SCOPE).map((k) => SCOPE[k as Scope].label)];
const CALC_OPTS = ['전체 산정상태', ...Object.keys(CALC_STATUS).map((k) => CALC_STATUS[k as CalcStatus].label)];
const VERIFY_OPTS = ['전체 검증상태', ...Object.keys(VERIFY).map((k) => VERIFY[k as Verify].label)];

function actFrom(l: string): Activity | 'all' { return (Object.keys(REDUCTION) as Activity[]).find((k) => REDUCTION[k].label === l) ?? 'all'; }
function scopeFrom(l: string): Scope | 'all' { return (Object.keys(SCOPE) as Scope[]).find((k) => SCOPE[k].label === l) ?? 'all'; }
function calcFrom(l: string): CalcStatus | 'all' { return (Object.keys(CALC_STATUS) as CalcStatus[]).find((k) => CALC_STATUS[k].label === l) ?? 'all'; }
function verifyFrom(l: string): Verify | 'all' { return (Object.keys(VERIFY) as Verify[]).find((k) => VERIFY[k].label === l) ?? 'all'; }

export function MrvToolbar() {
  const filters = useMrvStore((s) => s.filters);
  const setFilters = useMrvStore((s) => s.setFilters);
  const resetFilters = useMrvStore((s) => s.resetFilters);

  const dirty = filters.plant !== 'all' || filters.activity !== 'all' || filters.scope !== 'all' || filters.calc !== 'all' || filters.verify !== 'all' || filters.query !== '';

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative min-w-[190px] flex-1">
        <Icon name="search" size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--fg-subtle)]" />
        <input value={filters.query} onChange={(e) => setFilters({ query: e.target.value })} placeholder="산정 ID·활동·기간 검색"
          className="h-8 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] pl-8 pr-3 text-[0.8rem] outline-none placeholder:text-[var(--fg-subtle)] focus-visible:border-[var(--border-strong)]" />
      </div>
      <WfSelect value={filters.plant === 'all' ? '전체 공장' : filters.plant} options={PLANTS} onChange={(v) => setFilters({ plant: v === '전체 공장' ? 'all' : v })} minWidth="8rem" />
      <WfSelect value={filters.activity === 'all' ? '전체 활동' : REDUCTION[filters.activity].label} options={ACT_OPTS} onChange={(v) => setFilters({ activity: actFrom(v) })} minWidth="8rem" />
      <WfSelect value={filters.scope === 'all' ? '전체 범위' : SCOPE[filters.scope].label} options={SCOPE_OPTS} onChange={(v) => setFilters({ scope: scopeFrom(v) })} minWidth="7rem" />
      <WfSelect value={filters.calc === 'all' ? '전체 산정상태' : CALC_STATUS[filters.calc].label} options={CALC_OPTS} onChange={(v) => setFilters({ calc: calcFrom(v) })} minWidth="7.5rem" />
      <WfSelect value={filters.verify === 'all' ? '전체 검증상태' : VERIFY[filters.verify].label} options={VERIFY_OPTS} onChange={(v) => setFilters({ verify: verifyFrom(v) })} minWidth="7.5rem" />
      {dirty ? (
        <button onClick={resetFilters} className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[0.78rem] font-medium text-[var(--fg-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--fg)]">
          <Icon name="rotate-ccw" size={13} />초기화
        </button>
      ) : null}
    </div>
  );
}
