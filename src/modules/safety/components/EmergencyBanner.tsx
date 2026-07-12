/**
 * ============================================================================
 * 파일: src/modules/safety/components/EmergencyBanner.tsx
 * 목적: 긴급 상태 배너 (페이지 최상단)
 * 설명: 미처리 긴급 이벤트가 있으면 붉은 배너로 요약과 즉시 대응 버튼(긴급 목록·
 *       현장 방송·담당자 호출·비상 연락)을 제공한다. 없으면 정상 안내를 표시한다.
 *       ※ 과도한 점멸 없이 색·아이콘·텍스트로 긴급함을 전달한다.
 * 주요 export: EmergencyBanner
 * ============================================================================
 */
import { Icon } from '@/shared/ui/Icon';
import { useSafetyStore } from '../store';
import { OPEN_STATUS } from '../mock';

export function EmergencyBanner() {
  const events = useSafetyStore((s) => s.data.events);
  const broadcastDown = useSafetyStore((s) => s.data.broadcastDown);
  const setKpiFilter = useSafetyStore((s) => s.setKpiFilter);
  const openModal = useSafetyStore((s) => s.openModal);

  // 미처리 긴급 이벤트 (셀렉터가 아닌 컴포넌트에서 파생)
  const urgent = events.filter((e) => e.severity === 'urgent' && OPEN_STATUS.includes(e.status));

  if (urgent.length === 0) {
    return (
      <div className="flex items-center gap-2.5 rounded-xl border border-[var(--green)]/40 bg-[var(--green-soft)] px-4 py-2.5 text-[0.84rem] font-medium">
        <Icon name="check-circle" size={16} className="text-[var(--green)]" />
        현재 긴급 안전 이벤트 없음 — 실시간 감시 정상
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-[var(--red)]/50 bg-[var(--red-soft)] px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Icon name="siren" size={18} className="mt-0.5 shrink-0 text-[var(--red)]" />
          <div>
            <div className="text-[0.9rem] font-bold text-[var(--red)]">긴급 안전 이벤트 {urgent.length}건 발생 — 즉시 확인이 필요합니다</div>
            <div className="mt-0.5 text-[0.78rem] text-[var(--fg-muted)]">
              {urgent.slice(0, 3).map((e) => `${e.zone} · ${e.detail}`).join('  |  ')}
            </div>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-1.5">
          <button onClick={() => setKpiFilter('urgent')} className="rounded-lg px-3 py-1.5 text-[0.78rem] font-bold text-white" style={{ background: 'var(--red)' }}>
            긴급 이벤트 확인
          </button>
          <button
            onClick={() => openModal('broadcast', { eventId: urgent[0]?.id })}
            disabled={broadcastDown}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--red)]/40 bg-[var(--surface)] px-3 py-1.5 text-[0.78rem] font-semibold disabled:opacity-50"
            title={broadcastDown ? '방송 시스템 장애' : undefined}
          >
            <Icon name="megaphone" size={13} />현장 방송
          </button>
          <button onClick={() => openModal('assign', { eventId: urgent[0]?.id })} className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--red)]/40 bg-[var(--surface)] px-3 py-1.5 text-[0.78rem] font-semibold">
            <Icon name="user" size={13} />담당자 호출
          </button>
          <button onClick={() => openModal('emergencyCall', { eventId: urgent[0]?.id })} className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--red)]/40 bg-[var(--surface)] px-3 py-1.5 text-[0.78rem] font-semibold">
            <Icon name="phone" size={13} />비상 연락망
          </button>
        </div>
      </div>
    </div>
  );
}
