/**
 * ============================================================================
 * 파일: src/modules/resource/components/ResourceToolbar.tsx
 * 목적: 시스템 연결 상태 · 데이터 신선도 표시
 * 설명: 마지막 수신 시각과 백엔드·Vision AI·NIR 분석·선별 라인·계량 데이터 연결
 *       상태를 배지로 보여준다. 오래된 데이터를 실시간처럼 보이지 않게 하는 것이
 *       목적이다. ※ 실시간 갱신은 시스템 전제이므로 on/off 토글을 두지 않고, 세부
 *       필터는 각 카드 안에 둔다. 공장 선택은 쉘 헤더의 전역 선택을 사용한다.
 * 주요 export: FreshnessBadge
 * ============================================================================
 */
import { Icon } from '@/shared/ui/Icon';
import { useRcStore } from '../store';

const AI3 = { ok: { t: '정상', tone: 'green' }, delay: { t: '지연', tone: 'amber' }, down: { t: '오프라인', tone: 'red' } } as const;

function Pill({ tone, label, icon }: { tone: string; label: string; icon: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[0.72rem] font-semibold" style={{ background: `var(--${tone}-soft)`, color: `var(--${tone})` }}>
      <Icon name={icon} size={12} />
      {label}
    </span>
  );
}

export function FreshnessBadge() {
  const { lastRecv, backend, visionAi, nir, linesOk, linesTotal, scale } = useRcStore((s) => s.data.freshness);
  const loading = useRcStore((s) => s.loading);
  const refresh = useRcStore((s) => s.refresh);
  const lineTone = linesTotal === 0 ? 'neutral' : linesOk === linesTotal ? 'green' : linesOk / Math.max(1, linesTotal) > 0.7 ? 'amber' : 'red';

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="tnum text-[0.78rem] text-[var(--fg-muted)]">마지막 갱신 {lastRecv}</span>
      <Pill icon="network" tone={AI3[backend].tone} label={`백엔드 ${AI3[backend].t}`} />
      <Pill icon="video" tone={AI3[visionAi].tone} label={`Vision AI ${AI3[visionAi].t}`} />
      <Pill icon="scan-search" tone={AI3[nir].tone} label={`NIR ${AI3[nir].t}`} />
      <Pill icon="recycle" tone={lineTone} label={`선별 라인 ${linesOk}/${linesTotal}`} />
      <Pill icon="gauge" tone={AI3[scale].tone} label={`계량 ${AI3[scale].t}`} />
      <button onClick={refresh} className="grid h-8 w-8 place-items-center rounded-lg border border-[var(--border)] text-[var(--fg-muted)] hover:bg-[var(--surface-2)]" aria-label="새로고침">
        <Icon name="refresh-cw" size={15} className={loading ? 'animate-spin' : ''} />
      </button>
    </div>
  );
}
