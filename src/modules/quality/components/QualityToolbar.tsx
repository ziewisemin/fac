/**
 * ============================================================================
 * 파일: src/modules/quality/components/QualityToolbar.tsx
 * 목적: 데이터 신선도 표시
 * 설명: 마지막 갱신 시각과 실시간 갱신 상태를 배지로 보여준다.
 *       ※ 실시간 갱신은 시스템 전제이므로 on/off 토글을 두지 않는다.
 *          (수동 새로고침 버튼만 제공 — 즉시 재조회 강제용)
 *       ※ 공장 선택은 상단 쉘 헤더의 전역 공장 선택을 사용하고, 세부 필터는
 *          각 카드(예: 최근 불량의 검색·상태 필터) 안에 두는 방침이라
 *          페이지 공통 필터 바는 두지 않는다.
 * 주요 export: FreshnessBadge
 * ============================================================================
 */
import { Icon } from '@/shared/ui/Icon';
import { useQualityStore } from '../store';

const FRESH = {
  live: { label: '실시간 갱신 중', tone: 'green' },
  delay: { label: '연결 지연', tone: 'amber' },
  stopped: { label: '데이터 수신 중단', tone: 'red' },
} as const;

/** 마지막 갱신 + 실시간 상태 배지 */
export function FreshnessBadge() {
  const { lastUpdate, state } = useQualityStore((s) => s.data.freshness);
  const loading = useQualityStore((s) => s.loading);
  const refresh = useQualityStore((s) => s.refresh);
  const f = FRESH[state];
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="tnum text-[0.78rem] text-[var(--fg-muted)]">마지막 갱신 {lastUpdate}</span>
      <span
        className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[0.72rem] font-semibold"
        style={{ background: `var(--${f.tone}-soft)`, color: `var(--${f.tone})` }}
      >
        <span className="h-1.5 w-1.5 rounded-full" style={{ background: `var(--${f.tone})` }} />
        {f.label}
      </span>
      <button
        onClick={refresh}
        className="grid h-8 w-8 place-items-center rounded-lg border border-[var(--border)] text-[var(--fg-muted)] hover:bg-[var(--surface-2)]"
        aria-label="새로고침"
      >
        <Icon name="refresh-cw" size={15} className={loading ? 'animate-spin' : ''} />
      </button>
    </div>
  );
}
