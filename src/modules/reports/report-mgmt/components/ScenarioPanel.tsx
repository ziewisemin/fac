/**
 * ============================================================================
 * 파일: src/modules/reports/report-mgmt/components/ScenarioPanel.tsx
 * 목적: 보고서 관리 Mock 시나리오 전환 패널 (개발 환경 전용)
 * 설명: 정상/생성 중/검토·승인 대기/수정 요청/생성 실패/데이터 부족/메일 실패/저장소
 *       장애/대량/빈/API 오프라인을 전환해 화면을 검증한다. import.meta.env.DEV 전용.
 * 주요 export: ScenarioPanel
 * ============================================================================
 */
import { useState } from 'react';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { useReportStore } from '../store';
import { SCENARIOS } from '../mock';

export function ScenarioPanel() {
  const scenario = useReportStore((s) => s.scenario);
  const setScenario = useReportStore((s) => s.setScenario);
  const [open, setOpen] = useState(false);
  if (!import.meta.env.DEV) return null;
  return (
    <div className="fixed bottom-4 right-4 z-30">
      {open ? (
        <div className="mb-2 w-56 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2 shadow-[var(--shadow-md)]">
          <div className="px-1 pb-1.5 text-[0.72rem] font-semibold text-[var(--fg-muted)]">보고서 관리 시나리오</div>
          <div className="grid grid-cols-2 gap-1">
            {SCENARIOS.map((s) => (
              <button key={s.id} onClick={() => setScenario(s.id)} className={cn('rounded-md px-2 py-1.5 text-[0.74rem] font-medium transition-colors', scenario === s.id ? 'bg-[var(--accent-soft)] text-[var(--accent)]' : 'text-[var(--fg-muted)] hover:bg-[var(--surface-2)]')}>{s.label}</button>
            ))}
          </div>
        </div>
      ) : null}
      <button onClick={() => setOpen((o) => !o)} className="ml-auto flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] shadow-[var(--shadow-md)] hover:text-[var(--fg)]" aria-label="시나리오 전환">
        <Icon name={open ? 'x' : 'flask-conical'} size={18} />
      </button>
    </div>
  );
}
