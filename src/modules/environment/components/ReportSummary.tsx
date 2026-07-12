/**
 * ============================================================================
 * 파일: src/modules/environment/components/ReportSummary.tsx
 * 목적: 환경 보고 요약 카드 + 일일 환경 관리 보고서 미리보기 모달
 * 설명: 카드는 일일/주간/월간 요약과 "미리 보기" 버튼을 제공한다. 미리보기 모달은
 *       실제 결재란·문서번호·번호 매긴 섹션·테두리 표를 갖춘 정식 보고서 서식으로,
 *       현재 측정값·방지시설·이벤트·센서 데이터에서 파생한 내용을 채운다. 확인 후
 *       PDF·Excel로 내보낸다(Mock: 토스트 표시). 실제 규제 제출 서식은 2차 범위.
 * 주요 export: ReportSummary, ReportModal
 * ============================================================================
 */
import type { ReactNode } from 'react';
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { Modal } from '@/shared/ui/Modal';
import { Icon } from '@/shared/ui/Icon';
import { useUiStore } from '@/core/shell/uiStore';
import { useEnvStore } from '../store';
import {
  METRIC, BAND, SEVERITY, EVENT_STATUS, FACILITY_STATUS, FACILITY_KIND, SENSOR_STATUS,
  OPEN_STATUS, bandOf, ratioOf, sensorQuality, type Measurement, type Facility,
} from '../mock';

/** 보고서 기준일 (Mock — 실제 연결 시 서버 생성 시각 사용) */
const REPORT_DATE = '2026-07-12';

/** 오늘 준수 지표 타일 (tone 지정 시 강조 배경) */
function Tile({ label, value, unit, sub, tone }: { label: string; value: string | number; unit?: string; sub?: string; tone?: 'red' | 'amber' }) {
  const bg = tone === 'red' ? 'var(--red-soft)' : tone === 'amber' ? 'var(--amber-soft)' : 'var(--surface)';
  const bd = tone === 'red' ? 'var(--red)' : tone === 'amber' ? 'var(--amber)' : 'var(--border)';
  const fg = tone === 'red' ? 'var(--red)' : tone === 'amber' ? 'var(--amber)' : 'var(--fg)';
  return (
    <div className="rounded-lg border p-2.5" style={{ background: bg, borderColor: tone ? bd : 'var(--border)' }}>
      <div className="text-[0.72rem] text-[var(--fg-subtle)]">{label}</div>
      <div className="tnum mt-0.5 text-[1.05rem] font-bold leading-none" style={{ color: fg }}>
        {value}
        {unit ? <span className="ml-0.5 text-[0.72rem] font-normal text-[var(--fg-muted)]">{unit}</span> : null}
      </div>
      {sub ? <div className="mt-1 text-[0.68rem] text-[var(--fg-subtle)]">{sub}</div> : null}
    </div>
  );
}

