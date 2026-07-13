/**
 * ============================================================================
 * 파일: src/modules/workflow/work-orders/components/AssignModal.tsx
 * 목적: 담당자 배정 모달
 * 설명: 담당자 후보를 근무 여부·현재 작업 수·숙련 분야·예상 가능 시각과 함께 보여주고
 *       선택해 배정한다. 근무 중이 아닌 후보는 대체 담당자로 안내한다.
 * 주요 export: AssignModal
 * ============================================================================
 */
import { useState } from 'react';
import { Modal } from '@/shared/ui/Modal';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { WfBadge } from '../../shared/bits';
import { useWoStore } from '../store';

interface Candidate { name: string; dept: string; onDuty: boolean; load: number; skill: string; avail: string }
const CANDIDATES: Candidate[] = [
  { name: '박정비', dept: '보전팀', onDuty: true, load: 2, skill: '회전기계·베어링', avail: '즉시' },
  { name: '한보전', dept: '보전팀', onDuty: true, load: 1, skill: '전기·계장', avail: '즉시' },
  { name: '정품질', dept: '품질팀', onDuty: true, load: 3, skill: '비전 검사', avail: '11:00' },
  { name: '정환경', dept: '환경팀', onDuty: true, load: 1, skill: '집진·배출', avail: '즉시' },
  { name: '최안전', dept: '안전관리', onDuty: false, load: 0, skill: '안전 점검', avail: '야간 당직' },
  { name: '오운영', dept: '운영팀', onDuty: true, load: 2, skill: '선별·설비', avail: '즉시' },
];

export function AssignModal() {
  const id = useWoStore((s) => s.assignForId);
  const order = useWoStore((s) => s.data.orders.find((o) => o.id === s.assignForId) ?? null);
  const close = useWoStore((s) => s.closeAssign);
  const assign = useWoStore((s) => s.assign);
  const [q, setQ] = useState('');
  const [picked, setPicked] = useState<Candidate | null>(null);

  if (!id || !order) return null;
  const list = CANDIDATES.filter((c) => `${c.name} ${c.dept} ${c.skill}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <Modal open onClose={close} widthClass="w-[560px]" title={<span className="flex items-center gap-2"><Icon name="user-plus" size={16} />담당자 배정</span>}
      footer={<>
        <button onClick={close} className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-[0.84rem] font-medium hover:bg-[var(--surface-2)]">취소</button>
        <button onClick={() => picked && assign(order.id, picked.name, picked.dept)} disabled={!picked}
          className="rounded-lg px-3.5 py-2 text-[0.84rem] font-semibold text-[var(--accent-fg)] disabled:opacity-40" style={{ background: 'var(--accent)' }}>배정</button>
      </>}>
      <div className="grid gap-3">
        <div className="rounded-lg bg-[var(--surface-2)] px-3 py-2 text-[0.8rem] text-[var(--fg-muted)] break-keep">{order.id} · {order.title}</div>
        <div className="flex h-9 items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5">
          <Icon name="search" size={14} className="text-[var(--fg-subtle)]" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="담당자·부서·숙련 분야 검색" className="w-full bg-transparent text-[0.82rem] outline-none" />
        </div>
        <div className="grid max-h-[46vh] gap-1.5 overflow-y-auto">
          {list.map((c) => (
            <button key={c.name} onClick={() => setPicked(c)}
              className={cn('flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors',
                picked?.name === c.name ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : 'border-[var(--border)] hover:bg-[var(--surface-2)]')}>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[0.86rem] font-medium">{c.name}<span className="text-[0.72rem] font-normal text-[var(--fg-subtle)]">{c.dept}</span></div>
                <div className="mt-0.5 text-[0.74rem] text-[var(--fg-muted)]">{c.skill} · 현재 작업 {c.load}건 · 가능 {c.avail}</div>
              </div>
              {c.onDuty ? <WfBadge tone="green" icon="check">근무 중</WfBadge> : <WfBadge tone="neutral" icon="moon">비번</WfBadge>}
            </button>
          ))}
          {!list.length ? <div className="py-6 text-center text-[0.82rem] text-[var(--fg-muted)]">검색 결과가 없습니다.</div> : null}
        </div>
      </div>
    </Modal>
  );
}
