/**
 * ============================================================================
 * 파일: src/modules/maintenance/components/SectionModal.tsx
 * 목적: 섹션 "더 보기" 목록 모달 (현황·알람·우선순위·정비 일정 공용)
 * 설명: 각 카드는 최대 6건만 노출하고, 더 보기를 누르면 이 모달에서 등록된 전체를
 *       6건씩 페이지네이션으로 보여준다. 정비 일정 모달에는 일정 등록/수정/삭제
 *       기능을 둔다(카드에서는 등록 버튼을 제거함).
 * 주요 export: SectionModal
 * ============================================================================
 */
import { useEffect, useState } from 'react';
import { Modal } from '@/shared/ui/Modal';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { Icon } from '@/shared/ui/Icon';
import { useMaintStore, type ListKind } from '../store';
import type { ScheduleItem } from '../mock';
import { assetColumns } from './AssetSection';
import { alarmColumns, priorityColumns, schedColumns } from './EventsSchedule';

const PAGE = 6;
const TITLES: Record<ListKind, string> = {
  assets: '설비 Health·이상 점수·RUL 현황',
  alarms: '최근 예지 보전 알람',
  priorities: '정비 우선순위',
  schedule: '정비 일정',
};

export function SectionModal() {
  const kind = useMaintStore((s) => s.listModal);
  const close = useMaintStore((s) => s.closeList);
  const assets = useMaintStore((s) => s.data.assets);
  const alarms = useMaintStore((s) => s.data.alarms);
  const priorities = useMaintStore((s) => s.data.priorities);
  const schedule = useMaintStore((s) => s.data.schedule);
  const openAsset = useMaintStore((s) => s.openAsset);
  const openModal = useMaintStore((s) => s.openModal);
  const deleteSchedule = useMaintStore((s) => s.deleteSchedule);
  const notify = useMaintStore((s) => s.notify);
  const [page, setPage] = useState(0);

  useEffect(() => { setPage(0); }, [kind]);
  if (!kind) return null;

  const openByName = (name: string) => {
    const a = assets.find((x) => x.name === name);
    if (a) { close(); openAsset(a.id); }
  };

  // 정비 일정 모달은 행별 수정/삭제 액션 컬럼을 덧붙인다.
  const scheduleActionCol: Column<ScheduleItem> = {
    header: '관리',
    cell: (r) => (
      <span className="inline-flex gap-1 whitespace-nowrap">
        <button
          onClick={(e) => { e.stopPropagation(); openModal('schedule', { assetId: assets.find((a) => a.name === r.asset)?.id }); }}
          className="rounded-md border border-[var(--border)] px-2 py-1 text-[0.74rem] font-medium hover:bg-[var(--surface-2)]"
        >
          수정
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); deleteSchedule(r.asset); notify('정비 일정이 삭제되었습니다.'); }}
          className="rounded-md border border-[var(--red)]/40 px-2 py-1 text-[0.74rem] font-medium text-[var(--red)] hover:bg-[var(--red-soft)]"
        >
          삭제
        </button>
      </span>
    ),
  };

  // kind별 데이터·컬럼·행 클릭
  const cfg = {
    assets: { rows: assets, columns: assetColumns, onRow: (r: (typeof assets)[number]) => { close(); openAsset(r.id); } },
    alarms: { rows: alarms, columns: alarmColumns, onRow: (r: (typeof alarms)[number]) => openByName(r.asset) },
    priorities: { rows: priorities, columns: priorityColumns, onRow: (r: (typeof priorities)[number]) => openByName(r.asset) },
    schedule: { rows: schedule, columns: [...schedColumns, scheduleActionCol], onRow: undefined },
  }[kind];

  const total = cfg.rows.length;
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const safePage = Math.min(page, pages - 1);
  const pageRows = cfg.rows.slice(safePage * PAGE, safePage * PAGE + PAGE);

  // 정비 일정(등록 버튼) 또는 2페이지 이상(페이지네이션)일 때만 푸터를 렌더링한다.
  const showRegister = kind === 'schedule';
  const showPager = pages > 1;
  const footer =
    showRegister || showPager ? (
      <div className="flex w-full items-center justify-between">
        {showRegister ? (
          <button
            onClick={() => openModal('schedule')}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[0.82rem] font-semibold text-[var(--accent-fg)]"
            style={{ background: 'var(--accent)' }}
          >
            <Icon name="plus" size={14} />일정 등록
          </button>
        ) : <span />}
        {showPager ? (
          <div className="flex items-center gap-2 text-[0.8rem]">
            <button onClick={() => setPage(Math.max(0, safePage - 1))} disabled={safePage === 0} className="rounded-md border border-[var(--border)] px-2.5 py-1.5 disabled:opacity-40">이전</button>
            <span className="tnum text-[var(--fg-muted)]">{safePage + 1} / {pages}</span>
            <button onClick={() => setPage(Math.min(pages - 1, safePage + 1))} disabled={safePage >= pages - 1} className="rounded-md border border-[var(--border)] px-2.5 py-1.5 disabled:opacity-40">다음</button>
          </div>
        ) : <span />}
      </div>
    ) : undefined;

  return (
    <Modal
      open onClose={close} widthClass="w-[1040px]"
      title={
        <span className="flex items-center gap-2">
          {TITLES[kind]}
          <span className="tnum rounded-md bg-[var(--surface-2)] px-1.5 py-0.5 text-[0.74rem] font-semibold text-[var(--fg-muted)]">{total}건</span>
        </span>
      }
      footer={footer}
    >
      {total === 0 ? (
        <div className="py-10 text-center text-[0.88rem] text-[var(--fg-muted)]">
          {kind === 'schedule' ? '등록된 정비 일정이 없습니다. 아래 "일정 등록"으로 추가하세요.' : '표시할 항목이 없습니다.'}
        </div>
      ) : (
        <div className="-mx-1">
          <DataTable columns={cfg.columns as Column<never>[]} rows={pageRows as never[]} align="center" onRowClick={cfg.onRow as never} />
        </div>
      )}
    </Modal>
  );
}