export function ReportSummary() {
  const data = useEnvStore((s) => s.data);
  const openReport = useEnvStore((s) => s.openReport);
  const { measurements, facilities, events, sensors, report } = data;

  // 오늘 준수 상태 — 미리보기(ReportModal)와 동일한 파생 로직으로 계산해 값이 항상 일치한다.
  const legalExceed = measurements.filter((m) => m.value >= m.legalLimit).length;
  const inhouseExceed = measurements.filter((m) => bandOf(m) === 'exceed').length;
  const near = measurements.filter((m) => ['near', 'caution'].includes(bandOf(m))).length;
  const facWarn = facilities.filter((f) => f.status !== 'ok').length;
  const openEvents = events.filter((e) => OPEN_STATUS.includes(e.status)).length;
  const sensorBad = sensors.filter((s) => sensorQuality(s.status) !== 'ok').length;
  const collectRate = sensors.length ? Math.round(((sensors.length - sensorBad) / sensors.length) * 100) : 100;

  // 종합 판정: 법적 초과가 있으면 심각(red), 사내 초과/근접/설비 이상이면 주의(amber), 그 외 정상(green)
  const level: 'red' | 'amber' | 'green' =
    legalExceed > 0 ? 'red' : inhouseExceed > 0 || near > 0 || facWarn > 0 || openEvents > 0 ? 'amber' : 'green';
  const banner = {
    red: { icon: 'alert-triangle', title: `법적 배출허용기준 초과 ${legalExceed}건`, desc: '즉시 원인 파악 및 현장 점검이 필요합니다.' },
    amber: { icon: 'alert-circle', title: '법적 기준 초과 없음 · 관리기준 근접 항목 있음', desc: `사내 초과 ${inhouseExceed} · 근접 ${near} · 미처리 이벤트 ${openEvents}건을 확인하세요.` },
    green: { icon: 'shield-check', title: '법적·사내 기준 초과 없음 — 정상 감시 유지', desc: '전 측정점이 관리기준 이내에서 안정적으로 감시되고 있습니다.' },
  }[level];
  const bnBg = level === 'red' ? 'var(--red-soft)' : level === 'amber' ? 'var(--amber-soft)' : 'var(--green-soft)';
  const bnFg = level === 'red' ? 'var(--red)' : level === 'amber' ? 'var(--amber)' : 'var(--green)';

  return (
    <Card className="flex flex-col">
      <CardHeader
        title={
          <span className="flex items-center gap-2">
            <Icon name="file-bar-chart" size={16} className="text-[var(--fg-muted)]" />환경 보고 요약
            <span className="tnum text-[0.72rem] font-normal text-[var(--fg-subtle)]">기준일 {REPORT_DATE}</span>
          </span>
        }
        actions={
          <button onClick={openReport} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border)] px-2.5 text-[0.78rem] font-medium hover:bg-[var(--surface-2)]">
            <Icon name="eye" size={14} />미리 보기
          </button>
        }
      />
      <CardBody className="grid gap-3">
        {/* 오늘 종합 준수 판정 배너 */}
        <div className="flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5" style={{ background: bnBg, borderColor: bnFg }}>
          <Icon name={banner.icon} size={17} className="mt-0.5 shrink-0" style={{ color: bnFg }} />
          <div className="grid gap-0.5">
            <div className="text-[0.86rem] font-semibold" style={{ color: bnFg }}>{banner.title}</div>
            <div className="text-[0.74rem] text-[var(--fg-muted)]">{banner.desc}</div>
          </div>
        </div>

        {/* 오늘 핵심 준수 지표 (미리보기 보고서와 동일한 값) */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          <Tile label="법적 기준 초과" value={legalExceed} unit="건" tone={legalExceed > 0 ? 'red' : undefined} sub="배출허용기준 초과" />
          <Tile label="사내 기준 초과" value={inhouseExceed} unit="건" tone={inhouseExceed > 0 ? 'red' : undefined} sub="관리기준(=100%) 초과" />
          <Tile label="기준 근접" value={near} unit="건" tone={near > 0 ? 'amber' : undefined} sub="관리기준 70~100%" />
          <Tile label="방지시설 점검 권고" value={facWarn} unit="대" tone={facWarn > 0 ? 'amber' : undefined} sub={`전체 ${facilities.length}대`} />
          <Tile label="미처리 이벤트" value={openEvents} unit="건" tone={openEvents > 0 ? 'amber' : undefined} sub={`총 ${events.length}건 중`} />
          <Tile label="데이터 수집률" value={collectRate} unit="%" tone={collectRate < 100 ? 'amber' : undefined} sub={`센서 ${sensors.length}개 · 이상 ${sensorBad}`} />
        </div>

        {/* 집계 컨텍스트 (주간·월간 참고 지표) */}
        <div className="tnum flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-[var(--border)] pt-2.5 text-[0.74rem] text-[var(--fg-muted)]">
          <span>일일 배출량 <b className="font-semibold text-[var(--fg)]">{report.dailyEmission}</b></span>
          <span>주간 초과 <b className="font-semibold text-[var(--fg)]">{report.weekExceed}</b> · 근접 <b className="font-semibold text-[var(--fg)]">{report.weekNear}</b></span>
          <span>월간 추세 <b className="font-semibold text-[var(--fg)]">{report.monthTrend}</b></span>
          <span>누적 초과 <b className="font-semibold text-[var(--fg)]">{report.exceedHistory}건</b></span>
        </div>

        <p className="text-[0.72rem] text-[var(--fg-subtle)]">미리 보기에서 일일 환경 관리 보고서를 확인한 뒤 PDF·Excel로 내보낼 수 있습니다. (Mock 단계: 내보내기는 토스트로 표시)</p>
      </CardBody>
    </Card>
  );
}

/* ── 보고서 문서 서식 요소 ──────────────────────────────────────────────── */

