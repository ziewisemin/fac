/**
 * ============================================================================
 * 파일: src/modules/workflow/work-orders/components/Filters.tsx
 * 목적: 작업 지시 조회 필터 바
 * 설명: 검색어 + 도메인·상태·우선순위·생성 경로·담당 부서·기한 상태 셀렉트로 목록을
 *       좁힌다. filterOrders()가 실제 필터링 술어이며 목록·칸반·캘린더가 공유한다.
 * 주요 export: Filters, filterOrders
 * ============================================================================
 */
import { Icon } from '@/shared/ui/Icon';
import { WfSelect } from '../../shared/Select';
import { useWoStore, type WoFilters } from '../store';
import { CLOSED_STATUSES, type WorkOrder } from '../mock';

const DOMAINS = ['전체', '품질 검사', '예지 보전', '안전 관리', '환경 관리', '자원 순환', '시스템 관리', '기타'];
const STATUSES = ['전체', '초안', '승인 대기', '배정 대기', '작업 대기', '진행 중', '현장 확인 중', '일시 중단', '완료 검토', '완료', '재작업', '지연', '취소'];
const PRIORITIES = ['전체', 'P1', 'P2', 'P3', 'P4'];
const ORIGINS = ['전체', '사용자 직접', '이벤트 생성', 'AI 비서 초안', '자동화 규칙', '외부 시스템', '정기 작업'];
const DEPTS = ['전체', '보전팀', '품질팀', '안전관리', '환경팀', '운영팀'];
const DUE_STATES = ['전체', '임박', '초과', '정상'];

/** 필터 술어 — 목록/칸반/캘린더 공통 */
export function filterOrders(orders: WorkOrder[], f: WoFilters): WorkOrder[] {
  return orders.filter((o) => {
    if (f.q) {
      const q = f.q.toLowerCase();
      const hay = `${o.title} ${o.id} ${o.assignee ?? ''} ${o.related.map((r) => r.label).join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (f.domain !== '전체' && o.domain !== f.domain) return false;
    if (f.status !== '전체' && o.status !== f.status) return false;
    if (f.priority !== '전체' && o.priority !== f.priority) return false;
    if (f.origin !== '전체' && o.origin !== f.origin) return false;
    if (f.dept !== '전체' && o.dept !== f.dept) return false;
    if (f.dueState !== '전체') {
      const done = CLOSED_STATUSES.includes(o.status);
      const r = o.dueRemainMin;
      if (f.dueState === '초과' && !(r !== null && r < 0 && !done)) return false;
      if (f.dueState === '임박' && !(r !== null && r >= 0 && r <= 240 && !done)) return false;
      if (f.dueState === '정상' && !(r === null || r > 240 || done)) return false;
    }
    return true;
  });
}

function Sel({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (v: string) => void }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-[0.72rem] text-[var(--fg-subtle)]">{label}</span>
      <WfSelect value={value} options={options} onChange={onChange} />
    </div>
  );
}

export function Filters() {
  const filters = useWoStore((s) => s.filters);
  const setFilter = useWoStore((s) => s.setFilter);
  const reset = useWoStore((s) => s.resetFilters);
  const dirty = JSON.stringify(filters) !== JSON.stringify({ q: '', domain: '전체', status: '전체', priority: '전체', origin: '전체', dept: '전체', dueState: '전체' });

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5">
      <div className="flex h-8 items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5">
        <Icon name="search" size={14} className="text-[var(--fg-subtle)]" />
        <input value={filters.q} onChange={(e) => setFilter({ q: e.target.value })} placeholder="작업명·번호·대상·담당자"
          className="w-48 bg-transparent text-[0.8rem] outline-none placeholder:text-[var(--fg-subtle)]" />
      </div>
      <div className="ml-auto flex flex-wrap items-center gap-2">
        <Sel label="도메인" value={filters.domain} options={DOMAINS} onChange={(v) => setFilter({ domain: v })} />
        <Sel label="상태" value={filters.status} options={STATUSES} onChange={(v) => setFilter({ status: v })} />
        <Sel label="우선순위" value={filters.priority} options={PRIORITIES} onChange={(v) => setFilter({ priority: v })} />
        <Sel label="생성 경로" value={filters.origin} options={ORIGINS} onChange={(v) => setFilter({ origin: v })} />
        <Sel label="담당 부서" value={filters.dept} options={DEPTS} onChange={(v) => setFilter({ dept: v })} />
        <Sel label="기한" value={filters.dueState} options={DUE_STATES} onChange={(v) => setFilter({ dueState: v })} />
        {dirty ? (
          <button onClick={reset} className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[0.76rem] font-medium text-[var(--fg-muted)] hover:bg-[var(--surface-2)]">
            <Icon name="x" size={13} />초기화
          </button>
        ) : null}
      </div>
    </div>
  );
}
