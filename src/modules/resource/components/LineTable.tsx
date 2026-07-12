/**
 * ============================================================================
 * 파일: src/modules/resource/components/LineTable.tsx
 * 목적: 실시간 선별 라인 현황 표 + 라인 상세 모달
 * 설명: 공정 단계별(자력·와전류·NIR·Vision·로봇·SRF 등) 라인의 목표 항목·현재 값·
 *       목표/기준·처리량·회수율·AI 신뢰도·장치 상태·데이터 상태·운영 상태를 보여준다.
 *       프론트는 장치를 직접 제어하지 않으므로 기본은 상태 감시이며, 상세 모달에서
 *       권한·승인 기반 "제어 요청"(일시 중지·재가동·처리량 조정·로봇 점검 등)만
 *       제공한다. 운영 상태는 가동/주의로 단순화하지 않고 원인과 함께 표시한다.
 * 주요 export: LineTable, LineModal, lineColumns
 * ============================================================================
 */
import { useState } from 'react';
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { Modal } from '@/shared/ui/Modal';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { StatusPill } from '@/shared/ui/StatusPill';
import { Icon } from '@/shared/ui/Icon';
import { useRcStore } from '../store';
import { STAGE, OP_STATE, DATA_STATE, DEVICE_STATE, type SortLine } from '../mock';
import { StageBadge } from './bits';

const PAGE_SIZE = 6;

/** 장치 상태 표시 (na = 해당 없음) */
function DeviceCell({ l }: { l: SortLine }) {
  if (l.deviceState === 'na') return <span className="text-[var(--fg-subtle)]">해당 없음</span>;
  return (
    <span className="inline-flex flex-col items-center gap-0.5">
      <StatusPill tone={DEVICE_STATE[l.deviceState].tone as never}>{DEVICE_STATE[l.deviceState].label}</StatusPill>
      {l.deviceNote ? <span className="text-[0.66rem] text-[var(--fg-subtle)]">{l.deviceNote}</span> : null}
    </span>
  );
}

export const lineColumns: Column<SortLine>[] = [
  { header: '공정 단계', cell: (r) => <StageBadge stage={r.stage} /> },
  { header: '라인', cell: (r) => <span className="whitespace-nowrap font-medium">{r.line}</span> },
  { header: '목표 항목', cell: (r) => <span className="whitespace-nowrap text-[var(--fg-muted)]">{r.targetLabel}</span> },
  {
    header: '현재 값',
    cell: (r) => {
      const over = r.opState === 'overLimit';
      const near = r.opState === 'nearLimit';
      return <span className="tnum whitespace-nowrap font-semibold" style={{ color: over ? 'var(--red)' : near ? 'var(--amber)' : 'var(--fg)' }}>{r.value}<span className="ml-0.5 text-[0.72rem] font-normal text-[var(--fg-muted)]">{r.unit}</span></span>;
    },
  },
  { header: '목표·기준', cell: (r) => <span className="tnum whitespace-nowrap text-[0.8rem] text-[var(--fg-muted)]">{r.target}</span> },
  { header: '처리량', cell: (r) => <span className="tnum whitespace-nowrap text-[var(--fg-muted)]">{r.throughput}</span> },
  { header: '회수율', cell: (r) => <span className="tnum whitespace-nowrap">{r.recovery}</span> },
  { header: 'AI 신뢰도', cell: (r) => <span className="tnum whitespace-nowrap text-[var(--fg-muted)]">{r.aiConf}</span> },
  { header: '장치 상태', cell: (r) => <DeviceCell l={r} /> },
  { header: '데이터', cell: (r) => <StatusPill tone={DATA_STATE[r.dataState].tone as never}>{DATA_STATE[r.dataState].label}</StatusPill> },
  {
    header: '운영 상태',
    cell: (r) => (
      <span className="inline-flex flex-col items-center gap-0.5" title={r.opCause}>
        <StatusPill tone={OP_STATE[r.opState].tone as never}>{OP_STATE[r.opState].label}</StatusPill>
      </span>
    ),
  },
];

