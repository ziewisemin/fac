/**
 * ============================================================================
 * 파일: src/modules/maintenance/components/UrgentAssets.tsx
 * 목적: 즉시 확인 필요 설비 (CRITICAL 알람 등급 설비 우선 노출)
 * 설명: 등급·감시 방식·퓨전 상태 배지와 Health/이상 점수/RUL(또는 위험 구간)/
 *       AI 신뢰도/담당/경과를 한눈에 보이게 하고, 우측에 즉시 조치 버튼을 둔다.
 * 주요 export: UrgentAssets
 * ============================================================================
 */
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { StatusPill } from '@/shared/ui/StatusPill';
import { Icon } from '@/shared/ui/Icon';
import { useMaintStore } from '../store';
import { GRADE, MONITOR_MODE, FUSION_STATE, MAINT_STATUS, healthBand, anomalyBand, rulLabel, rulTone, type Asset } from '../mock';
import { ImportanceChip } from './AssetSection';

function Meta({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="min-w-0 text-center">
      <div className="text-[0.68rem] text-[var(--fg-subtle)]">{label}</div>
      <div className="tnum truncate text-[0.83rem] font-medium" style={tone ? { color: `var(--${tone})` } : undefined}>{value}</div>
    </div>
  );
}

function Row({ a }: { a: Asset }) {
  const openAsset = useMaintStore((s) => s.openAsset);
  const openModal = useMaintStore((s) => s.openModal);
  const g = GRADE[a.grade];
  const st = MAINT_STATUS[a.maintStatus];
  const hb = healthBand(a.health);
  const ab = anomalyBand(a.anomalyScore);

  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3">
      {/* 설비명 + 중요도 */}
      <button onClick={() => openAsset(a.id)} className="flex min-w-[190px] items-center gap-2.5 text-left">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg" style={{ background: `var(--${g.tone}-soft)`, color: `var(--${g.tone})` }}>
          <Icon name="wrench" size={17} strokeWidth={2} />
        </span>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 font-semibold">
            <ImportanceChip level={a.importance} />
            {a.name}
            {a.vision ? <Icon name="camera" size={13} className="shrink-0 text-[var(--fg-subtle)]" aria-label="Vision 감시 적용" /> : null}
          </div>
          <div className="text-[0.74rem] text-[var(--fg-muted)]">{a.code} · {a.process}</div>
        </div>
      </button>

      {/* 배지 2×2 (한 줄 나열 대신 2줄로 압축) */}
      <div className="grid shrink-0 grid-cols-2 gap-1.5">
        <StatusPill tone={g.tone as never}>{`${g.label} · ${g.ko}`}</StatusPill>
        <StatusPill tone={MONITOR_MODE[a.monitorMode].tone as never}>{MONITOR_MODE[a.monitorMode].label}</StatusPill>
        <StatusPill tone={FUSION_STATE[a.fusionState].tone as never}>{FUSION_STATE[a.fusionState].label}</StatusPill>
        <StatusPill tone={st.tone as never}>{st.label}</StatusPill>
      </div>

      {/* 메타 필드 */}
      <div className="flex flex-1 flex-wrap items-center justify-around gap-x-6 gap-y-2">
        <Meta label="Health" value={`${a.health}`} tone={hb.tone} />
        <Meta label="이상 점수" value={`${a.anomalyScore}`} tone={ab.tone} />
        <Meta label="RUL / 구간" value={rulLabel(a.rul)} tone={rulTone(a.rul) === 'neutral' ? undefined : rulTone(a.rul)} />
        <Meta label="주요 전조" value={a.precursor} />
        <Meta label="AI 신뢰도" value={a.aiConfidence ? `${a.aiConfidence}%` : '—'} />
        <Meta label="담당자" value={a.assignee ?? '미지정'} />
        <Meta label="경과" value={`${a.elapsedMin}분`} tone={a.elapsedMin >= 30 ? 'red' : undefined} />
      </div>

      {/* 액션 */}
      <div className="flex shrink-0 gap-1.5">
        <button onClick={() => openAsset(a.id)} className="rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-[0.78rem] font-medium hover:bg-[var(--surface-2)]">상세 보기</button>
        <button onClick={() => openModal('inspect', { assetId: a.id })} className="rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-[0.78rem] font-medium hover:bg-[var(--surface-2)]">현장 점검</button>
        <button onClick={() => openModal('workorder', { assetId: a.id })} className="rounded-lg px-2.5 py-1.5 text-[0.78rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>작업 지시</button>
      </div>
    </div>
  );
}

export function UrgentAssets() {
  const assets = useMaintStore((s) => s.data.assets);
  const urgent = assets.filter((a) => a.grade === 'critical');
  return (
    <Card>
      <CardHeader
        title={
          <span className="flex items-center gap-2">
            <Icon name="siren" size={16} className="text-[var(--red)]" />
            즉시 확인 필요 설비
            <span className="tnum rounded-full bg-[var(--red-soft)] px-2 py-0.5 text-[0.72rem] font-bold text-[var(--red)]">{urgent.length}</span>
          </span>
        }
      />
      <CardBody className="grid gap-2.5">
        {urgent.length === 0 ? (
          <div className="grid place-items-center gap-1 py-8 text-center">
            <Icon name="check-circle" size={22} className="text-[var(--green)]" />
            <span className="text-[0.86rem] font-medium">즉시 확인이 필요한 CRITICAL 설비가 없습니다.</span>
          </div>
        ) : (
          urgent.map((a) => <Row key={a.id} a={a} />)
        )}
      </CardBody>
    </Card>
  );
}
