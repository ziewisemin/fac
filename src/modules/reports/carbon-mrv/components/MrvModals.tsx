/**
 * ============================================================================
 * 파일: src/modules/reports/carbon-mrv/components/MrvModals.tsx
 * 목적: MRV 확인 모달 + 완전성 부족 항목 모달 + 시나리오 패널
 * 설명: 위험 액션(검증 완료·확정) 확인 모달, 데이터 완전성 클릭 시 누락 항목 목록
 *       모달, 개발용 Mock 시나리오 전환 패널을 제공한다.
 * 주요 export: ConfirmModal, GapModal, ScenarioPanel
 * ============================================================================
 */
import { useState } from 'react';
import { Modal } from '@/shared/ui/Modal';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { useMrvStore } from '../store';
import { SCENARIOS } from '../mock';

export function ConfirmModal() {
  const confirm = useMrvStore((s) => s.confirm);
  const close = useMrvStore((s) => s.closeConfirm);
  if (!confirm) return null;
  return (
    <Modal open onClose={close} widthClass="w-[420px]"
      title={<span className="flex items-center gap-2"><Icon name={confirm.danger ? 'alert-octagon' : 'shield-check'} size={16} style={{ color: confirm.danger ? 'var(--red)' : 'var(--accent)' }} />{confirm.title}</span>}
      footer={<div className="flex justify-end gap-2">
        <button onClick={close} className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-[0.82rem] font-medium hover:bg-[var(--surface-2)]">취소</button>
        <button onClick={() => { confirm.onOk(); close(); }} className="rounded-lg px-3.5 py-2 text-[0.82rem] font-semibold text-[var(--accent-fg)]" style={{ background: confirm.danger ? 'var(--red)' : 'var(--accent)' }}>확인</button>
      </div>}>
      <p className="text-[0.84rem] text-[var(--fg-muted)]">{confirm.desc}</p>
    </Modal>
  );
}

export function GapModal() {
  const gapId = useMrvStore((s) => s.gapModalId);
  const calcs = useMrvStore((s) => s.data.calcs);
  const close = useMrvStore((s) => s.closeGap);
  const openCalc = useMrvStore((s) => s.openCalc);
  if (!gapId) return null;

  // 완전성 부족 항목이 있는 전체 산정을 모아 보여준다(대시보드 KPI 클릭 진입)
  const withGaps = calcs.filter((c) => c.gaps.length > 0 || c.completenessPct < 90);
  return (
    <Modal open onClose={close} widthClass="w-[520px]" bodyMaxHeight="70vh"
      title={<span className="flex items-center gap-2"><Icon name="database" size={16} />데이터 완전성 · 부족 항목</span>}>
      <div className="grid gap-2">
        {withGaps.length > 0 ? withGaps.map((c) => (
          <div key={c.id} className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
            <button onClick={() => { close(); openCalc(c.id, 'quality'); }} className="flex w-full items-center justify-between gap-2 text-left">
              <span className="tnum text-[0.82rem] font-medium">{c.id} · {c.plant}</span>
              <span className="inline-flex items-center gap-1 text-[0.78rem] font-semibold" style={{ color: c.completenessPct >= 90 ? 'var(--green)' : 'var(--amber)' }}>{c.completenessPct}%<Icon name="arrow-up-right" size={12} /></span>
            </button>
            {c.gaps.length > 0 ? (
              <ul className="mt-1.5 grid gap-1">
                {c.gaps.map((g, i) => (
                  <li key={i} className="flex items-start gap-1.5 text-[0.76rem] text-[var(--fg-muted)]">
                    <Icon name={g.kind === 'missing' ? 'alert-octagon' : g.kind === 'estimated' ? 'eye' : 'clock'} size={12} className="mt-0.5 shrink-0" style={{ color: g.kind === 'missing' ? 'var(--red)' : 'var(--amber)' }} />
                    <span><span className="font-medium text-[var(--fg)]">{g.label}</span> · {g.detail}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="mt-1 text-[0.74rem] text-[var(--fg-subtle)]">개별 누락 항목 없음 (완전성 기준 근접)</p>}
          </div>
        )) : <p className="py-6 text-center text-[0.84rem] text-[var(--fg-muted)]">완전성 부족 항목이 없습니다.</p>}
        <p className="flex items-center gap-1.5 text-[0.72rem] text-[var(--fg-subtle)]"><Icon name="info" size={12} />항목을 클릭하면 해당 산정의 데이터 품질 탭으로 이동합니다.</p>
      </div>
    </Modal>
  );
}

export function ScenarioPanel() {
  const scenario = useMrvStore((s) => s.scenario);
  const setScenario = useMrvStore((s) => s.setScenario);
  const [open, setOpen] = useState(false);
  if (!import.meta.env.DEV) return null;
  return (
    <div className="fixed bottom-4 right-4 z-30">
      {open ? (
        <div className="mb-2 w-60 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2 shadow-[var(--shadow-md)]">
          <div className="px-1 pb-1.5 text-[0.72rem] font-semibold text-[var(--fg-muted)]">탄소 MRV 시나리오</div>
          <div className="grid grid-cols-2 gap-1">
            {SCENARIOS.map((s) => (
              <button key={s.id} onClick={() => setScenario(s.id)} className={cn('rounded-md px-2 py-1.5 text-[0.72rem] font-medium transition-colors', scenario === s.id ? 'bg-[var(--accent-soft)] text-[var(--accent)]' : 'text-[var(--fg-muted)] hover:bg-[var(--surface-2)]')}>{s.label}</button>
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
