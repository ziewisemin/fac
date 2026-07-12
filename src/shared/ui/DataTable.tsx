/**
 * ============================================================================
 * 파일: src/shared/ui/DataTable.tsx
 * 목적: 공용 데이터 테이블 (Premium)
 * 설명: 컬럼 정의 + 행 데이터로 테이블을 그린다. 각 컬럼은 render 함수로 셀을
 *       커스터마이즈할 수 있고, 우측 정렬/폭을 지정할 수 있다. 좁은 화면에서는
 *       가로 스크롤된다.
 *       pageSize를 주면 그 수만큼만 보여주고 하단에 페이지 네비게이션을 붙인다
 *       (전체가 pageSize 이하이면 네비게이션은 숨김). rows가 바뀌면 1페이지로 복귀.
 *       항목이 적은 마지막 페이지에서 표가 줄어들지 않도록, 직전 꽉 찬 페이지의
 *       높이를 최소 높이로 예약해 모달 크기를 일정하게 유지한다.
 * 주요 export: DataTable, type Column
 * ============================================================================
 */
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/shared/utils/cn';
import { Icon } from '@/shared/ui/Icon';

export interface Column<T> {
  /** 헤더 라벨 */
  header: string;
  /** 셀 렌더러 */
  cell: (row: T) => ReactNode;
  /** 우측 정렬 여부 */
  right?: boolean;
  /** 셀/헤더 추가 클래스 (폭 등) */
  className?: string;
}

