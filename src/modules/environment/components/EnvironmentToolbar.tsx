/**
 * ============================================================================
 * 파일: src/modules/environment/components/EnvironmentToolbar.tsx
 * 목적: 데이터 신선도(환경센서·TMS·Vision AI·카메라) 표시
 * 설명: 마지막 수신 시각과 환경센서/TMS/Vision AI/카메라 연결 상태를 배지로
 *       보여준다. 오래된 데이터를 실시간처럼 보이지 않게 하는 것이 목적.
 *       ※ 실시간 갱신은 시스템 전제이므로 on/off 토글을 두지 않고, 세부 필터는
 *          각 카드 안에 둔다. 공장 선택은 쉘 헤더의 전역 선택을 사용한다.
 * 주요 export: FreshnessBadge
 * ============================================================================
 */
import { Icon } from '@/shared/ui/Icon';
import { useEnvStore } from '../store';

const SENSOR_LABEL = { ok: { t: '환경센서 정상', tone: 'green' }, delay: { t: '환경센서 지연', tone: 'amber' }, down: { t: '환경센서 중단', tone: 'red' } } as const;
const AI_LABEL = { ok: { t: 'Vision AI 정상', tone: 'green' }, delay: { t: 'Vision AI 지연', tone: 'amber' }, down: { t: 'Vision AI 오프라인', tone: 'red' } } as const;

function Pill({ tone, label, icon }: { tone: string; label: string; icon: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[0.72rem] font-semibold" style={{ background: `var(--${tone}-soft)`, color: `var(--${tone})` }}>
      <Icon name={icon} size={12} />
      {label}
    </span>
  );
}

export function FreshnessBadge() {
  const { lastRecv, sensor, tms, visionAi, camOk, camTotal } = useEnvStore((s) => s.data.freshness);
  const loading = useEnvStore((s) => s.loading);
  const refresh = useEnvStore((s) => s.refresh);
  const camTone = camTotal === 0 ? 'neutral' : camOk === camTotal ? 'green' : camOk / Math.max(1, camTotal) > 0.9 ? 'amber' : 'red';

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="tnum text-[0.78rem] text-[var(--fg-muted)]">마지막 수신 {lastRecv}</span>
      <Pill icon="gauge" tone={SENSOR_LABEL[sensor].tone} label={SENSOR_LABEL[sensor].t} />
      <Pill icon="database" tone={tms === 'ok' ? 'green' : 'red'} label={tms === 'ok' ? 'TMS 정상' : 'TMS 연결 끊김'} />
      <Pill icon="cpu" tone={AI_LABEL[visionAi].tone} label={AI_LABEL[visionAi].t} />
      <Pill icon="video" tone={camTone} label={`카메라 ${camOk}/${camTotal}`} />
      <button onClick={refresh} className="grid h-8 w-8 place-items-center rounded-lg border border-[var(--border)] text-[var(--fg-muted)] hover:bg-[var(--surface-2)]" aria-label="새로고침">
        <Icon name="refresh-cw" size={15} className={loading ? 'animate-spin' : ''} />
      </button>
    </div>
  );
}
