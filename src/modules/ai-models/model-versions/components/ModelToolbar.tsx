/**
 * ============================================================================
 * 파일: src/modules/ai-models/model-versions/components/ModelToolbar.tsx
 * 목적: 시스템 연결 상태 · 데이터 신선도 표시
 * 설명: 마지막 동기화 시각과 AI Core·모델 저장소·추론 서버 연결 상태를 배지로
 *       보여준다. 오래된 데이터를 실시간처럼 보이지 않게 하는 것이 목적이다.
 *       ※ 실시간 갱신은 시스템 전제이므로 on/off 토글을 두지 않고 새로고침 버튼만
 *       제공한다. 세부 필터는 각 카드 안에 둔다.
 * 주요 export: FreshnessBadge
 * ============================================================================
 */
import { Icon } from '@/shared/ui/Icon';
import { useModelStore } from '../store';
import { CONN } from '../mock';

function Pill({ tone, label, icon }: { tone: string; label: string; icon: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[0.72rem] font-semibold" style={{ background: `var(--${tone}-soft)`, color: `var(--${tone})` }}>
      <Icon name={icon} size={12} />
      {label}
    </span>
  );
}

export function FreshnessBadge() {
  const { lastSync, aiCore, registry, inferServer } = useModelStore((s) => s.data.freshness);
  const loading = useModelStore((s) => s.loading);
  const refresh = useModelStore((s) => s.refresh);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="tnum text-[0.78rem] text-[var(--fg-muted)]">마지막 동기화 {lastSync}</span>
      <Pill icon="brain-circuit" tone={CONN[aiCore].tone} label={`AI Core ${CONN[aiCore].label}`} />
      <Pill icon="database" tone={CONN[registry].tone} label={`모델 저장소 ${CONN[registry].label}`} />
      <Pill icon="cpu" tone={CONN[inferServer].tone} label={`추론 서버 ${CONN[inferServer].label}`} />
      <button onClick={refresh} className="grid h-8 w-8 place-items-center rounded-lg border border-[var(--border)] text-[var(--fg-muted)] hover:bg-[var(--surface-2)]" aria-label="새로고침">
        <Icon name="refresh-cw" size={15} className={loading ? 'animate-spin' : ''} />
      </button>
    </div>
  );
}
