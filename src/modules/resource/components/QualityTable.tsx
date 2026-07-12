/**
 * ============================================================================
 * 파일: src/modules/resource/components/QualityTable.tsx
 * 목적: 선별 품질 현황 표(전폭) + 회수물 품질 상세 모달
 * 설명: 회수물(SRF·철스크랩·비철·재활용 PET/PE 등)별 생산량·순도·수분·염소·이물·
 *       발열량·품질 등급·검사 상태·규격 적합 여부를 보여준다. 염소 함량이 허용
 *       기준을 초과하면 붉게 강조한다. 행을 클릭하면 상세 모달(품질 지표 타일 +
 *       규격/검사 경고 + 관련 생산 LOT)을 연다. SRF 품질 지표(발열량·수분·염소·
 *       이물 등)는 가진 필드만 표시한다.
 * 주요 export: QualityTable, QualityModal
 * ============================================================================
 */
import { useState } from 'react';
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { Modal } from '@/shared/ui/Modal';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { StatusPill } from '@/shared/ui/StatusPill';
import { Icon } from '@/shared/ui/Icon';
import { useRcStore } from '../store';
import { QC_STATE, type QualityItem } from '../mock';

const PAGE_SIZE = 6;

/** 발열량 표시 (0이면 '—') */
const calorieText = (v: number) => (v === 0 ? '—' : `${v.toLocaleString()} kcal/kg`);

export const qualityColumns: Column<QualityItem>[] = [
  { header: '회수물 종류', cell: (r) => <span className="whitespace-nowrap font-medium">{r.product}</span> },
  { header: '생산량', cell: (r) => <span className="tnum whitespace-nowrap font-semibold">{r.output}</span> },
  { header: '순도', cell: (r) => <span className="tnum whitespace-nowrap">{r.purity}<span className="ml-0.5 text-[0.72rem] font-normal text-[var(--fg-muted)]">%</span></span> },
  { header: '수분', cell: (r) => <span className="tnum whitespace-nowrap text-[var(--fg-muted)]">{r.moisture}%</span> },
  {
    header: '염소 함량',
    cell: (r) => {
      const over = r.chlorine > r.chlorineLimit;
      return <span className="tnum whitespace-nowrap font-medium" style={{ color: over ? 'var(--red)' : 'var(--fg-muted)' }}>{r.chlorine}%</span>;
    },
  },
  { header: '이물 함량', cell: (r) => <span className="tnum whitespace-nowrap text-[var(--fg-muted)]">{r.foreign}%</span> },
  { header: '발열량', cell: (r) => <span className="tnum whitespace-nowrap text-[var(--fg-muted)]">{calorieText(r.calorie)}</span> },
  { header: '품질 등급', cell: (r) => <span className="tnum whitespace-nowrap font-medium">{r.grade}</span> },
  { header: '검사 상태', cell: (r) => <StatusPill tone={QC_STATE[r.qc].tone as never}>{QC_STATE[r.qc].label}</StatusPill> },
  { header: '규격 적합', cell: (r) => <StatusPill tone={r.spec ? 'green' : 'red'}>{r.spec ? '적합' : '부적합'}</StatusPill> },
];

export function QualityTable() {
  const quality = useRcStore((s) => s.data.quality);
  const openQuality = useRcStore((s) => s.openQuality);
  const [page, setPage] = useState(0);
  const warn = quality.filter((q) => !q.spec || q.qc === 'fail' || q.qc === 'near').length;

  const pages = Math.max(1, Math.ceil(quality.length / PAGE_SIZE));
  const safePage = Math.min(page, pages - 1);
  const rows = quality.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);

  return (
    <Card className="flex flex-col">
      <CardHeader
        title={<span className="flex items-center gap-2"><Icon name="scan-search" size={16} className="text-[var(--fg-muted)]" />선별 품질 현황<span className="tnum text-[0.78rem] font-normal text-[var(--fg-subtle)]">{quality.length}종</span></span>}
        actions={warn > 0 ? <span className="tnum text-[0.74rem] font-semibold text-[var(--amber)]">확인 필요 {warn}종</span> : <span className="text-[0.74rem] text-[var(--green)]">전체 적합</span>}
      />
      <CardBody className="flex flex-col p-1">
        {quality.length === 0 ? (
          <div className="grid place-items-center py-10 text-[0.86rem] text-[var(--fg-muted)]">표시할 품질 데이터가 없습니다.</div>
        ) : (
          <>
            <DataTable columns={qualityColumns} rows={rows} align="center" onRowClick={(r) => openQuality(r.id)} />
            {pages > 1 ? (
              <div className="mt-2 flex items-center justify-end gap-2 px-3 text-[0.78rem]">
                <button onClick={() => setPage(Math.max(0, safePage - 1))} disabled={safePage === 0} className="rounded-md border border-[var(--border)] px-2 py-1 disabled:opacity-40">이전</button>
                <span className="tnum text-[var(--fg-muted)]">{safePage + 1} / {pages}</span>
                <button onClick={() => setPage(Math.min(pages - 1, safePage + 1))} disabled={safePage >= pages - 1} className="rounded-md border border-[var(--border)] px-2 py-1 disabled:opacity-40">다음</button>
              </div>
            ) : null}
          </>
        )}
      </CardBody>
    </Card>
  );
}

