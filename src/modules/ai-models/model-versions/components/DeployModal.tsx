/**
 * ============================================================================
 * 파일: src/modules/ai-models/model-versions/components/DeployModal.tsx
 * 목적: 모델 배포 요청 확인 모달 (즉시 배포 금지 — 항상 확인 단계를 거친다)
 * 설명: 배포 대상·현재 운영 모델·대상 범위·영향 장치·예상 중단·성능 차이·검증 결과·
 *       승인 상태·롤백 가능 여부를 요약하고, 배포 사유·승인자·실패 시 자동 롤백·배포
 *       방식을 입력받는다. 제출 시 배포 상태를 '배포 중'으로 갱신하고 확인 메시지를
 *       띄운다. Mock 단계에서는 실제 배포 없이 상태만 갱신한다.
 * 주요 export: DeployModal
 * ============================================================================
 */
import { useEffect, useState } from 'react';
import { Modal } from '@/shared/ui/Modal';
import { DateField } from '@/shared/ui/DateField';
import { StatusPill } from '@/shared/ui/StatusPill';
import { Icon } from '@/shared/ui/Icon';
import { useModelStore } from '../store';
import { VAL_STATE, DEV_STATE } from '../mock';

const APPROVERS = ['이비전 (AI팀장)', '박모델 (모델 검증 책임)', '정검증 (품질 책임)', '최배포 (운영 책임)'];
const METHODS = ['전체 배포 (무중단 핫스왑)', '일부 배포 (지정 라인)', '시험 배포 (섀도우)', '카나리 배포 (20%→100%)', 'A/B 배포', '예약 배포'];

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] py-2 last:border-0">
      <span className="text-[0.78rem] text-[var(--fg-muted)]">{label}</span>
      <span className="text-[0.82rem] font-medium break-keep text-right">{children}</span>
    </div>
  );
}

export function DeployModal() {
  const id = useModelStore((s) => s.deployModelId);
  const models = useModelStore((s) => s.data.models);
  const close = useModelStore((s) => s.closeDeploy);
  const setDeployState = useModelStore((s) => s.setDeployState);
  const notify = useModelStore((s) => s.notify);
  const [reason, setReason] = useState('');
  const [approver, setApprover] = useState('');
  const [autoRollback, setAutoRollback] = useState(true);
  const [method, setMethod] = useState(METHODS[3]);
  const [schedule, setSchedule] = useState('');

  useEffect(() => { setReason(''); setApprover(''); setAutoRollback(true); setMethod(METHODS[3]); setSchedule(''); }, [id]);

  if (!id) return null;
  const m = models.find((x) => x.id === id);
  if (!m) return null;

  // 현재 운영 모델 = 같은 도메인·유형으로 배포 완료된 다른 모델
  const current = models.find((x) => x.id !== m.id && x.domain === m.domain && x.type === m.type && x.deployState === 'deployed');
  const perfDiff = m.metrics[0] ? `${m.metric.name} ${m.metric.value} (검증)` : '—';
  const canRollback = m.prevVersion != null;

  const submit = () => {
    setDeployState(m.id, 'deploying', 'deployed');
    notify(`${m.label} v${m.version} 배포가 요청되었습니다 (배포 중).`);
    close();
  };

  const input = 'h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[0.86rem] focus:border-[var(--accent)] focus:outline-none';

  return (
    <Modal
      open onClose={close} title="배포 요청 확인" widthClass="w-[600px]"
      footer={
        <>
          <button onClick={close} className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-[0.84rem] font-medium hover:bg-[var(--surface-2)]">취소</button>
          <button onClick={submit} className="rounded-lg px-3.5 py-2 text-[0.84rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>배포 요청</button>
        </>
      }
    >
      <div className="grid gap-3.5">
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1">
          <Row label="배포 모델"><span className="tnum">{m.fullId}</span></Row>
          <Row label="현재 운영 모델"><span className="tnum">{current ? `${current.id}:v${current.version}` : '신규 (기존 운영 모델 없음)'}</span></Row>
          <Row label="대상 범위">{m.deploy.scope}</Row>
          <Row label="영향받는 장치 수"><span className="tnum">{m.deploy.impactDevices}대</span></Row>
          <Row label="예상 중단 시간">{m.deploy.downtime}</Row>
          <Row label="성능 차이"><span className="tnum">{perfDiff}</span></Row>
          <Row label="검증 결과"><StatusPill tone={VAL_STATE[m.valState].tone as never}>{VAL_STATE[m.valState].label}</StatusPill></Row>
          <Row label="승인 상태"><StatusPill tone={DEV_STATE[m.devState].tone as never}>{DEV_STATE[m.devState].label}</StatusPill></Row>
          <Row label="롤백 가능 여부">
            <span className="inline-flex items-center gap-1.5" style={{ color: canRollback ? 'var(--green)' : 'var(--amber)' }}>
              <Icon name={canRollback ? 'check-circle' : 'alert-circle'} size={14} />
              {canRollback ? `가능 (v${m.prevVersion})` : '이전 버전 없음'}
            </span>
          </Row>
        </div>

        {m.valState !== 'passed' ? (
          <div className="flex items-center gap-2 rounded-lg border border-[var(--amber)]/40 bg-[var(--amber-soft)] px-3 py-2 text-[0.8rem] font-medium">
            <Icon name="alert-triangle" size={15} className="text-[var(--amber)]" />
            검증이 완료되지 않았습니다 ({VAL_STATE[m.valState].label}). 배포 시 위험을 확인하세요.
          </div>
        ) : null}

        <div className="grid gap-3.5 sm:grid-cols-2">
          <label className="grid gap-1.5">
            <span className="text-[0.78rem] font-medium text-[var(--fg-muted)]">배포 방식</span>
            <select value={method} onChange={(e) => setMethod(e.target.value)} className={input}>
              {METHODS.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          </label>
          <label className="grid gap-1.5">
            <span className="text-[0.78rem] font-medium text-[var(--fg-muted)]">승인자</span>
            <select value={approver} onChange={(e) => setApprover(e.target.value)} className={input}>
              <option value="">선택</option>
              {APPROVERS.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          </label>
          {method === '예약 배포' ? (
            <label className="grid gap-1.5">
              <span className="text-[0.78rem] font-medium text-[var(--fg-muted)]">예약 일시</span>
              <DateField type="datetime-local" value={schedule} onChange={setSchedule} />
            </label>
          ) : null}
          <label className="grid gap-1.5 sm:col-span-2">
            <span className="text-[0.78rem] font-medium text-[var(--fg-muted)]">배포 사유</span>
            <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2} className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[0.86rem] focus:border-[var(--accent)] focus:outline-none" />
          </label>
          <label className="flex items-center gap-2 sm:col-span-2">
            <input type="checkbox" checked={autoRollback} onChange={(e) => setAutoRollback(e.target.checked)} className="h-4 w-4 accent-[var(--accent)]" />
            <span className="text-[0.82rem]">배포 실패 시 이전 버전으로 자동 롤백</span>
          </label>
        </div>
      </div>
    </Modal>
  );
}