export function DataTable<T>({
  columns,
  rows,
  onRowClick,
  align = 'default',
  pageSize,
  unit = '건',
}: {
  columns: Column<T>[];
  rows: T[];
  /** 행 클릭 핸들러 (있으면 행이 클릭 가능하게 표시) */
  onRowClick?: (row: T) => void;
  /** 정렬 모드. 'center'면 헤더·내용을 모두 가운데 정렬(컬럼의 right 무시) */
  align?: 'default' | 'center';
  /** 페이지당 행 수. 지정하고 전체가 이보다 많으면 하단에 페이지 네비게이션을 표시한다. */
  pageSize?: number;
  /** 페이지 정보 표기 단위 (예: '건', '개'). 기본 '건'. */
  unit?: string;
}) {
  const [page, setPage] = useState(1);
  // 방문한 꽉 찬 페이지 중 가장 큰 표 높이를 예약해, 항목이 적은 마지막 페이지에서도
  // 모달이 줄어들지 않고 일정한 크기를 유지하도록 한다.
  const [minH, setMinH] = useState<number>();
  const scrollRef = useRef<HTMLDivElement>(null);
  const prevLenRef = useRef(rows.length);

  // rows(데이터 원본)의 개수가 실제로 바뀔 때만 1페이지로 복귀 + 예약 높이 초기화.
  // ※ 마운트 시점이나 페이지 이동만으로는 초기화하지 않는다. (부모가 매 렌더마다
  //   filter로 새 배열을 넘겨도 개수가 같으면 예약 높이가 유지된다.)
  useEffect(() => {
    if (prevLenRef.current !== rows.length) {
      prevLenRef.current = rows.length;
      setPage(1);
      setMinH(undefined);
    }
  }, [rows.length]);

  const paginated = typeof pageSize === 'number' && rows.length > pageSize;
  const totalPages = paginated ? Math.ceil(rows.length / pageSize!) : 1;
  const safePage = Math.min(page, totalPages);
  const start = paginated ? (safePage - 1) * pageSize! : 0;
  const end = paginated ? Math.min(start + pageSize!, rows.length) : rows.length;
  const view = paginated ? rows.slice(start, end) : rows;
  const isFullPage = paginated && view.length === pageSize;

  // 꽉 찬 페이지가 렌더될 때 스크롤 컨테이너 높이(가로 스크롤바 포함)를 측정해
  // 최댓값을 예약 높이로 사용한다. 실제 크기를 결정하는 요소와 측정 기준을 일치시켜
  // 마지막 짧은 페이지가 정확히 같은 높이를 유지하게 한다.
  // (짧은 페이지에서는 갱신하지 않으므로 예약 높이가 유지된다.)
  useLayoutEffect(() => {
    if (isFullPage && scrollRef.current) {
      const h = scrollRef.current.offsetHeight;
      setMinH((prev) => (prev && prev >= h ? prev : h));
    }
  }, [isFullPage, safePage, pageSize, rows]);

  // 정렬 클래스 계산 (center 모드면 컬럼 정렬을 무시하고 가운데)
  const alignCls = (c: Column<T>) =>
    align === 'center' ? 'text-center' : c.right ? 'text-right' : 'text-left';

  return (
    <div>
      <div ref={scrollRef} className="overflow-x-auto" style={paginated && minH ? { minHeight: minH } : undefined}>
        <table className="w-full border-collapse text-[0.85rem]">
          <thead>
            <tr className="border-b border-[var(--border)]">
              {columns.map((c, i) => (
                <th
                  key={i}
                  className={cn(
                    'whitespace-nowrap px-3 py-2.5 text-[0.74rem] font-semibold text-[var(--fg-muted)]',
                    alignCls(c),
                    c.className,
                  )}
                >
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {view.map((row, ri) => (
              <tr
                key={ri}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={cn(
                  'border-b border-[var(--border)] transition-colors last:border-0 hover:bg-[var(--surface-2)]',
                  onRowClick && 'cursor-pointer',
                )}
              >
                {columns.map((c, ci) => (
                  <td key={ci} className={cn('px-3 py-3 align-middle', alignCls(c), c.className)}>
                    {c.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {paginated ? (
        <Pagination
          page={safePage}
          totalPages={totalPages}
          rangeStart={start + 1}
          rangeEnd={end}
          total={rows.length}
          unit={unit}
          onChange={setPage}
        />
      ) : null}
    </div>
  );
}

/** 표시할 페이지 번호 목록을 만든다. (많으면 … 로 축약: 1 … 4 5 6 … 20) */
function pageItems(current: number, total: number): (number | 'gap')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const out: (number | 'gap')[] = [1];
  if (current > 3) out.push('gap');
  const s = Math.max(2, current - 1);
  const e = Math.min(total - 1, current + 1);
  for (let i = s; i <= e; i++) out.push(i);
  if (current < total - 2) out.push('gap');
  out.push(total);
  return out;
}

function PageButton({ active, disabled, onClick, children, label }: { active?: boolean; disabled?: boolean; onClick?: () => void; children: ReactNode; label?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'inline-flex h-8 min-w-[2rem] items-center justify-center rounded-md px-2 text-[0.78rem] font-medium tabular-nums transition-colors',
        active
          ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
          : 'text-[var(--fg-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--fg)]',
        disabled && 'cursor-not-allowed opacity-40 hover:bg-transparent hover:text-[var(--fg-muted)]',
      )}
    >
      {children}
    </button>
  );
}

/** 하단 페이지 네비게이션 */
function Pagination({ page, totalPages, rangeStart, rangeEnd, total, unit, onChange }: {
  page: number; totalPages: number; rangeStart: number; rangeEnd: number; total: number; unit: string; onChange: (p: number) => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] px-3 py-2.5">
      <span className="tnum text-[0.74rem] text-[var(--fg-subtle)]">
        총 {total.toLocaleString('en-US')}{unit} 중 <span className="font-medium text-[var(--fg-muted)]">{rangeStart}–{rangeEnd}</span>
      </span>
      <div className="flex items-center gap-1">
        <PageButton disabled={page === 1} onClick={() => onChange(page - 1)} label="이전 페이지">
          <Icon name="chevron-left" size={15} />
        </PageButton>
        {pageItems(page, totalPages).map((it, i) =>
          it === 'gap' ? (
            <span key={`gap-${i}`} className="px-1 text-[0.78rem] text-[var(--fg-subtle)]">…</span>
          ) : (
            <PageButton key={it} active={it === page} onClick={() => onChange(it)}>{it}</PageButton>
          ),
        )}
        <PageButton disabled={page === totalPages} onClick={() => onChange(page + 1)} label="다음 페이지">
          <Icon name="chevron-right" size={15} />
        </PageButton>
      </div>
    </div>
  );
}