/* ── 회수물 품질 상세 모달 ────────────────────────────────────────────────── */

function Stat({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2.5 text-center">
      <div className="text-[0.7rem] text-[var(--fg-subtle)]">{label}</div>
      <div className="tnum mt-0.5 text-[0.9rem] font-semibold" style={tone ? { color: `var(--${tone})` } : undefined}>{value}</div>
    </div>
  );
}

export function QualityModal() {
  const id = useRcStore((s) => s.qualityModalId);
  const quality = useRcStore((s) => s.data.quality);
  const close = useRcStore((s) => s.closeQuality);
  const openModal = useRcStore((s) => s.openModal);

  const q = quality.find((x) => x.id === id);
  if (!q) return null;
  const st = QC_STATE[q.qc];
  const chlorineOver = q.chlorine > q.chlorineLimit;
  const warn = !q.spec || q.qc === 'fail' || q.qc === 'near' || q.qc === 'waiting';

  return (
    <Modal
      open onClose={close} widthClass="w-[720px]"
      title={
        <span className="flex items-center gap-2">
          <Icon name="scan-search" size={16} />
          {q.product}
          <span className="tnum text-[0.82rem] font-medium text-[var(--fg-muted)]">{q.output} · {q.grade}</span>
          <StatusPill tone={st.tone as never}>{st.label}</StatusPill>
        </span>
      }
      footer={
        <>
          <button onClick={close} className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-[0.84rem] font-medium hover:bg-[var(--surface-2)]">닫기</button>
          {q.qc !== 'pass' ? (
            <button onClick={() => { close(); openModal('workorder'); }} className="rounded-lg px-3.5 py-2 text-[0.84rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>재검 요청</button>
          ) : null}
        </>
      }
    >
      <div className="grid gap-4">
        {/* 품질 지표 */}
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          <Stat label="순도" value={`${q.purity} %`} />
          <Stat label="수분" value={`${q.moisture} %`} />
          <Stat label="염소 함량" value={`${q.chlorine} %`} tone={chlorineOver ? 'red' : undefined} />
          <Stat label="이물 함량" value={`${q.foreign} %`} />
          <Stat label="발열량" value={calorieText(q.calorie)} />
          <Stat label="품질 등급" value={q.grade} />
          <Stat label="규격 적합" value={q.spec ? '적합' : '부적합'} tone={q.spec ? 'green' : 'red'} />
          <Stat label="검사 상태" value={st.label} tone={st.tone === 'neutral' ? undefined : st.tone} />
        </div>

        {chlorineOver ? (
          <div className="flex items-center gap-2 rounded-lg border border-[var(--red)]/40 bg-[var(--red-soft)] px-3 py-2 text-[0.8rem] font-medium">
            <Icon name="alert-triangle" size={14} className="text-[var(--red)]" />
            염소 함량 {q.chlorine}% — 허용 기준 {q.chlorineLimit}% 초과. SRF 규격 부적합 위험이 있어 재선별이 필요합니다.
          </div>
        ) : null}

        {warn ? (
          <div className="grid gap-2 rounded-lg border border-[var(--amber)]/40 bg-[var(--amber-soft)] px-3 py-2.5 text-[0.8rem]">
            <div className="flex items-center gap-2 font-semibold">
              <Icon name="alert-triangle" size={14} className="text-[var(--amber)]" />
              {q.qc === 'waiting' ? '검사 대기 중 — 출하 전 품질 검사가 필요합니다.' : !q.spec ? '규격 부적합 — 출하 보류 및 재선별 검토가 필요합니다.' : '기준 근접 — 재검 및 재선별 요청을 검토하세요.'}
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[var(--fg-muted)]">
              <span>관련 생산 LOT: <span className="tnum font-medium text-[var(--fg)]">{q.lot ?? '—'}</span></span>
              <span>조치: <span className="font-medium text-[var(--fg)]">재선별 요청 · 출하 보류</span></span>
            </div>
          </div>
        ) : null}
      </div>
    </Modal>
  );
}
