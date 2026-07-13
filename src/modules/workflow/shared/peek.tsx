/**
 * ============================================================================
 * 파일: src/modules/workflow/shared/peek.tsx
 * 목적: 조치·자동화 공용 상세 미리보기 모달 (페이지 이동 없이 연결 항목 확인)
 * 설명: 진행 중 보고의 대상 이벤트·작업 지시, 실행 이력의 대상, 규칙이 생성한 작업
 *       지시 등 연결 항목을 클릭하면 해당 항목만 담은 모달을 띄운다. 페이지를 벗어나지
 *       않고 지정된 내용만 확인하며, 필요할 때만 "모듈에서 열기"로 원본 모듈로 이동한다.
 *       상세 값은 종류·ID에서 Mock으로 파생한다(실제 연동 시 통합 API로 대체).
 * 주요 export: PeekModal, type PeekTarget
 * ============================================================================
 */
import { Modal } from '@/shared/ui/Modal';
import { Icon } from '@/shared/ui/Icon';
import { useNavStore } from '@/core/router/navStore';
import { WfBadge, type Tone } from './bits';

export type PeekKind = '이벤트' | '작업 지시' | '설비' | 'LOT' | '카메라' | '배출구' | '선별 라인';
export interface PeekTarget { kind: PeekKind; id: string; module?: string; risk?: string; sub?: string }

const KIND_META: Record<PeekKind, { icon: string; tone: Tone; module: string }> = {
  '이벤트': { icon: 'siren', tone: 'red', module: 'event-inbox' },
  '작업 지시': { icon: 'clipboard-list', tone: 'blue', module: 'work-orders' },
  '설비': { icon: 'activity', tone: 'blue', module: 'maintenance' },
  'LOT': { icon: 'boxes', tone: 'violet', module: 'quality' },
  '카메라': { icon: 'camera', tone: 'blue', module: 'quality' },
  '배출구': { icon: 'wind', tone: 'green', module: 'environment' },
  '선별 라인': { icon: 'recycle', tone: 'amber', module: 'resource' },
};

interface Row { label: string; value: string; strong?: boolean }

function buildRows(t: PeekTarget): { headline: string; rows: Row[]; note?: string } {
  switch (t.kind) {
    case '이벤트':
      return { headline: t.risk || 'HIGH', rows: [
        { label: '위험도', value: t.risk || 'HIGH', strong: true }, { label: 'AI 판정', value: '이상 징후 감지' }, { label: 'AI 신뢰도', value: '84%' },
        { label: '발생 시각', value: '07-12 08:38' }, { label: '연결 상태', value: t.sub || '보고/작업 연결됨' },
      ], note: '원인 후보는 확정 원인이 아니며 현장 확인이 필요합니다.' };
    case '작업 지시':
      return { headline: '진행 중', rows: [
        { label: '상태', value: t.sub || '진행 중', strong: true }, { label: '우선순위', value: 'P1 긴급' }, { label: '담당자', value: '박정비 (보전팀)' },
        { label: '작업 기한', value: '오늘 18:00 · 3시간 남음' }, { label: '도메인', value: '예지 보전' },
      ], note: '작업 완료 결과는 원본 이벤트 상태에 반영됩니다.' };
    case '설비':
      return { headline: '주의', rows: [
        { label: '설비 상태', value: '주의 (진동 상승)', strong: true }, { label: 'Health', value: '62 / 100' }, { label: 'RUL 예측', value: '약 26일' }, { label: '위치', value: '소성 공정 · 라인 A' },
      ] };
    case 'LOT':
      return { headline: '출하 보류 검토', rows: [
        { label: '제품', value: '리튬 양극재 A' }, { label: '수량', value: '1,200 EA' }, { label: '불량 판정', value: '라벨 오인식 3건', strong: true }, { label: '상태', value: '출하 보류 검토 중' },
      ] };
    case '카메라':
      return { headline: '정상', rows: [
        { label: '위치', value: '검사 스테이션 RX-2' }, { label: '해상도', value: '4K · 30fps' }, { label: '연결 상태', value: '정상', strong: true }, { label: '최근 프레임', value: '2초 전' },
      ] };
    case '배출구':
      return { headline: '기준 이내', rows: [
        { label: '배출 항목', value: '먼지 · SOx · NOx' }, { label: '현재값/기준', value: '먼지 42 / 50 mg/m³', strong: true }, { label: '차압', value: '2.1 kPa (상승)' },
      ] };
    case '선별 라인':
      return { headline: '점검 대기', rows: [
        { label: '처리량', value: '18.4 t/h' }, { label: '선별 순도', value: '94.2%', strong: true }, { label: '이상', value: '스크류 이물 끼임' },
      ] };
  }
}

export function PeekModal({ target, onClose }: { target: PeekTarget | null; onClose: () => void }) {
  const navigate = useNavStore((s) => s.navigate);
  if (!target) return null;
  const meta = KIND_META[target.kind];
  const module = target.module ?? meta.module;
  const { headline, rows, note } = buildRows(target);
  const go = () => { onClose(); navigate(module); };

  return (
    <Modal open onClose={onClose} widthClass="w-[460px]"
      title={<span className="flex items-center gap-2"><Icon name={meta.icon} size={16} className="text-[var(--fg-muted)]" /><span className="text-[0.82rem] text-[var(--fg-subtle)]">{target.kind}</span><span className="tnum">{target.id}</span></span>}
      footer={<>
        <button onClick={onClose} className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-[0.84rem] font-medium hover:bg-[var(--surface-2)]">닫기</button>
        <button onClick={go} className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-[0.84rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}><Icon name="arrow-up-right" size={14} />모듈에서 열기</button>
      </>}>
      <div className="grid gap-3">
        <div><WfBadge tone={meta.tone} icon={meta.icon}>{headline}</WfBadge></div>
        <div className="divide-y divide-[var(--border)] overflow-hidden rounded-xl border border-[var(--border)]">
          {rows.map((r) => (
            <div key={r.label} className="flex items-center justify-between gap-3 px-3 py-2 text-[0.83rem]">
              <span className="shrink-0 text-[var(--fg-subtle)]">{r.label}</span>
              <span className={`min-w-0 truncate text-right ${r.strong ? 'font-semibold' : 'font-medium'}`}>{r.value}</span>
            </div>
          ))}
        </div>
        {note ? <p className="flex items-start gap-1.5 text-[0.74rem] text-[var(--fg-subtle)] break-keep"><Icon name="info" size={13} className="mt-0.5 shrink-0" />{note}</p> : null}
      </div>
    </Modal>
  );
}
