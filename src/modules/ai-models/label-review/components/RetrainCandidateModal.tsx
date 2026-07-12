/**
 * ============================================================================
 * 파일: src/modules/ai-models/label-review/components/RetrainCandidateModal.tsx
 * 목적: 재학습 후보 등록 / 동결 검증셋 반영 모달
 * 설명:
 *   - retrain: 대상 모델·관련 클래스·관련 데이터셋·후보 건수·등록 사유를 확인하고
 *     재학습 후보로 등록한다. 등록 후 "학습 데이터 관리"로 이동해 재학습에 반영한다.
 *   - freeze: 검증셋 후보 여부·검토 완료 여부·클래스 균형·중복 여부를 점검하고 동결
 *     검증셋에 반영한다. 반영 후 동일하게 "학습 데이터 관리"로 이동한다.
 * 주요 export: RetrainCandidateModal
 * ============================================================================
 */
import { useMemo } from 'react';
import { Modal } from '@/shared/ui/Modal';
import { Icon } from '@/shared/ui/Icon';
import { useNavStore } from '@/core/router/navStore';
import { useReviewStore } from '../store';
import { CLASS, MODEL, OPEN_STATUS, type ReviewItem, type DetClass } from '../mock';

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] py-2 last:border-0">
      <span className="shrink-0 text-[0.78rem] text-[var(--fg-muted)]">{label}</span>
      <span className="min-w-0 text-right text-[0.8rem] font-medium">{children}</span>
    </div>
  );
}

function classDist(items: ReviewItem[]): [DetClass, number][] {
  const m = new Map<DetClass, number>();
  items.forEach((i) => { const c = i.workerVerdict ?? i.classLabel; m.set(c, (m.get(c) ?? 0) + 1); });
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}

export function RetrainCandidateModal() {
  const retrain = useReviewStore((s) => s.retrain);
  const close = useReviewStore((s) => s.closeRetrain);
  const allItems = useReviewStore((s) => s.data.items);
  const notify = useReviewStore((s) => s.notify);
  const navigate = useNavStore((s) => s.navigate);

  const targets = useMemo(() => (retrain ? allItems.filter((i) => retrain.ids.includes(i.id)) : []), [retrain, allItems]);
  if (!retrain) return null;

  const isFreeze = retrain.mode === 'freeze';
  const count = targets.length;
  const models = [...new Set(targets.map((i) => MODEL[i.modelKey].version))];
  const datasets = [...new Set(targets.map((i) => MODEL[i.modelKey].dataset))];
  const clsDist = classDist(targets);
  const reviewed = targets.filter((i) => !OPEN_STATUS.includes(i.status)).length;
  const dupNote = count > clsDist.length ? '동일 클래스 다수 — 중복 검토 권장' : '중복 낮음';
  const balanced = clsDist.length >= 2 ? '클래스 분포 양호' : '단일 클래스 편중';

  const submit = () => {
    notify(isFreeze ? `${count}건을 동결 검증셋에 반영 요청` : `${count}건을 재학습 후보로 등록`);
    close();
  };
  const goDatasets = () => {
    notify(isFreeze ? '동결 검증셋 반영 → 학습 데이터 관리로 이동' : '재학습 후보 → 학습 데이터 관리로 이동');
    close();
    navigate('datasets');
  };

  return (
    <Modal
      open onClose={close} widthClass="w-[500px]"
      title={<span className="flex items-center gap-2"><Icon name={isFreeze ? 'lock' : 'brain-circuit'} size={16} />{isFreeze ? '동결 검증셋 반영' : '재학습 후보 등록'}</span>}
      footer={
        <>
          <button onClick={close} className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-[0.84rem] font-medium hover:bg-[var(--surface-2)]">취소</button>
          <button onClick={submit} className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-[0.84rem] font-medium hover:bg-[var(--surface-2)]">{isFreeze ? '검증셋 반영' : '후보 등록'}</button>
          <button onClick={goDatasets} className="inline-flex items-center gap-1 rounded-lg px-3.5 py-2 text-[0.84rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>학습 데이터 관리로 이동<Icon name="arrow-right" size={14} /></button>
        </>
      }
    >
      <div className="grid gap-3">
        <div className="rounded-lg bg-[var(--surface-2)] px-3 py-2 text-[0.8rem] break-keep">
          {isFreeze
            ? '검토 완료된 항목을 재발 차단용 고정 검증셋에 반영합니다. 반영 후 학습 데이터 관리에서 검증셋 구성을 확인하세요.'
            : '검토·수정한 라벨을 모델 재학습 후보로 등록합니다. 등록 후 학습 데이터 관리에서 재학습에 반영하세요.'}
        </div>

        <div className="rounded-xl border border-[var(--border)] px-3 py-1">
          <Row label="대상 건수"><span className="tnum">{count}건</span></Row>
          <Row label="대상 모델">{models.join(', ') || '—'}</Row>
          <Row label="관련 클래스">
            <span className="flex flex-wrap justify-end gap-1">
              {clsDist.slice(0, 4).map(([c, n]) => (
                <span key={c} className="tnum inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[0.72rem] font-semibold" style={{ background: `var(--${CLASS[c].tone}-soft)`, color: `var(--${CLASS[c].tone})` }}>{CLASS[c].label} {n}</span>
              ))}
            </span>
          </Row>
          <Row label="관련 데이터셋"><span className="tnum text-[0.76rem]">{datasets.join(', ') || '—'}</span></Row>
          {isFreeze ? (
            <>
              <Row label="검토 완료 여부"><span className="tnum">{reviewed}/{count}건</span></Row>
              <Row label="클래스 균형">{balanced}</Row>
              <Row label="중복 여부">{dupNote}</Row>
            </>
          ) : null}
        </div>

        <div>
          <label className="mb-1 block text-[0.76rem] font-semibold">{isFreeze ? '반영 사유' : '등록 사유'}</label>
          <textarea rows={2} defaultValue={isFreeze ? '재발 오탐 차단용 고정 검증셋 반영' : '검토 완료 라벨 기반 재학습 후보 등록'} className="w-full resize-none rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-[0.78rem] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/40" />
        </div>
      </div>
    </Modal>
  );
}