/** 번호 매긴 섹션 제목 */
function Sec({ no, title, children }: { no: number; title: string; children: ReactNode }) {
  return (
    <section className="grid gap-2">
      <h3 className="flex items-center gap-2 border-b-2 border-[var(--fg)]/70 pb-1 text-[0.9rem] font-bold">
        <span className="grid h-5 w-5 place-items-center rounded bg-[var(--fg)] text-[0.72rem] font-bold text-[var(--bg)]">{no}</span>
        {title}
      </h3>
      {children}
    </section>
  );
}

const th = 'border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1.5 text-[0.72rem] font-semibold text-[var(--fg-muted)] whitespace-nowrap';
const td = 'border border-[var(--border)] px-2.5 py-1.5 text-[0.78rem] whitespace-nowrap';

/** 판정 라벨 (밴드 → 텍스트) */
function verdict(m: Measurement) {
  const b = BAND[bandOf(m)];
  return <span className="font-semibold" style={{ color: `var(--${b.tone})` }}>{b.label}</span>;
}
function filterPct(f: Facility): number | null {
  return f.filterLimit > 0 ? Math.round((f.filterHours / f.filterLimit) * 100) : null;
}

/* ── 일일 환경 관리 보고서 미리보기 모달 ───────────────────────────────── */

export function ReportModal() {
  const open = useEnvStore((s) => s.reportOpen);
  const close = useEnvStore((s) => s.closeReport);
  const data = useEnvStore((s) => s.data);
  const notify = useEnvStore((s) => s.notify);
  const plant = useUiStore((s) => s.plant); // 상단에서 선택한 공장을 보고서에 반영

  if (!open) return null;

  const { measurements, facilities, events, sensors, report, freshness } = data;

  // 파생 집계
  const legalExceed = measurements.filter((m) => m.value >= m.legalLimit).length;
  const inhouseExceed = measurements.filter((m) => bandOf(m) === 'exceed').length;
  const near = measurements.filter((m) => ['near', 'caution'].includes(bandOf(m))).length;
  const flagged = measurements.filter((m) => ['near', 'caution', 'exceed'].includes(bandOf(m)));
  const facWarn = facilities.filter((f) => f.status !== 'ok');
  const openEvents = events.filter((e) => OPEN_STATUS.includes(e.status));
  const doneEvents = events.length - openEvents.length;
  const sensorBad = sensors.filter((s) => sensorQuality(s.status) !== 'ok');
  const collectRate = sensors.length ? Math.round(((sensors.length - sensorBad.length) / sensors.length) * 100) : 100;

  const opinion =
    `금일 대기배출 감시 결과 법적 배출허용기준 초과 ${legalExceed}건, 사내 관리기준 초과 ${inhouseExceed}건이 확인되었습니다. ` +
    `사내 관리기준 근접(70~100%) 항목은 ${near}건이며, 대기오염 방지시설 ${facilities.length}대 중 ${facWarn.length}대에 대해 점검이 권고됩니다. ` +
    `환경 이상 이벤트는 총 ${events.length}건(미처리 ${openEvents.length}건) 발생하였고, 센서 데이터 수집률은 ${collectRate}%(이상 ${sensorBad.length}건)입니다. ` +
    `${legalExceed === 0 ? '법적 기준 초과는 없으며 정상 범위에서 감시가 유지되고 있습니다.' : '법적 기준 초과 항목에 대해 즉시 원인 파악 및 현장 점검이 필요합니다.'}`;

  return (
    <Modal
      open onClose={close} widthClass="w-[900px]" bodyMaxHeight="82vh"
      title={<span className="flex items-center gap-2"><Icon name="file-text" size={16} />환경 보고서 미리 보기<span className="text-[0.8rem] font-normal text-[var(--fg-muted)]">일일 환경 관리 보고서</span></span>}
      footer={
        <>
          <button onClick={() => notify('Excel로 내보냅니다. (Mock)')} className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] px-3.5 py-2 text-[0.84rem] font-medium hover:bg-[var(--surface-2)]"><Icon name="download" size={14} />Excel</button>
          <button onClick={() => notify('PDF로 내보냅니다. (Mock)')} className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-[0.84rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}><Icon name="download" size={14} />PDF 내보내기</button>
        </>
      }
    >
      {/* 문서 용지 */}
      <div className="mx-auto grid max-w-[760px] gap-5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-7 py-6">
        {/* 표제부 */}
        <header className="border-b-2 border-[var(--fg)] pb-3">
          <div className="text-[1.35rem] font-bold tracking-tight">일일 환경 관리 보고서</div>
          <div className="mt-0.5 text-[0.82rem] text-[var(--fg-muted)]">{plant} · 대기배출 감시 및 초과 예방</div>
          <div className="tnum mt-1.5 text-[0.72rem] text-[var(--fg-subtle)]">
            문서번호 ENV-DR-{REPORT_DATE.replace(/-/g, '')} · 보고구분 일일 · 관리부서 환경안전팀
          </div>
        </header>

        {/* 보고 개요 */}
        <table className="w-full border-collapse">
          <tbody>
            <tr>
              <td className={`${th} w-[110px]`}>작성 일시</td><td className={td}>{REPORT_DATE} {freshness.lastRecv}</td>
              <td className={`${th} w-[110px]`}>적용 기준</td><td className={td}>사내 관리기준 (법적 기준 병기)</td>
            </tr>
            <tr>
              <td className={th}>측정 대상</td><td className={td}>배출구/측정점 {measurements.length}개 · 방지시설 {facilities.length}대</td>
              <td className={th}>데이터 수집률</td><td className={td}>{collectRate}% (센서 {sensors.length}개 중 이상 {sensorBad.length})</td>
            </tr>
            <tr>
              <td className={th}>작성 방식</td><td className={td}>시스템 자동 생성 (Mock)</td>
              <td className={th}>보고 대상</td><td className={td}>공장장 · 환경안전팀장</td>
            </tr>
          </tbody>
        </table>

        {/* 1. 종합 의견 */}
        <Sec no={1} title="종합 의견">
          <p className="rounded-lg bg-[var(--surface-2)] px-4 py-3 text-[0.82rem] leading-relaxed">{opinion}</p>
        </Sec>

        {/* 2. 배출 농도 측정 현황 */}
        <Sec no={2} title="배출 농도 측정 현황">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-center">
              <thead>
                <tr>
                  <th className={th}>배출구</th><th className={th}>공정</th><th className={th}>측정 항목</th>
                  <th className={th}>현재값</th><th className={th}>법적 기준</th><th className={th}>사내 기준</th>
                  <th className={th}>기준 대비</th><th className={th}>판정</th>
                </tr>
              </thead>
              <tbody>
                {measurements.map((m) => (
                  <tr key={m.id}>
                    <td className={`${td} text-left font-medium`}>{m.point}</td>
                    <td className={`${td} text-[var(--fg-muted)]`}>{m.process}</td>
                    <td className={td}>{METRIC[m.item].short}</td>
                    <td className={`${td} tnum font-semibold`}>{m.value} {METRIC[m.item].unit}</td>
                    <td className={`${td} tnum text-[var(--fg-muted)]`}>{m.legalLimit}</td>
                    <td className={`${td} tnum`}>{m.inhouseLimit}</td>
                    <td className={`${td} tnum font-semibold`} style={{ color: `var(--${BAND[bandOf(m)].tone})` }}>{ratioOf(m)}%</td>
                    <td className={td}>{verdict(m)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-[0.7rem] text-[var(--fg-subtle)]">기준 대비 = 현재값 / 사내 관리기준 × 100. 판정: 정상 &lt;70% · 근접 70~90% · 주의 90~100% · 초과 ≥100%.</p>
        </Sec>

        {/* 3. 기준 초과·근접 상세 */}
        <Sec no={3} title={`기준 초과·근접 상세 (${flagged.length}건)`}>
          {flagged.length === 0 ? (
            <p className="rounded-lg bg-[var(--surface-2)] px-4 py-2.5 text-[0.8rem] text-[var(--fg-muted)]">사내 관리기준 근접·초과 항목이 없습니다. 모든 측정 항목이 정상 범위입니다.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-center">
                <thead><tr><th className={th}>배출구</th><th className={th}>항목</th><th className={th}>현재값</th><th className={th}>사내 기준</th><th className={th}>기준 대비</th><th className={th}>잔여 여유</th><th className={th}>판정</th></tr></thead>
                <tbody>
                  {flagged.map((m) => (
                    <tr key={m.id}>
                      <td className={`${td} text-left font-medium`}>{m.point}</td>
                      <td className={td}>{METRIC[m.item].short}</td>
                      <td className={`${td} tnum font-semibold`}>{m.value}{METRIC[m.item].unit}</td>
                      <td className={`${td} tnum text-[var(--fg-muted)]`}>{m.inhouseLimit}</td>
                      <td className={`${td} tnum font-semibold`} style={{ color: `var(--${BAND[bandOf(m)].tone})` }}>{ratioOf(m)}%</td>
                      <td className={`${td} tnum`}>{Math.max(0, m.inhouseLimit - m.value)}{METRIC[m.item].unit}</td>
                      <td className={td}>{verdict(m)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Sec>

        {/* 4. 대기오염 방지시설 운영 현황 */}
        <Sec no={4} title="대기오염 방지시설 운영 현황">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-center">
              <thead><tr><th className={th}>설비명</th><th className={th}>종류</th><th className={th}>연결 공정</th><th className={th}>차압</th><th className={th}>유량</th><th className={th}>필터 사용</th><th className={th}>예상 점검일</th><th className={th}>상태</th></tr></thead>
              <tbody>
                {facilities.map((f) => {
                  const p = filterPct(f);
                  return (
                    <tr key={f.id}>
                      <td className={`${td} text-left font-medium`}>{f.name}</td>
                      <td className={`${td} text-[var(--fg-muted)]`}>{FACILITY_KIND[f.kind].label}</td>
                      <td className={`${td} text-[var(--fg-muted)]`}>{f.process}</td>
                      <td className={`${td} tnum`}>{f.dp ? `${f.dp} mmAq` : '—'}</td>
                      <td className={`${td} tnum text-[var(--fg-muted)]`}>{f.flow}</td>
                      <td className={`${td} tnum`}>{p == null ? '—' : `${p}%`}</td>
                      <td className={`${td} tnum text-[var(--fg-muted)]`}>{f.nextInspect}</td>
                      <td className={td}><span className="font-semibold" style={{ color: `var(--${FACILITY_STATUS[f.status].tone})` }}>{FACILITY_STATUS[f.status].label}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Sec>

        {/* 5. 환경 이상 이벤트 및 조치 현황 */}
        <Sec no={5} title="환경 이상 이벤트 및 조치 현황">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-lg border border-[var(--border)] p-2"><div className="text-[0.7rem] text-[var(--fg-subtle)]">총 발생</div><div className="tnum text-[1.05rem] font-semibold">{events.length}건</div></div>
            <div className="rounded-lg border border-[var(--border)] p-2"><div className="text-[0.7rem] text-[var(--fg-subtle)]">미처리</div><div className="tnum text-[1.05rem] font-semibold text-[var(--red)]">{openEvents.length}건</div></div>
            <div className="rounded-lg border border-[var(--border)] p-2"><div className="text-[0.7rem] text-[var(--fg-subtle)]">처리 완료</div><div className="tnum text-[1.05rem] font-semibold text-[var(--green)]">{doneEvents}건</div></div>
          </div>
          {events.length === 0 ? (
            <p className="rounded-lg bg-[var(--surface-2)] px-4 py-2.5 text-[0.8rem] text-[var(--fg-muted)]">해당 기간 환경 이상 이벤트가 없습니다.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-center">
                <thead><tr><th className={th}>시각</th><th className={th}>배출구·설비</th><th className={th}>항목</th><th className={th}>현재값</th><th className={th}>기준 대비</th><th className={th}>위험도</th><th className={th}>처리 상태</th><th className={th}>담당자</th></tr></thead>
                <tbody>
                  {events.slice(0, 10).map((e) => (
                    <tr key={e.id}>
                      <td className={`${td} tnum text-[var(--fg-muted)]`}>{e.time}</td>
                      <td className={`${td} text-left font-medium`}>{e.point}</td>
                      <td className={td}>{METRIC[e.item].short}</td>
                      <td className={`${td} tnum`}>{e.value}{METRIC[e.item].unit}</td>
                      <td className={`${td} tnum`}>{e.ratio}%</td>
                      <td className={td}><span className="font-semibold" style={{ color: `var(--${SEVERITY[e.severity].tone})` }}>{SEVERITY[e.severity].label}</span></td>
                      <td className={`${td} text-[var(--fg-muted)]`}>{EVENT_STATUS[e.status].label}</td>
                      <td className={`${td} text-[var(--fg-muted)]`}>{e.assignee ?? '미지정'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {events.length > 10 ? <p className="text-[0.7rem] text-[var(--fg-subtle)]">※ 상위 10건만 표시. 전체 내역은 상세 리포트에서 확인.</p> : null}
        </Sec>

        {/* 6. 센서·데이터 품질 현황 */}
        <Sec no={6} title="센서·데이터 품질 현황">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-lg border border-[var(--border)] p-2"><div className="text-[0.7rem] text-[var(--fg-subtle)]">전체 센서</div><div className="tnum text-[1.05rem] font-semibold">{sensors.length}개</div></div>
            <div className="rounded-lg border border-[var(--border)] p-2"><div className="text-[0.7rem] text-[var(--fg-subtle)]">데이터 수집률</div><div className="tnum text-[1.05rem] font-semibold" style={{ color: collectRate >= 95 ? 'var(--green)' : 'var(--amber)' }}>{collectRate}%</div></div>
            <div className="rounded-lg border border-[var(--border)] p-2"><div className="text-[0.7rem] text-[var(--fg-subtle)]">품질 이상</div><div className="tnum text-[1.05rem] font-semibold" style={{ color: sensorBad.length ? 'var(--amber)' : 'var(--green)' }}>{sensorBad.length}건</div></div>
          </div>
          {sensorBad.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-center">
                <thead><tr><th className={th}>센서명</th><th className={th}>항목</th><th className={th}>마지막 수신</th><th className={th}>교정 유효기간</th><th className={th}>상태</th></tr></thead>
                <tbody>
                  {sensorBad.map((s) => (
                    <tr key={s.id}>
                      <td className={`${td} text-left font-medium`}>{s.name}</td>
                      <td className={td}>{METRIC[s.item].short}</td>
                      <td className={`${td} tnum text-[var(--fg-muted)]`}>{s.lastRecv}</td>
                      <td className={`${td} tnum text-[var(--fg-muted)]`}>{s.calValid}</td>
                      <td className={td}><span className="font-semibold" style={{ color: `var(--${SENSOR_STATUS[s.status].tone})` }}>{SENSOR_STATUS[s.status].label}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="rounded-lg bg-[var(--surface-2)] px-4 py-2.5 text-[0.8rem] text-[var(--fg-muted)]">센서 데이터 품질 이상이 없습니다. 전 센서 정상 수신 중입니다.</p>
          )}
        </Sec>

        {/* 7. 종합 배출 지표 */}
        <Sec no={7} title="종합 배출 지표">
          <table className="w-full border-collapse">
            <tbody>
              <tr><td className={`${th} w-[140px]`}>일일 배출량</td><td className={td}>{report.dailyEmission}</td><td className={`${th} w-[140px]`}>월간 추세</td><td className={td}>{report.monthTrend}</td></tr>
              <tr><td className={th}>주간 초과 / 근접</td><td className={td}>초과 {report.weekExceed}건 · 근접 {report.weekNear}건</td><td className={th}>초과 이력(누적)</td><td className={td}>{report.exceedHistory}건</td></tr>
            </tbody>
          </table>
        </Sec>

        {/* 8. 특이사항 및 익일 조치 계획 */}
        <Sec no={8} title="특이사항 및 익일 조치 계획">
          <ul className="grid gap-1.5 text-[0.8rem]">
            {facWarn.slice(0, 3).map((f) => (
              <li key={f.id} className="flex gap-2"><span className="text-[var(--amber)]">•</span>{f.name} — {f.alarm ?? FACILITY_STATUS[f.status].label} 확인 및 점검 일정 검토</li>
            ))}
            {sensorBad.slice(0, 2).map((s) => (
              <li key={s.id} className="flex gap-2"><span className="text-[var(--amber)]">•</span>{s.name} — {s.note ?? SENSOR_STATUS[s.status].label} 데이터 품질 점검</li>
            ))}
            {flagged.length > 0 ? <li className="flex gap-2"><span className="text-[var(--amber)]">•</span>기준 근접·초과 {flagged.length}건 지속 모니터링 및 원인 파악</li> : null}
            {facWarn.length === 0 && sensorBad.length === 0 && flagged.length === 0 ? <li className="flex gap-2"><span className="text-[var(--green)]">•</span>특이사항 없음 — 정상 감시 상태 유지</li> : null}
          </ul>
        </Sec>

        {/* 푸터 */}
        <footer className="mt-1 flex items-center justify-between border-t border-[var(--border)] pt-2 text-[0.68rem] text-[var(--fg-subtle)]">
          <span>ENV-DR-{REPORT_DATE.replace(/-/g, '')} · 환경안전팀</span>
          <span>본 보고서는 Mock 데이터 기반 자동 생성본입니다. 규제 제출용 서식은 2차 리포트 화면에서 생성합니다.</span>
          <span>1 / 1</span>
        </footer>
      </div>
    </Modal>
  );
}
