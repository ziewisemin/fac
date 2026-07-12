/**
 * ============================================================================
 * 파일: src/modules/maintenance/components/AnalysisSection.tsx
 * 목적: 주요 이상 원인(순위) + 설비 위험 분포(알람 등급 기준)
 * 설명: 이상 원인 클릭 → 관련 알람 목록, 등급 타일 클릭 → 해당 등급 설비 목록으로
 *       드릴다운한다. 등급은 CRITICAL/WATCH/INFO 표준을 사용한다.
 * 주요 export: TopCauses, RiskDistribution
 * ============================================================================
 */
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { SegmentBar } from '@/shared/ui/SegmentBar';
import { useMaintStore } from '../store';
import { GRADE } from '../mock';

/** 주요 이상 원인 */
export function TopCauses() {
  const top = useMaintStore((s) => s.data.topCauses);
  const causeFilter = useMaintStore((s) => s.causeFilter);
  const setCause = useMaintStore((s) => s.setCauseFilter);
  const max = Math.max(1, ...top.map((t) => t.count));

  return (
    <Card className="flex h-full flex-col">
      <CardHeader title="주요 이상 원인" />
      <CardBody className="grid flex-1 content-start gap-1.5">
        {top.length === 0 ? (
          <div className="grid flex-1 place-items-center text-[0.86rem] text-[var(--fg-muted)]">이상 원인이 없습니다.</div>
        ) : (
          top.map((t, i) => {
            const active = causeFilter === t.type;
            return (
              <button
                key={t.type}
                onClick={() => setCause(t.type)}
                className={`w-full rounded-lg px-2 py-1 text-left transition-colors ${active ? 'bg-[var(--accent-soft)]' : 'hover:bg-[var(--surface-2)]'}`}
              >
                <div className="flex items-center justify-between text-[0.82rem]">
                  <span className="font-medium"><span className="tnum mr-1.5 text-[var(--fg-subtle)]">{i + 1}</span>{t.type}</span>
                  <span className="flex items-center gap-1.5">
                    <span className="tnum font-semibold">{t.count}건</span>
                    <span className="tnum text-[0.72rem] font-medium" style={{ color: t.delta > 0 ? 'var(--red)' : t.delta < 0 ? 'var(--green)' : 'var(--fg-subtle)' }}>
                      {t.delta > 0 ? '▲' : t.delta < 0 ? '▼' : ''}{t.delta !== 0 ? Math.abs(t.delta) : ''}
                    </span>
                    <span className="tnum text-[0.72rem] text-[var(--fg-subtle)]">{t.ratio}%</span>
                  </span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[var(--surface-2)]">
                  <div className="h-full rounded-full" style={{ width: `${(t.count / max) * 100}%`, background: 'var(--accent)' }} />
                </div>
              </button>
            );
          })
        )}
        {top.length > 0 ? (
          <div className="mt-auto pt-1 text-[0.7rem] text-[var(--fg-subtle)]">원인 선택 시 관련 알람 표시 · %는 전체 알람 중 비중</div>
        ) : null}
      </CardBody>
    </Card>
  );
}

/** 설비 위험 분포 (알람 등급 기준) */
export function RiskDistribution() {
  const d = useMaintStore((s) => s.data.riskDist);
  const setRisk = useMaintStore((s) => s.setRiskFilter);
  const total = d.normal + d.info + d.watch + d.critical;
  const tiles = [
    ['CRITICAL', d.critical, 'red', 'critical'], ['WATCH', d.watch, 'amber', 'watch'],
    ['INFO', d.info, 'blue', 'info'], ['정상', d.normal, 'green', 'normal'],
  ] as const;
  return (
    <Card className="flex h-full flex-col">
      <CardHeader title="설비 위험 분포" actions={<span className="tnum text-[0.74rem] text-[var(--fg-subtle)]">총 {total}대</span>} />
      <CardBody className="grid flex-1 content-start gap-4">
        <div className="grid grid-cols-2 gap-3">
          {tiles.map(([label, val, tone, grade]) => (
            <button
              key={label}
              onClick={() => val > 0 && setRisk(grade)}
              disabled={val === 0}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 transition-colors enabled:hover:border-[var(--border-strong)] enabled:hover:bg-[var(--surface-2)] disabled:cursor-default disabled:opacity-60"
              title={grade !== 'normal' ? `${label} · ${GRADE[grade].ko}` : undefined}
            >
              {/* 라벨은 왼쪽, 대수만 가운데 정렬 */}
              <div className="flex items-center gap-1.5 text-[0.78rem] text-[var(--fg-muted)]">
                <span className="h-2 w-2 rounded-full" style={{ background: `var(--${tone})` }} />{label}
              </div>
              <div className="tnum mt-1 text-center text-[1.5rem] font-semibold leading-none">{val}<span className="ml-0.5 text-[0.85rem] font-medium text-[var(--fg-muted)]">대</span></div>
            </button>
          ))}
        </div>
        {total > 0 ? (
          <div>
            <div className="mb-1.5 text-[0.74rem] font-medium text-[var(--fg-muted)]">등급 구성</div>
            <SegmentBar
              legendAlign="center"
              segments={[
                { key: 'CRITICAL', value: d.critical, tone: 'red' },
                { key: 'WATCH', value: d.watch, tone: 'amber' },
                { key: 'INFO', value: d.info, tone: 'blue' },
                { key: '정상', value: d.normal, tone: 'green' },
              ]}
            />
            <div className="mt-2 text-[0.7rem] text-[var(--fg-subtle)]">등급을 선택하면 해당 설비 목록을 확인할 수 있습니다.</div>
          </div>
        ) : null}
      </CardBody>
    </Card>
  );
}