export function LineTable() {
  const lines = useRcStore((s) => s.data.lines);
  const openLine = useRcStore((s) => s.openLine);
  const [page, setPage] = useState(0);
  const warn = lines.filter((l) => l.opState !== 'run').length;

  const pages = Math.max(1, Math.ceil(lines.length / PAGE_SIZE));
  const safePage = Math.min(page, pages - 1);
  const rows = lines.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);

  return (
    <Card className="flex flex-col">
      <CardHeader
        title={<span className="flex items-center gap-2"><Icon name="recycle" size={16} className="text-[var(--fg-muted)]" />실시간 선별 라인 현황<span className="tnum text-[0.78rem] font-normal text-[var(--fg-subtle)]">{lines.length}개</span></span>}
        actions={warn > 0 ? <span className="tnum text-[0.74rem] font-semibold text-[var(--amber)]">확인 필요 {warn}건</span> : <span className="text-[0.74rem] text-[var(--green)]">전체 정상 가동</span>}
      />
      <CardBody className="flex flex-col p-1">
        {lines.length === 0 ? (
          <div className="grid place-items-center gap-1 py-10 text-center text-[0.86rem] text-[var(--fg-muted)]">
            <Icon name="recycle" size={22} className="text-[var(--fg-subtle)]" />
            표시할 선별 라인 데이터가 없습니다.
          </div>
        ) : (
          <>
            <DataTable columns={lineColumns} rows={rows} align="center" onRowClick={(r) => openLine(r.id)} />
            {pages > 1 ? (
              <div className="mt-2 flex items-center justify-end gap-2 px-3 text-[0.78rem]">
                <button onClick={() => setPage(Math.max(0, safePage - 1))} disabled={safePage === 0} className="rounded-md border border-[var(--border)] px-2 py-1 disabled:opacity-40">이전</button>
                <span className="tnum text-[var(--fg-muted)]">{safePage + 1} / {pages}</span>
                <button onClick={() => setPage(Math.min(pages - 1, safePage + 1))} disabled={safePage >= pages - 1} className="rounded-md border border-[var(--border)] px-2 py-1 disabled:opacity-40">다음</button>
              </div>
            ) : null}
          </>
        )}
        <p className="mt-1 flex items-center gap-1.5 px-2 pb-1 text-[0.72rem] text-[var(--fg-subtle)]">
          <Icon name="info" size={12} />프론트엔드는 장치를 직접 제어하지 않습니다. 라인을 선택하면 상태 확인과 권한·승인 기반 제어 요청을 할 수 있습니다.
        </p>
      </CardBody>
    </Card>
  );
}

/* ── 선별 라인 상세 모달 (상태 확인 + 제어 요청) ─────────────────────────── */

function Stat({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2.5 text-center">
      <div className="text-[0.7rem] text-[var(--fg-subtle)]">{label}</div>
      <div className="tnum mt-0.5 text-[0.9rem] font-semibold" style={tone ? { color: `var(--${tone})` } : undefined}>{value}</div>
    </div>
  );
}

export function LineModal() {
  const id = useRcStore((s) => s.lineModalId);
  const lines = useRcStore((s) => s.data.lines);
  const close = useRcStore((s) => s.closeLine);
  const openCtrl = useRcStore((s) => s.openCtrl);

  const l = lines.find((x) => x.id === id);
  if (!l) return null;
  const st = STAGE[l.stage];

  return (
    <Modal
      open onClose={close} widthClass="w-[720px]"
      title={
        <span className="flex items-center gap-2">
          <Icon name={st.icon} size={16} />
          {l.line}
          <span className="text-[0.82rem] font-medium text-[var(--fg-muted)]">{st.label} · {l.targetLabel}</span>
          <StatusPill tone={OP_STATE[l.opState].tone as never}>{OP_STATE[l.opState].label}</StatusPill>
        </span>
      }
      footer={
        <>
          <button onClick={close} className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-[0.84rem] font-medium hover:bg-[var(--surface-2)]">닫기</button>
          <button onClick={() => openCtrl({ line: l.line })} className="rounded-lg px-3.5 py-2 text-[0.84rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>제어 요청</button>
        </>
      }
    >
      <div className="grid gap-4">
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          <Stat label="현재 값" value={`${l.value} ${l.unit}`} tone={l.opState === 'overLimit' ? 'red' : l.opState === 'nearLimit' ? 'amber' : undefined} />
          <Stat label="목표·기준" value={l.target} />
          <Stat label="처리량" value={l.throughput} />
          <Stat label="회수율" value={l.recovery} />
          <Stat label="AI 신뢰도" value={l.aiConf} />
          <Stat label="장치 상태" value={l.deviceState === 'na' ? '해당 없음' : DEVICE_STATE[l.deviceState].label} tone={l.deviceState !== 'na' && l.deviceState !== 'ok' ? DEVICE_STATE[l.deviceState].tone : undefined} />
          <Stat label="데이터 상태" value={DATA_STATE[l.dataState].label} tone={l.dataState !== 'ok' ? DATA_STATE[l.dataState].tone : undefined} />
          <Stat label="운영 상태" value={OP_STATE[l.opState].label} tone={l.opState !== 'run' ? OP_STATE[l.opState].tone : 'green'} />
        </div>

        {l.opCause ? (
          <div className="flex items-center gap-2 rounded-lg border border-[var(--amber)]/40 bg-[var(--amber-soft)] px-3 py-2 text-[0.8rem] font-medium">
            <Icon name="alert-triangle" size={14} className="text-[var(--amber)]" />
            {l.opCause}
          </div>
        ) : null}

        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
          <div className="mb-1.5 text-[0.82rem] font-semibold">제어 요청 (권한·승인 기반)</div>
          <p className="text-[0.78rem] text-[var(--fg-muted)]">
            일시 중지·재가동·처리량 조정·로봇 점검·선별 기준 변경 등은 담당자 권한 확인과 승인자 확인, 안전 확인을 거친 뒤 백엔드로 전달됩니다.
            프론트엔드가 장치를 직접 제어하지 않으며, 요청 결과는 감사 이력으로 기록됩니다.
          </p>
          <button onClick={() => openCtrl({ line: l.line })} className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] px-3 py-1.5 text-[0.8rem] font-medium hover:bg-[var(--surface-2)]">
            <Icon name="sliders-horizontal" size={14} />제어 요청 열기
          </button>
        </div>
      </div>
    </Modal>
  );
}
