/**
 * ============================================================================
 * 파일: src/modules/resource/components/ScenarioPanel.tsx
 * 목적: Mock 시나리오 전환 패널 (개발 환경 전용)
 * 설명: 정상/PVC 근접·초과/배터리 감지/금속 회수율 저하/Vision 이물 급증/로봇 실패/
 *       NIR·카메라·계량·MRV 이상/질량수지 불일치/장애·빈 데이터/대량 이벤트 등
 *       상태를 전환해 화면을 검증한다. import.meta.env.DEV에서만 노출. 각 시나리오는
 *       실제 데이터를 바꿔 화면이 달라지고, KPI↔목록 정합이 유지된다.
 * 주요 export: ScenarioPanel
 * ============================================================================
 */
import { useState } from 'react';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { useRcStore } from '../store';
import { SCENARIOS } from '../mock';

export function ScenarioPanel() {
  const scenario = useRcStore((s) => s.scenario);
  const setScenario = useRcStore((s) => s.setScenario);
  const [open, setOpen] = useState(false);

  if (!import.meta.env.DEV) return null;

  return (
    <div className="fixed bottom-4 right-4 z-30">
      {open ? (
        <div className="mb-2 max-h-[70vh] w-64 overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2 shadow-[var(--shadow-md)]">
          <div className="px-1 pb-1.5 text-[0.72rem] font-semibold text-[var(--fg-muted)]">Mock 시나리오</div>
          <div className="grid grid-cols-2 gap-1">
            {SCENARIOS.map((s) => (
              <button
                key={s.id}
                onClick={() => setScenario(s.id)}
                className={cn(
                  'rounded-md px-2 py-1.5 text-[0.74rem] font-medium transition-colors',
                  scenario === s.id ? 'bg-[var(--accent-soft)] text-[var(--accent)]' : 'text-[var(--fg-muted)] hover:bg-[var(--surface-2)]',
                )}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      ) : null}
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[0.78rem] font-semibold shadow-[var(--shadow-md)] hover:bg-[var(--surface-2)]"
      >
        <Icon name="sliders-horizontal" size={15} />
        시나리오
      </button>
    </div>
  );
}
