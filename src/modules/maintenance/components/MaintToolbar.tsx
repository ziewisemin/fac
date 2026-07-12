/**
 * ============================================================================
 * 파일: src/modules/maintenance/components/MaintToolbar.tsx
 * 목적: 시스템 상태 표시 (DCS/OPC · AI Core · Vision AI · 카메라 · 수신/분석 시각)
 * 설명: 오래된 데이터를 실시간처럼 보이지 않게 신선도를 표시하고, Read-Only
 *       비침습 감시 원칙을 안내한다.
 *       ※ 실시간 갱신은 시스템 전제이므로 on/off 토글을 두지 않는다.
 *       ※ 공장 선택은 쉘 헤더의 전역 선택 사용, 세부 필터는 각 카드 안에 둔다.
 * 주요 export: FreshnessBadge, ReadOnlyNotice
 * ============================================================================
 */
import { Icon } from '@/shared/ui/Icon';
import { useMaintStore } from '../store';

const S = {
  ok: 'green', delay: 'amber', down: 'red',
} as const;
const DCS_LABEL = { ok: 'DCS/OPC 수집 중', delay: 'DCS/OPC 지연', down: 'DCS/OPC 끊김' } as const;
const AI_LABEL = { ok: 'AI Core 정상', delay: 'AI 분석 지연', down: 'AI Core 오프라인' } as const;
const VI_LABEL = { ok: 'Vision AI 정상', delay: 'Vision AI 지연', down: 'Vision AI 오프라인' } as const;

function Pill({ tone, label, icon, title }: { tone: string; label: string; icon: string; title?: string }) {
  return (
    <span title={title} className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[0.72rem] font-semibold" style={{ background: `var(--${tone}-soft)`, color: `var(--${tone})` }}>
      <Icon name={icon} size={12} />
      {label}
    </span>
  );
}

export function FreshnessBadge() {
  const f = useMaintStore((s) => s.data.freshness);
  const loading = useMaintStore((s) => s.loading);
  const refresh = useMaintStore((s) => s.refresh);
  const camTone = f.camTotal === 0 ? 'neutral' : f.camOk === f.camTotal ? 'green' : 'amber';

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="tnum text-[0.78rem] text-[var(--fg-muted)]" title={`마지막 AI 분석 ${f.lastAi}`}>
        데이터 수신 {f.lastData} · AI 분석 {f.lastAi}
      </span>
      <Pill icon="network" tone={S[f.dcs]} label={DCS_LABEL[f.dcs]} title="DCS·OPC-UA·Modbus 데이터는 Read-Only로 수집합니다." />
      <Pill icon="cpu" tone={S[f.aiCore]} label={AI_LABEL[f.aiCore]} />
      <Pill icon="camera" tone={S[f.visionAi]} label={VI_LABEL[f.visionAi]} />
      <Pill icon="video" tone={camTone} label={`카메라 ${f.camOk}/${f.camTotal}`} />
      <button onClick={refresh} className="grid h-8 w-8 place-items-center rounded-lg border border-[var(--border)] text-[var(--fg-muted)] hover:bg-[var(--surface-2)]" aria-label="새로고침">
        <Icon name="refresh-cw" size={15} className={loading ? 'animate-spin' : ''} />
      </button>
    </div>
  );
}

/** Read-Only 비침습 감시 안내 (제목 아래 한 줄) */
export function ReadOnlyNotice() {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-md bg-[var(--surface-2)] px-1.5 py-0.5 text-[0.7rem] font-medium text-[var(--fg-muted)]"
      title="본 시스템은 DCS 제어에 개입하지 않는 Read-Only 감시 시스템입니다. AI는 정비를 권고하며 최종 판단은 현장 담당자가 수행합니다."
    >
      <Icon name="info" size={11} />
      Read-Only 감시 · AI는 권고만 수행
    </span>
  );
}
