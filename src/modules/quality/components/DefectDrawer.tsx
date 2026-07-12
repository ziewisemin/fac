/**
 * ============================================================================
 * 파일: src/modules/quality/components/DefectDrawer.tsx
 * 목적: 불량 상세 드로어 (이미지 비교 · 상세 정보 · 처리 이력 · 조치 액션)
 * 설명: 즉시 확인/최근 불량 목록에서 항목을 열면 표시된다. 원본/AI 판정/정상 기준
 *       이미지를 전환하고, 정상·불량 판정 및 재검·격리·배정·작업지시·오탐 등
 *       후속 조치로 연결한다.
 * 주요 export: DefectDrawer
 * ============================================================================
 */
import { useState } from 'react';
import { Drawer } from '@/shared/ui/Drawer';
import { StatusPill } from '@/shared/ui/StatusPill';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { useQualityStore, type ModalKind } from '../store';
import { DefectImage, type ImageView } from './DefectImage';
import { SEVERITY, DEFECT_STATUS, type Defect } from '../mock';

/** AI 신뢰도 등급 */
function confidenceGrade(v: number): { label: string; tone: string } {
  if (v >= 90) return { label: '높음', tone: 'green' };
  if (v >= 70) return { label: '검토 권장', tone: 'amber' };
  return { label: '판정 보류', tone: 'red' };
}

const VIEWS: { id: ImageView; label: string }[] = [
  { id: 'original', label: '원본' },
  { id: 'ai', label: 'AI 판정' },
  { id: 'ref', label: '정상 기준' },
];

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-0.5">
      <span className="text-[0.72rem] text-[var(--fg-subtle)]">{label}</span>
      <span className="text-[0.84rem] font-medium">{value}</span>
    </div>
  );
}

function ActionBtn({ label, icon, tone, onClick }: { label: string; icon: string; tone?: 'accent' | 'red' | 'green'; onClick: () => void }) {
  const style =
    tone === 'red'
      ? { background: 'var(--red-soft)', color: 'var(--red)' }
      : tone === 'green'
        ? { background: 'var(--green-soft)', color: 'var(--green)' }
        : tone === 'accent'
          ? { background: 'var(--accent)', color: 'var(--accent-fg)' }
          : undefined;
  return (
    <button
      onClick={onClick}
      style={style}
      className={cn(
        'inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-[0.8rem] font-medium',
        !style && 'border border-[var(--border)] hover:bg-[var(--surface-2)]',
      )}
    >
      <Icon name={icon} size={14} strokeWidth={2} />
      {label}
    </button>
  );
}

