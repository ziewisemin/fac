/**
 * ============================================================================
 * 파일: src/modules/quality/components/UrgentList.tsx
 * 목적: 즉시 확인 필요 (긴급 품질 이상)
 * 설명: 현재 페이지에서 가장 중요한 영역. 긴급 불량을 한 행에 가로로 펼쳐(썸네일
 *       없이) 유형·상태·설비·제품/LOT·AI 신뢰도·담당·경과를 한눈에 보이게 하고,
 *       우측에 즉시 조치 버튼을 둔다. 행/상세 버튼 클릭 시 상세 드로어를 연다.
 * 주요 export: UrgentList
 * ============================================================================
 */
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { StatusPill } from '@/shared/ui/StatusPill';
import { Icon } from '@/shared/ui/Icon';
import { useQualityStore } from '../store';
import { SEVERITY, DEFECT_STATUS, type Defect } from '../mock';

/** 라벨 + 값 (가로 메타 필드) */
function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <div className="text-[0.68rem] text-[var(--fg-subtle)]">{label}</div>
      <div className="tnum truncate text-[0.83rem] font-medium">{value}</div>
    </div>
  );
}

function UrgentRow({ d }: { d: Defect }) {
  const openDefect = useQualityStore((s) => s.openDefect);
  const openModal = useQualityStore((s) => s.openModal);
  const sev = SEVERITY[d.severity];
  const st = DEFECT_STATUS[d.status];

  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3">
      {/* 유형 + 검사 설비 (클릭 시 상세) */}
      <button onClick={() => openDefect(d.id)} className="flex min-w-[190px] items-center gap-2.5 text-left">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg" style={{ background: `var(--${sev.tone}-soft)`, color: `var(--${sev.tone})` }}>
          <Icon name="alert-triangle" size={17} strokeWidth={2} />
        </span>
        <div className="min-w-0">
          <div className="truncate font-semibold">{d.type}</div>
          <div className="truncate text-[0.74rem] text-[var(--fg-muted)]">{d.station}</div>
        </div>
      </button>

      {/* 위험도 · 처리 상태 */}
      <div className="flex shrink-0 gap-1.5">
        <StatusPill tone={sev.tone as never}>{sev.label}</StatusPill>
        <StatusPill tone={st.tone as never}>{st.label}</StatusPill>
      </div>

      {/* 메타 정보 (가운데 균등 분포) */}
      <div className="flex flex-1 flex-wrap items-center justify-around gap-x-6 gap-y-2">
        <Meta label="제품 / LOT" value={`${d.productCode} · ${d.lot}`} />
        <Meta label="AI 신뢰도" value={`${d.aiConfidence}%`} />
        <Meta label="담당자" value={d.assignee ?? '미지정'} />
        <Meta label="경과" value={`${d.elapsedMin}분`} />
        <Meta label="감지 시각" value={d.time} />
      </div>

      {/* 즉시 조치 */}
      <div className="flex shrink-0 gap-1.5">
        <button onClick={() => openDefect(d.id)} className="rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-[0.78rem] font-medium hover:bg-[var(--surface-2)]">
          상세 보기
        </button>
        <button onClick={() => openModal('recheck', d.id)} className="rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-[0.78rem] font-medium hover:bg-[var(--surface-2)]">
          재검
        </button>
        <button onClick={() => openModal('isolate', d.id)} className="rounded-lg px-2.5 py-1.5 text-[0.78rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>
          격리
        </button>
      </div>
    </div>
  );
}

export function UrgentList() {
  const defects = useQualityStore((s) => s.data.defects);
  const urgent = defects.filter((d) => d.severity === 'urgent');

  return (
    <Card>
      <CardHeader
        title={
          <span className="flex items-center gap-2">
            <Icon name="siren" size={16} className="text-[var(--red)]" />
            즉시 확인 필요
            <span className="tnum rounded-full bg-[var(--red-soft)] px-2 py-0.5 text-[0.72rem] font-bold text-[var(--red)]">
              {urgent.length}
            </span>
          </span>
        }
      />
      <CardBody className="grid gap-2.5">
        {urgent.length === 0 ? (
          <div className="grid place-items-center gap-1 py-8 text-center">
            <Icon name="check-circle" size={22} className="text-[var(--green)]" />
            <span className="text-[0.86rem] font-medium">즉시 확인이 필요한 긴급 품질 이상이 없습니다.</span>
          </div>
        ) : (
          urgent.map((d) => <UrgentRow key={d.id} d={d} />)
        )}
      </CardBody>
    </Card>
  );
}
