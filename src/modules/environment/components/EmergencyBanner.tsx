/**
 * ============================================================================
 * 파일: src/modules/environment/components/EmergencyBanner.tsx
 * 목적: 긴급 상태 배너 (페이지 최상단)
 * 설명: 기준 초과 측정값이 있으면 붉은 배너로 요약과 즉시 대응 버튼(상세 보기·
 *       담당자 배정·현장 점검·작업 지시)을 제공한다. 초과가 없으면 초록 정상 안내.
 *       ※ 과도한 점멸 없이 색·아이콘·텍스트로 긴급함을 전달한다.
 * 주요 export: EmergencyBanner
 * ============================================================================
 */
import { Icon } from '@/shared/ui/Icon';
import { useEnvStore } from '../store';
import { bandOf, ratioOf, METRIC, OPEN_STATUS } from '../mock';

export function EmergencyBanner() {
  const measurements = useEnvStore((s) => s.data.measurements);
  const events = useEnvStore((s) => s.data.events);
  const setKpiFilter = useEnvStore((s) => s.setKpiFilter);
  const openModal = useEnvStore((s) => s.openModal);
  const openEvent = useEnvStore((s) => s.openEvent);

  // 기준 초과 측정값 (컴포넌트에서 파생)
  const exceed = measurements.filter((m) => bandOf(m) === 'exceed');
  // 초과 측정값과 연결된(같은 배출구·항목) 미처리 이벤트 — 액션 대상
  const urgentEvent = events.find((e) => OPEN_STATUS.includes(e.status) && e.severity === 'urgent');

  if (exceed.length === 0) {
    return (
      <div className="flex items-center gap-2.5 rounded-xl border border-[var(--green)]/40 bg-[var(--green-soft)] px-4 py-2.5 text-[0.84rem] font-medium">
        <Icon name="check-circle" size={16} className="text-[var(--green)]" />
        현재 환경 기준 초과 없음 — 모든 주요 배출 항목 정상 감시 중
      </div>
    );
  }

  const summary = exceed.slice(0, 3).map((m) => {
    const met = METRIC[m.item];
    return `${m.point} ${met.short} ${m.value}${met.unit} · 기준 ${m.inhouseLimit}${met.unit} 초과 (${ratioOf(m)}%)`;
  }).join('  |  ');

  return (
    <div className="rounded-xl border border-[var(--red)]/50 bg-[var(--red-soft)] px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Icon name="siren" size={18} className="mt-0.5 shrink-0 text-[var(--red)]" />
          <div>
            <div className="text-[0.9rem] font-bold text-[var(--red)]">환경 기준 초과 {exceed.length}건 — 즉시 확인이 필요합니다</div>
            <div className="mt-0.5 text-[0.78rem] text-[var(--fg-muted)]">{summary}</div>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-1.5">
          <button onClick={() => setKpiFilter('exceed')} className="rounded-lg px-3 py-1.5 text-[0.78rem] font-bold text-white" style={{ background: 'var(--red)' }}>
            초과 현황 확인
          </button>
          {urgentEvent ? (
            <button onClick={() => openEvent(urgentEvent.id)} className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--red)]/40 bg-[var(--surface)] px-3 py-1.5 text-[0.78rem] font-semibold">
              <Icon name="eye" size={13} />상세 보기
            </button>
          ) : null}
          <button onClick={() => openModal('assign', { eventId: urgentEvent?.id })} className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--red)]/40 bg-[var(--surface)] px-3 py-1.5 text-[0.78rem] font-semibold">
            <Icon name="user" size={13} />담당자 배정
          </button>
          <button onClick={() => openModal('fieldCheck', { eventId: urgentEvent?.id })} className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--red)]/40 bg-[var(--surface)] px-3 py-1.5 text-[0.78rem] font-semibold">
            <Icon name="map-pin" size={13} />현장 점검
          </button>
          <button onClick={() => openModal('workorder', { eventId: urgentEvent?.id })} className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--red)]/40 bg-[var(--surface)] px-3 py-1.5 text-[0.78rem] font-semibold">
            <Icon name="clipboard-list" size={13} />작업 지시
          </button>
        </div>
      </div>
    </div>
  );
}
