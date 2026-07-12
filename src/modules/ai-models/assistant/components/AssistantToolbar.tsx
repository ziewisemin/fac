/**
 * ============================================================================
 * 파일: src/modules/ai-models/assistant/components/AssistantToolbar.tsx
 * 목적: AI 비서 연결 상태 · 동기화 신선도 표시
 * 설명: AI 비서 사용 여부, LLM 연결, 백엔드 도구 연결, 검색 인덱스 상태와 마지막
 *       동기화 시각·최근 오류 수를 배지로 보여준다. 오래된 상태를 실시간처럼
 *       보이지 않게 하는 것이 목적이다. 새로고침 버튼을 포함한다.
 * 주요 export: FreshnessBadge
 * ============================================================================
 */
import { Icon } from '@/shared/ui/Icon';
import { useAssistantStore } from '../store';
import { ASSISTANT_STATE, LINK_STATE } from '../mock';

function Pill({ tone, label, icon }: { tone: string; label: string; icon: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[0.72rem] font-semibold" style={{ background: `var(--${tone}-soft)`, color: `var(--${tone})` }}>
      <Icon name={icon} size={12} />
      {label}
    </span>
  );
}

export function FreshnessBadge() {
  const status = useAssistantStore((s) => s.data.status);
  const state = useAssistantStore((s) => s.data.kpi.state);
  const loading = useAssistantStore((s) => s.loading);
  const refresh = useAssistantStore((s) => s.refresh);

  const st = ASSISTANT_STATE[state];

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="tnum text-[0.78rem] text-[var(--fg-muted)]">마지막 동기화 {status.lastSync}</span>
      <Pill icon={st.icon} tone={st.tone} label={`AI 비서 ${st.label}`} />
      <Pill icon="brain-circuit" tone={LINK_STATE[status.llm].tone} label={`LLM ${status.llm}`} />
      <Pill icon="network" tone={LINK_STATE[status.toolBackend].tone} label={`백엔드 도구 ${status.toolBackend}`} />
      <Pill icon="database" tone={LINK_STATE[status.searchIndex].tone} label={`검색 인덱스 ${status.searchIndex}`} />
      <Pill icon="alert-circle" tone={status.recentErrors > 0 ? 'red' : 'neutral'} label={`최근 오류 ${status.recentErrors}`} />
      <button onClick={refresh} className="grid h-8 w-8 place-items-center rounded-lg border border-[var(--border)] text-[var(--fg-muted)] hover:bg-[var(--surface-2)]" aria-label="새로고침">
        <Icon name="refresh-cw" size={15} className={loading ? 'animate-spin' : ''} />
      </button>
    </div>
  );
}
