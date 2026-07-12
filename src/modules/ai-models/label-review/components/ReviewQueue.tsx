/**
 * ============================================================================
 * 파일: src/modules/ai-models/label-review/components/ReviewQueue.tsx
 * 목적: 검토 큐 표 (오탐·미탐·불일치·저신뢰·신고·샘플 검토 항목)
 * 설명: AI 판정 오류 검토 항목을 최신순으로 보여준다. 카드 안에 구분/검토 상태/
 *       우선순위 필터를 두고 8건 단위로 페이지네이션한다. 체크박스로 일괄 선택 후
 *       담당자 배정·일괄 검토를 실행하고, 행 클릭 시 검토 워크스페이스를 연다.
 *       구분(kind)·검토 상태(status)·우선순위(priority)는 분리된 축이다.
 * 주요 export: ReviewQueue, queueColumns, queueColumnsCompact
 * ============================================================================
 */
import { useMemo, useState } from 'react';
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { StatusPill } from '@/shared/ui/StatusPill';
import { Icon } from '@/shared/ui/Icon';
import { useReviewStore } from '../store';
import {
  KIND, REVIEW_STATUS, PRIORITY, MODEL, OPEN_STATUS,
  type ReviewItem, type Kind, type ReviewStatus, type Priority,
} from '../mock';
import { KindChip, ClassChip, ConfText, Thumb } from './bits';

const PAGE_SIZE = 8;

export const queueColumns: Column<ReviewItem>[] = [
  { header: 'ID', cell: (r) => <span className="tnum whitespace-nowrap font-medium">{r.id}</span> },
  { header: '구분', cell: (r) => <KindChip kind={r.kind} /> },
  { header: '썸네일', cell: (r) => <Thumb tone={r.thumbnailTone} box={r.boxes[0]} media={r.media} className="mx-auto h-7 w-11" /> },
  { header: '클래스', cell: (r) => <ClassChip cls={r.classLabel} /> },
  { header: 'AI 판정', cell: (r) => <ClassChip cls={r.aiVerdict} muted /> },
  { header: 'AI 신뢰도', cell: (r) => <ConfText value={r.aiConfidence} /> },
  { header: '작업자 판정', cell: (r) => (r.workerVerdict ? <ClassChip cls={r.workerVerdict} /> : <span className="text-[var(--fg-subtle)]">—</span>) },
  { header: '모델 버전', cell: (r) => <span className="tnum whitespace-nowrap text-[0.78rem] text-[var(--fg-muted)]">{MODEL[r.modelKey].version}</span> },
  {
    header: '카메라·설비',
    cell: (r) => (
      <span className="inline-flex flex-col items-center leading-tight">
        <span className="tnum whitespace-nowrap text-[0.8rem] font-medium">{r.camera}</span>
        <span className="whitespace-nowrap text-[0.68rem] text-[var(--fg-subtle)]">{r.equip}</span>
      </span>
    ),
  },
  { header: '발생 시각', cell: (r) => <span className="tnum whitespace-nowrap text-[var(--fg-muted)]">{r.occurredAt}</span> },
  { header: '우선순위', cell: (r) => <StatusPill tone={PRIORITY[r.priority].tone as never}>{PRIORITY[r.priority].label}</StatusPill> },
  { header: '담당자', cell: (r) => <span className="whitespace-nowrap text-[var(--fg-muted)]">{r.assignee ?? '미지정'}</span> },
  { header: '검토 상태', cell: (r) => <StatusPill tone={REVIEW_STATUS[r.status].tone as never}>{REVIEW_STATUS[r.status].label}</StatusPill> },
  {
    header: '액션',
    cell: () => (
      <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-[var(--border)] px-2 py-1 text-[0.74rem] font-medium text-[var(--fg-muted)]">
        <Icon name="pencil" size={12} />검토
      </span>
    ),
  },
];

/** 컴팩트 열 (KPI 목록 모달용) */
export const queueColumnsCompact: Column<ReviewItem>[] = [
  { header: 'ID', cell: (r) => <span className="tnum whitespace-nowrap font-medium">{r.id}</span> },
  { header: '구분', cell: (r) => <KindChip kind={r.kind} /> },
  { header: '썸네일', cell: (r) => <Thumb tone={r.thumbnailTone} box={r.boxes[0]} media={r.media} className="mx-auto h-7 w-11" /> },
  { header: '클래스', cell: (r) => <ClassChip cls={r.classLabel} /> },
  { header: 'AI 판정', cell: (r) => <ClassChip cls={r.aiVerdict} muted /> },
  { header: 'AI 신뢰도', cell: (r) => <ConfText value={r.aiConfidence} /> },
  { header: '카메라', cell: (r) => <span className="tnum whitespace-nowrap text-[0.8rem] text-[var(--fg-muted)]">{r.camera}</span> },
  { header: '우선순위', cell: (r) => <StatusPill tone={PRIORITY[r.priority].tone as never}>{PRIORITY[r.priority].label}</StatusPill> },
  { header: '담당자', cell: (r) => <span className="whitespace-nowrap text-[var(--fg-muted)]">{r.assignee ?? '미지정'}</span> },
  { header: '검토 상태', cell: (r) => <StatusPill tone={REVIEW_STATUS[r.status].tone as never}>{REVIEW_STATUS[r.status].label}</StatusPill> },
];