export function DefectDrawer() {
  const id = useQualityStore((s) => s.drawerDefectId);
  const defects = useQualityStore((s) => s.data.defects);
  const close = useQualityStore((s) => s.closeDefect);
  const openModal = useQualityStore((s) => s.openModal);
  const update = useQualityStore((s) => s.updateDefect);
  const notify = useQualityStore((s) => s.notify);
  const [view, setView] = useState<ImageView>('ai');

  const defect = defects.find((d) => d.id === id);
  if (!defect) return <Drawer open={false} onClose={close} title="" children={null} />;

  const sev = SEVERITY[defect.severity];
  const st = DEFECT_STATUS[defect.status];
  const grade = confidenceGrade(defect.aiConfidence);

  return (
    <Drawer
      open
      onClose={close}
      title={
        <span className="flex items-center gap-2">
          {defect.type}
          <StatusPill tone={sev.tone as never}>{sev.label}</StatusPill>
        </span>
      }
      subtitle={`${defect.productCode} · LOT ${defect.lot} · ${defect.time} 감지`}
      footer={<QuickActions defect={defect} openModal={openModal} update={update} notify={notify} />}
    >
      {/* 상태 */}
      <div className="mb-4 flex items-center gap-2">
        <StatusPill tone={st.tone as never}>{st.label}</StatusPill>
        <span className="text-[0.76rem] text-[var(--fg-subtle)]">발생 {defect.elapsedMin}분 경과</span>
      </div>

      {/* 이미지 + 뷰 전환 */}
      <div className="mb-2 inline-flex rounded-lg bg-[var(--surface-2)] p-0.5">
        {VIEWS.map((v) => (
          <button
            key={v.id}
            onClick={() => setView(v.id)}
            className={cn(
              'rounded-md px-2.5 py-1 text-[0.78rem] font-medium',
              view === v.id ? 'bg-[var(--surface)] text-[var(--fg)] shadow-[var(--shadow-sm)]' : 'text-[var(--fg-muted)]',
            )}
          >
            {v.label}
          </button>
        ))}
      </div>
      <DefectImage defect={defect} view={view} camera={defect.station} />

      {/* AI 판정 정보 */}
      <div className="mt-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
        <div className="mb-2.5 flex items-center justify-between">
          <span className="text-[0.82rem] font-semibold">AI 판정</span>
          <StatusPill tone={grade.tone as never}>{`신뢰도 ${grade.label}`}</StatusPill>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Info label="AI 판정 결과" value={defect.aiResult} />
          <Info label="AI 신뢰도" value={`${defect.aiConfidence}%`} />
          <Info label="모델" value={`${defect.model} ${defect.modelVersion}`} />
          <Info label="결함 크기" value={defect.defectSize ?? '-'} />
          <Info label="감지 위치" value={defect.defectPos ?? '-'} />
          <Info label="검사 시각" value={defect.serverTime} />
        </div>
      </div>

      {/* 상세 정보 */}
      <div className="mt-3 grid grid-cols-2 gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
        <Info label="제품명" value={defect.product} />
        <Info label="제품 코드" value={defect.productCode} />
        <Info label="LOT" value={defect.lot} />
        <Info label="검사 설비" value={defect.station} />
        <Info label="담당자" value={defect.assignee ?? '미지정'} />
        <Info label="불량 유형" value={defect.type} />
      </div>

      {/* 처리 이력 */}
      <div className="mt-3">
        <div className="mb-2 text-[0.82rem] font-semibold">처리 이력</div>
        <ol className="grid gap-2.5 border-l border-[var(--border)] pl-4">
          {[
            { t: defect.time, label: `AI 최초 감지 · ${defect.aiResult} ${defect.aiConfidence}%` },
            { t: defect.serverTime, label: '서버 수신' },
            ...(defect.assignee ? [{ t: '-', label: `담당자 배정 · ${defect.assignee}` }] : []),
            { t: '현재', label: `상태: ${st.label}` },
          ].map((h, i) => (
            <li key={i} className="relative text-[0.8rem]">
              <span className="absolute -left-[21px] top-1 h-2 w-2 rounded-full bg-[var(--accent)]" />
              <span className="tnum mr-2 text-[var(--fg-subtle)]">{h.t}</span>
              {h.label}
            </li>
          ))}
        </ol>
      </div>
    </Drawer>
  );
}

/** 하단 액션 버튼들 */
function QuickActions({
  defect,
  openModal,
  update,
  notify,
}: {
  defect: Defect;
  openModal: (kind: ModalKind, id?: string) => void;
  update: (id: string, patch: Partial<Defect>) => void;
  notify: (m: string) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-2">
      <ActionBtn label="정상 판정" icon="check-circle" tone="green" onClick={() => { update(defect.id, { status: 'normalRejudged' }); notify('정상으로 판정되었습니다.'); }} />
      <ActionBtn label="불량 확정" icon="alert-triangle" tone="red" onClick={() => { update(defect.id, { status: 'confirmed' }); notify('불량으로 확정되었습니다.'); }} />
      <ActionBtn label="재검 요청" icon="refresh-cw" onClick={() => openModal('recheck', defect.id)} />
      <ActionBtn label="제품 격리" icon="shield-off" onClick={() => openModal('isolate', defect.id)} />
      <ActionBtn label="출하 보류" icon="alert-triangle" onClick={() => openModal('shipHold', defect.id)} />
      <ActionBtn label="담당자 배정" icon="user" onClick={() => openModal('assign', defect.id)} />
      <ActionBtn label="작업 지시" icon="clipboard-list" onClick={() => openModal('workorder', defect.id)} />
      <ActionBtn label="오탐 등록" icon="brain-circuit" onClick={() => openModal('falsePositive', defect.id)} />
    </div>
  );
}
