/**
 * ============================================================================
 * 파일: src/modules/ai-models/label-review/components/ReviewToolbar.tsx
 * 목적: 저장소 연결 상태 · 데이터 신선도 표시
 * 설명: 마지막 동기화 시각과 라벨 저장소·이벤트 저장소·영상 클립 저장소 연결
 *       상태를 배지로 보여준다. 오래된 데이터를 실시간처럼 보이지 않게 하는 것이
 *       목적이다. ※ 세부 필터는 각 카드 안에 두고, 공장 선택은 쉘 헤더 전역 선택을
 *       사용한다.
 * 주요 export: FreshnessBadge
 * ============================================================================
 */
import { Icon } from '@/shared/ui/Icon';
import { useReviewStore } from '../store';

const S3 = { ok: { t: '정상', tone: 'green' }, delay: { t: '지연', tone: 'amber' }, down: { t: '오프라인', tone: 'red' } } as const;

function Pill({ tone, label, icon }: { tone: string; label: string; icon: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[0.72rem] font-semibold" style={{ background: `var(--${tone}-soft)`, color: `var(--${tone})` }}>
      <Icon name={icon} size={12} />
      {label}
    </span>
  );
}

export function FreshnessBadge() {
  const { lastSync, labelStore, eventStore, clipStore, reviewed, total } = useReviewStore((s) => s.data.freshness);
  const loading = useReviewStore((s) => s.loading);
  const refresh = useReviewStore((s) => s.refresh);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="tnum text-[0.78rem] text-[var(--fg-muted)]">마지막 동기화 {lastSync}</span>
      <Pill icon="tags" tone={S3[labelStore].tone} label={`라벨 저장소 ${S3[labelStore].t}`} />
      <Pill icon="database" tone={S3[eventStore].tone} label={`이벤트 저장소 ${S3[eventStore].t}`} />
      <Pill icon="video" tone={S3[clipStore].tone} label={`영상 클립 ${S3[clipStore].t}`} />
      <Pill icon="check-circle" tone={total === 0 ? 'neutral' : 'blue'} label={`오늘 검토 ${reviewed}/${total}`} />
      <button onClick={refresh} className="grid h-8 w-8 place-items-center rounded-lg border border-[var(--border)] text-[var(--fg-muted)] hover:bg-[var(--surface-2)]" aria-label="새로고침">
        <Icon name="refresh-cw" size={15} className={loading ? 'animate-spin' : ''} />
      </button>
    </div>
  );
}
