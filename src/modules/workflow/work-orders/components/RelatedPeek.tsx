/**
 * ============================================================================
 * 파일: src/modules/workflow/work-orders/components/RelatedPeek.tsx
 * 목적: 관련 대상·관련 이벤트 상세 미리보기 모달 (페이지 이동 없이 확인)
 * 설명: 개요의 관련 대상 칩이나 관련 이벤트 탭의 "이벤트 상세" 버튼을 누르면 해당
 *       항목만 담은 모달을 드로어 위에 띄운다. 페이지를 벗어나지 않고 지정된 내용만
 *       확인할 수 있으며, 정말 필요할 때만 "모듈에서 열기"로 원본 모듈로 이동한다.
 *       상세 값은 Mock으로 대상 종류·라벨에서 파생한다(실제 연동 시 통합 API로 대체).
 * 주요 export: PeekModal, type Peek
 * ============================================================================
 */
import { Modal } from '@/shared/ui/Modal';
import { Icon } from '@/shared/ui/Icon';
import { useNavStore } from '@/core/router/navStore';
import { WfBadge, type Tone } from '../../shared/bits';
import { useWoStore } from '../store';
import { type RelatedTarget, type WoEvent } from '../mock';

export type Peek =
  | { type: 'related'; target: RelatedTarget }
  | { type: 'event'; event: WoEvent };

interface Detail { icon: string; tone: Tone; kind: string; rows: { label: string; value: string; strong?: boolean }[]; note?: string; module?: string }

/** 대상 종류·라벨에서 Mock 상세를 파생한다. */
function relatedDetail(t: RelatedTarget): Detail {
  switch (t.kind) {
    case '설비':
      return { icon: 'activity', tone: 'blue', kind: '설비', module: t.module, rows: [
        { label: '설비 상태', value: '주의 (진동 상승)', strong: true }, { label: 'Health 지수', value: '62 / 100' }, { label: 'RUL 예측', value: '약 26일' },
        { label: '최근 이상', value: '진동 RMS 4.8mm/s · 온도 72℃' }, { label: '위치', value: '소성 공정 · 라인 A' }, { label: '설비 담당', value: '보전팀 박정비' },
      ], note: '설비 상태·Health·RUL은 예지 보전 모듈의 실시간 데이터입니다.' };
    case '이벤트':
      return { icon: 'siren', tone: 'red', kind: '이벤트', module: t.module, rows: [
        { label: '위험도', value: 'HIGH', strong: true }, { label: 'AI 판정', value: '이상 징후 감지' }, { label: 'AI 신뢰도', value: '84%' },
        { label: '발생 시각', value: '07-12 08:38' }, { label: '상태', value: '작업 연결됨' },
      ] };
    case 'LOT':
      return { icon: 'boxes', tone: 'violet', kind: 'LOT', module: t.module, rows: [
        { label: '제품', value: '리튬 양극재 A' }, { label: '수량', value: '1,200 EA' }, { label: '생산 라인', value: '포장·출하 B' },
        { label: '불량 판정', value: '라벨 오인식 3건', strong: true }, { label: '상태', value: '출하 보류 검토 중' },
      ], note: '동일 LOT 불량 누적 시 출하 보류 요청이 승인 절차로 생성됩니다.' };
    case '카메라':
      return { icon: 'camera', tone: 'blue', kind: '카메라', module: t.module, rows: [
        { label: '위치', value: '검사 스테이션 RX-2' }, { label: '해상도', value: '4K · 30fps' }, { label: '연결 상태', value: '정상', strong: true },
        { label: '최근 프레임', value: '2초 전' }, { label: '연동 검사', value: '라벨/외관 비전' },
      ] };
    case '배출구':
      return { icon: 'wind', tone: 'green', kind: '배출구', module: t.module, rows: [
        { label: '배출 항목', value: '먼지 · SOx · NOx' }, { label: '현재값 / 기준', value: '먼지 42 / 50 mg/m³', strong: true }, { label: '차압', value: '2.1 kPa (상승)' },
        { label: '상태', value: '기준 이내 · 필터 점검 필요' }, { label: 'TMS 연동', value: '정상' },
      ] };
    case '선별 라인':
      return { icon: 'recycle', tone: 'amber', kind: '선별 라인', module: t.module, rows: [
        { label: '처리량', value: '18.4 t/h' }, { label: '선별 순도', value: '94.2%', strong: true }, { label: '이상', value: '스크류 이물 끼임' },
        { label: '상태', value: '점검 대기' },
      ] };
    default:
      return { icon: 'dot', tone: 'neutral', kind: t.kind, module: t.module, rows: [{ label: '대상', value: t.label }] };
  }
}

function eventDetail(e: WoEvent): Detail {
  const tone: Tone = e.risk === 'CRITICAL' || e.risk === 'HIGH' ? 'red' : e.risk === 'MEDIUM' ? 'amber' : 'blue';
  return {
    icon: 'siren', tone, kind: '이벤트', module: e.module,
    rows: [
      { label: '위험도', value: e.risk, strong: true },
      { label: 'AI 판정', value: e.aiVerdict },
      { label: 'AI 신뢰도', value: `${e.aiConfidence}%` },
      { label: '발생 시각', value: e.occurredAt },
      { label: '주요 센서', value: e.sensors.join(' · ') },
    ],
    note: '원인 후보는 확정 원인이 아니며 현장 확인이 필요합니다.',
  };
}

export function PeekModal({ peek, onClose }: { peek: Peek | null; onClose: () => void }) {
  const navigate = useNavStore((s) => s.navigate);
  const closeOrder = useWoStore((s) => s.closeOrder);
  if (!peek) return null;

  const label = peek.type === 'related' ? peek.target.label : peek.event.id;
  const detail = peek.type === 'related' ? relatedDetail(peek.target) : eventDetail(peek.event);
  const goModule = () => { if (detail.module) { onClose(); closeOrder(); navigate(detail.module); } };

  return (
    <Modal
      open onClose={onClose} widthClass="w-[460px]"
      title={<span className="flex items-center gap-2"><Icon name={detail.icon} size={16} className="text-[var(--fg-muted)]" /><span className="text-[var(--fg-subtle)] text-[0.82rem]">{detail.kind}</span><span className="tnum">{label}</span></span>}
      footer={<>
        <button onClick={onClose} className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-[0.84rem] font-medium hover:bg-[var(--surface-2)]">닫기</button>
        {detail.module ? (
          <button onClick={goModule} className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-[0.84rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>
            <Icon name="arrow-up-right" size={14} />모듈에서 열기
          </button>
        ) : null}
      </>}
    >
      <div className="grid gap-3">
        {/* 상단 상태 배지 */}
        <div>
          <WfBadge tone={detail.tone} icon={detail.icon}>{detail.rows[0]?.value ?? detail.kind}</WfBadge>
        </div>
        {/* 상세 값 리스트 */}
        <div className="divide-y divide-[var(--border)] overflow-hidden rounded-xl border border-[var(--border)]">
          {detail.rows.map((r) => (
            <div key={r.label} className="flex items-center justify-between gap-3 px-3 py-2 text-[0.83rem]">
              <span className="shrink-0 text-[var(--fg-subtle)]">{r.label}</span>
              <span className={`min-w-0 truncate text-right ${r.strong ? 'font-semibold' : 'font-medium'}`}>{r.value}</span>
            </div>
          ))}
        </div>
        {detail.note ? <p className="flex items-start gap-1.5 text-[0.74rem] text-[var(--fg-subtle)] break-keep"><Icon name="info" size={13} className="mt-0.5 shrink-0" />{detail.note}</p> : null}
      </div>
    </Modal>
  );
}
