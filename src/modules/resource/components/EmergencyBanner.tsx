/**
 * ============================================================================
 * 파일: src/modules/resource/components/EmergencyBanner.tsx
 * 목적: 긴급 선별 이상 배너 (페이지 최상단)
 * 설명: 긴급(urgent) 미처리 이벤트가 있으면 붉은 배너로 요약과 즉시 대응 버튼(상세
 *       보기·담당자 배정·투입 일시 중지 요청·라인 점검 요청·작업 지시)을 제공한다.
 *       긴급 이벤트가 없으면 초록 정상 안내. ※ 과도한 점멸 없이 색·아이콘·텍스트로
 *       긴급함을 전달한다. 투입 중지/라인 점검은 승인 기반 제어 요청으로 연결한다.
 * 주요 export: EmergencyBanner
 * ============================================================================
 */
import { Icon } from '@/shared/ui/Icon';
import { useRcStore } from '../store';
import { EVENT_KIND, OPEN_STATUS } from '../mock';

export function EmergencyBanner() {
  const events = useRcStore((s) => s.data.events);
  const openEvent = useRcStore((s) => s.openEvent);
  const setKpiFilter = useRcStore((s) => s.setKpiFilter);
  const openModal = useRcStore((s) => s.openModal);
  const openCtrl = useRcStore((s) => s.openCtrl);

  const urgent = events.filter((e) => OPEN_STATUS.includes(e.status) && e.severity === 'urgent');
  const first = urgent[0];

  if (urgent.length === 0) {
    return (
      <div className="flex items-center gap-2.5 rounded-xl border border-[var(--green)]/40 bg-[var(--green-soft)] px-4 py-2.5 text-[0.84rem] font-medium">
        <Icon name="check-circle" size={16} className="text-[var(--green)]" />
        현재 긴급 선별 이상 없음 — 모든 주요 선별 공정 정상 운영 중
      </div>
    );
  }

  const summary = urgent.slice(0, 3).map((e) => `${e.line} ${EVENT_KIND[e.kind].label} (${e.value})`).join('  |  ');

  return (
    <div className="rounded-xl border border-[var(--red)]/50 bg-[var(--red-soft)] px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Icon name="siren" size={18} className="mt-0.5 shrink-0 text-[var(--red)]" />
          <div>
            <div className="text-[0.9rem] font-bold text-[var(--red)]">긴급 선별 이상 {urgent.length}건 — 즉시 확인이 필요합니다</div>
            <div className="mt-0.5 text-[0.78rem] text-[var(--fg-muted)]">{summary}</div>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-1.5">
          <button onClick={() => setKpiFilter('fault')} className="rounded-lg px-3 py-1.5 text-[0.78rem] font-bold text-white" style={{ background: 'var(--red)' }}>
            이상 현황 확인
          </button>
          {first ? (
            <button onClick={() => openEvent(first.id)} className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--red)]/40 bg-[var(--surface)] px-3 py-1.5 text-[0.78rem] font-semibold">
              <Icon name="eye" size={13} />상세 보기
            </button>
          ) : null}
          <button onClick={() => openCtrl({ line: first?.line })} className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--red)]/40 bg-[var(--surface)] px-3 py-1.5 text-[0.78rem] font-semibold">
            <Icon name="pause" size={13} />투입 일시 중지 요청
          </button>
          <button onClick={() => openModal('lineCheck', { eventId: first?.id })} className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--red)]/40 bg-[var(--surface)] px-3 py-1.5 text-[0.78rem] font-semibold">
            <Icon name="map-pin" size={13} />라인 점검 요청
          </button>
          <button onClick={() => openModal('workorder', { eventId: first?.id })} className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--red)]/40 bg-[var(--surface)] px-3 py-1.5 text-[0.78rem] font-semibold">
            <Icon name="clipboard-list" size={13} />작업 지시
          </button>
        </div>
      </div>
    </div>
  );
}