export function ReviewQueue() {
  const items = useReviewStore((s) => s.data.items);
  const openWorkspace = useReviewStore((s) => s.openWorkspace);
  const selected = useReviewStore((s) => s.selected);
  const toggleSelect = useReviewStore((s) => s.toggleSelect);
  const setSelected = useReviewStore((s) => s.setSelected);
  const clearSelect = useReviewStore((s) => s.clearSelect);
  const openAssign = useReviewStore((s) => s.openAssign);
  const openBulk = useReviewStore((s) => s.openBulk);

  const [kind, setKind] = useState<'all' | Kind>('all');
  const [status, setStatus] = useState<'all' | 'open' | 'done' | ReviewStatus>('all');
  const [prio, setPrio] = useState<'all' | Priority>('all');
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    let list = items;
    if (kind !== 'all') list = list.filter((i) => i.kind === kind);
    if (status === 'open') list = list.filter((i) => OPEN_STATUS.includes(i.status));
    else if (status === 'done') list = list.filter((i) => !OPEN_STATUS.includes(i.status));
    else if (status !== 'all') list = list.filter((i) => i.status === status);
    if (prio !== 'all') list = list.filter((i) => i.priority === prio);
    return list;
  }, [items, kind, status, prio]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pages - 1);
  const rows = filtered.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);
  const sel = 'h-8 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 text-[0.78rem] font-medium focus:outline-none';

  // 현재 필터 결과 전체 선택 여부
  const allSelected = rows.length > 0 && rows.every((r) => selected.includes(r.id));
  const toggleAll = () => {
    if (allSelected) setSelected(selected.filter((id) => !rows.some((r) => r.id === id)));
    else setSelected([...new Set([...selected, ...rows.map((r) => r.id)])]);
  };

  const selectCol: Column<ReviewItem> = {
    header: '',
    className: 'w-8',
    cell: (r) => (
      <input
        type="checkbox"
        checked={selected.includes(r.id)}
        onChange={() => toggleSelect(r.id)}
        onClick={(e) => e.stopPropagation()}
        className="h-3.5 w-3.5 cursor-pointer accent-[var(--accent)]"
        aria-label={`${r.id} 선택`}
      />
    ),
  };
  const cols = [selectCol, ...queueColumns];

  return (
    <Card className="flex flex-col">
      <CardHeader
        title={
          <span className="flex items-center gap-2">
            <Icon name="list-checks" size={16} className="text-[var(--fg-muted)]" />
            검토 큐
            <span className="tnum text-[0.78rem] font-normal text-[var(--fg-subtle)]">{filtered.length}건</span>
          </span>
        }
        actions={
          <div className="flex flex-wrap items-center gap-1.5">
            <select value={kind} onChange={(e) => { setKind(e.target.value as never); setPage(0); }} className={sel}>
              <option value="all">전체 구분</option>
              {Object.entries(KIND).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
            <select value={status} onChange={(e) => { setStatus(e.target.value as never); setPage(0); }} className={sel}>
              <option value="all">전체 상태</option>
              <option value="open">미검토</option>
              <option value="done">검토 완료 이후</option>
              {Object.entries(REVIEW_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
            <select value={prio} onChange={(e) => { setPrio(e.target.value as never); setPage(0); }} className={sel}>
              <option value="all">전체 우선순위</option>
              {Object.entries(PRIORITY).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          </div>
        }
      />

      {/* 일괄 선택 액션 바 */}
      {selected.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2 border-b border-[var(--border)] bg-[var(--accent-soft)] px-4 py-2 text-[0.8rem]">
          <span className="font-semibold text-[var(--accent)]">{selected.length}건 선택됨</span>
          <button onClick={() => openAssign(selected)} className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 font-medium hover:bg-[var(--surface-2)]">
            <Icon name="user" size={13} />담당자 배정
          </button>
          <button onClick={() => openBulk(selected)} className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 font-medium hover:bg-[var(--surface-2)]">
            <Icon name="list-checks" size={13} />일괄 검토
          </button>
          <button onClick={toggleAll} className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 font-medium hover:bg-[var(--surface-2)]">
            {allSelected ? '현재 페이지 해제' : '현재 페이지 전체'}
          </button>
          <button onClick={clearSelect} className="ml-auto text-[var(--fg-muted)] hover:text-[var(--fg)]">선택 해제</button>
        </div>
      ) : null}

      <CardBody className="flex flex-col p-1">
        {rows.length === 0 ? (
          <div className="grid place-items-center gap-1 py-8 text-center">
            <Icon name="check-circle" size={22} className="mx-auto text-[var(--green)]" />
            <span className="text-[0.86rem] font-medium">조건에 해당하는 검토 항목이 없습니다.</span>
          </div>
        ) : (
          <>
            <DataTable columns={cols} rows={rows} align="center" onRowClick={(r) => openWorkspace(r.id)} />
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
