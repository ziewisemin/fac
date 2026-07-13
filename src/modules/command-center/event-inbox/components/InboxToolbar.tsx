/**
 * ============================================================================
 * 파일: src/modules/command-center/event-inbox/components/InboxToolbar.tsx
 * 목적: 이벤트 인박스 트리아지 툴바 + 일괄 처리 바
 * 설명: 검색(제목·구역·id) + 도메인·위험도·상태·담당자 필터 + 정렬 + "미확인만"
 *       토글을 제공한다. 필터는 커스텀 드롭다운(WfSelect)으로 값·옵션을 가운데
 *       정렬한다. 하나 이상 선택되면 상단에 일괄 처리 바(확인·배정·작업지시·기각)를
 *       띄운다. 프론트 조치는 요청·승인 기반이며 장치를 직접 제어하지 않는다.
 * 주요 export: InboxToolbar
 * ============================================================================
 */
import { Icon } from '@/shared/ui/Icon';
import { Toggle } from '@/shared/ui/Toggle';
import { cn } from '@/shared/utils/cn';
import { WfSelect } from '@/modules/workflow/shared/Select';
import { useInboxStore } from '../store';
import { DOMAIN, RISK, INBOX_STATUS, type Domain, type Risk, type InboxStatus } from '../mock';

/** value 라벨 ↔ 필터값 매핑 유틸 */
const DOMAIN_OPTS = ['전체 도메인', ...Object.keys(DOMAIN).map((k) => DOMAIN[k as Domain].label)];
const RISK_OPTS = ['전체 위험도', ...Object.keys(RISK).map((k) => RISK[k as Risk].label)];
const STATUS_OPTS = ['전체 상태', ...Object.keys(INBOX_STATUS).map((k) => INBOX_STATUS[k as InboxStatus].label)];
const SORT_OPTS = ['최신순', '위험도순', '경과순'];

function domainFromLabel(l: string): Domain | 'all' {
  const e = (Object.keys(DOMAIN) as Domain[]).find((k) => DOMAIN[k].label === l);
  return e ?? 'all';
}
function riskFromLabel(l: string): Risk | 'all' {
  const e = (Object.keys(RISK) as Risk[]).find((k) => RISK[k].label === l);
  return e ?? 'all';
}
function statusFromLabel(l: string): InboxStatus | 'all' {
  const e = (Object.keys(INBOX_STATUS) as InboxStatus[]).find((k) => INBOX_STATUS[k].label === l);
  return e ?? 'all';
}

/** 일괄 처리 액션 버튼 */
function BulkBtn({ icon, label, onClick, accent }: { icon: string; label: string; onClick: () => void; accent?: boolean }) {
  return (
    <button
      onClick={onClick}
      style={accent ? { background: 'var(--accent)', color: 'var(--accent-fg)' } : undefined}
      className={cn('inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[0.78rem] font-medium', !accent && 'border border-[var(--border)] hover:bg-[var(--surface-2)]')}
    >
      <Icon name={icon} size={13} />{label}
    </button>
  );
}

export function InboxToolbar() {
  const filters = useInboxStore((s) => s.filters);
  const setFilters = useInboxStore((s) => s.setFilters);
  const resetFilters = useInboxStore((s) => s.resetFilters);
  const assignees = useInboxStore((s) => s.data.assignees);
  const selected = useInboxStore((s) => s.selected);
  const clearSelect = useInboxStore((s) => s.clearSelect);
  const ack = useInboxStore((s) => s.ack);
  const openModal = useInboxStore((s) => s.openModal);

  const assigneeOpts = ['전체 담당자', '미지정', ...assignees];
  const dirty = filters.domain !== 'all' || filters.risk !== 'all' || filters.status !== 'all' || filters.assignee !== 'all' || filters.query !== '' || filters.onlyOpen;

  // 일괄 처리 바 (선택 시)
  if (selected.length > 0) {
    return (
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--accent)] bg-[var(--accent-soft)] px-3 py-2">
        <span className="flex items-center gap-1.5 text-[0.82rem] font-semibold text-[var(--accent)]">
          <Icon name="check-square" size={15} />{selected.length}건 선택
        </span>
        <span className="mx-1 h-4 w-px bg-[var(--border)]" />
        <BulkBtn icon="check-circle" label="확인" onClick={() => ack(selected)} />
        <BulkBtn icon="user" label="담당 배정" onClick={() => openModal('assign', selected)} />
        <BulkBtn icon="clipboard-list" label="작업 지시" accent onClick={() => openModal('workorder', selected)} />
        <BulkBtn icon="x-circle" label="오탐·기각" onClick={() => openModal('dismiss', selected)} />
        <button onClick={clearSelect} className="ml-auto inline-flex items-center gap-1 text-[0.78rem] font-medium text-[var(--fg-muted)] hover:text-[var(--fg)]">
          <Icon name="x" size={14} />선택 해제
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* 검색 */}
      <div className="relative min-w-[200px] flex-1">
        <Icon name="search" size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--fg-subtle)]" />
        <input
          value={filters.query}
          onChange={(e) => setFilters({ query: e.target.value })}
          placeholder="제목·구역·이벤트 ID 검색"
          className="h-8 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] pl-8 pr-3 text-[0.8rem] outline-none placeholder:text-[var(--fg-subtle)] focus-visible:border-[var(--border-strong)]"
        />
      </div>

      {/* 필터 드롭다운 */}
      <WfSelect value={filters.domain === 'all' ? '전체 도메인' : DOMAIN[filters.domain].label} options={DOMAIN_OPTS} onChange={(v) => setFilters({ domain: domainFromLabel(v) })} minWidth="7.5rem" />
      <WfSelect value={filters.risk === 'all' ? '전체 위험도' : RISK[filters.risk].label} options={RISK_OPTS} onChange={(v) => setFilters({ risk: riskFromLabel(v) })} minWidth="7rem" />
      <WfSelect value={filters.status === 'all' ? '전체 상태' : INBOX_STATUS[filters.status].label} options={STATUS_OPTS} onChange={(v) => setFilters({ status: statusFromLabel(v) })} minWidth="7rem" />
      <WfSelect value={filters.assignee === 'all' ? '전체 담당자' : filters.assignee} options={assigneeOpts} onChange={(v) => setFilters({ assignee: v === '전체 담당자' ? 'all' : v })} minWidth="7rem" />
      <WfSelect value={filters.sort === 'latest' ? '최신순' : filters.sort === 'risk' ? '위험도순' : '경과순'} options={SORT_OPTS} onChange={(v) => setFilters({ sort: v === '최신순' ? 'latest' : v === '위험도순' ? 'risk' : 'elapsed' })} minWidth="6.5rem" />

      {/* 열린 항목만(종결 숨김) 토글 */}
      <label className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[0.78rem] font-medium text-[var(--fg-muted)]">
        열린 항목만
        <Toggle checked={filters.onlyOpen} onChange={(v) => setFilters({ onlyOpen: v })} label="열린 항목만 보기" />
      </label>

      {dirty ? (
        <button onClick={resetFilters} className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[0.78rem] font-medium text-[var(--fg-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--fg)]">
          <Icon name="rotate-ccw" size={13} />초기화
        </button>
      ) : null}
    </div>
  );
}
