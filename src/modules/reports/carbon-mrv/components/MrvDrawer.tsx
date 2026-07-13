/**
 * ============================================================================
 * 파일: src/modules/reports/carbon-mrv/components/MrvDrawer.tsx
 * 목적: MRV 산정 상세 드로어 (탭형)
 * 설명: 개요/활동 데이터/산정식/배출계수/데이터 품질/증빙 자료/검토·검증/변경 이력
 *       탭으로 구성한다. 산정식은 코드가 아니라 읽기 쉬운 수식(기준-프로젝트-누출)과
 *       항목별 값으로, 활동 데이터는 출처·측정 방식(직접/연동/추정/수기)을 구분해,
 *       배출계수는 출처·검증 상태와 변경 영향을, 데이터 품질은 완전성 %와 부족 원인을,
 *       증빙은 관련 데이터 연결을 보여준다. 잠정값/확정값을 구분하고, 확정·검증 완료는
 *       승인 절차를 거친다(위험 액션 확인 모달). 검증 완료 결과는 보고서로 전달한다.
 * 주요 export: MrvDrawer
 * ============================================================================
 */
import { Drawer } from '@/shared/ui/Drawer';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { useNavStore } from '@/core/router/navStore';
import { useMrvStore, type MrvTab } from '../store';
import { REDUCTION, type ActivityDatum } from '../mock';
import { ActivityBadge, ScopeBadge, CalcBadge, ReviewBadge, VerifyBadge, CompletenessMeter, Co2e, ValueTag } from './bits';

const TABS: { id: MrvTab; label: string; icon: string }[] = [
  { id: 'overview', label: '개요', icon: 'list-checks' },
  { id: 'activity', label: '활동 데이터', icon: 'database' },
  { id: 'formula', label: '산정식', icon: 'gauge' },
  { id: 'factor', label: '배출계수', icon: 'sliders-horizontal' },
  { id: 'quality', label: '데이터 품질', icon: 'shield-check' },
  { id: 'evidence', label: '증빙 자료', icon: 'paperclip' },
  { id: 'verify', label: '검토·검증', icon: 'clipboard-check' },
  { id: 'versions', label: '변경 이력', icon: 'history' },
];

const METHOD_TONE: Record<ActivityDatum['method'], string> = { '직접 측정': 'green', '시스템 연동': 'blue', '계산값': 'violet', '추정값': 'amber', '수기 입력': 'red' };

function KV({ label, value }: { label: string; value: React.ReactNode }) {
  return <div className="grid gap-0.5"><span className="text-[0.72rem] text-[var(--fg-subtle)]">{label}</span><span className="text-[0.84rem] font-medium">{value}</span></div>;
}

export function MrvDrawer() {
  const id = useMrvStore((s) => s.drawerId);
  const tab = useMrvStore((s) => s.drawerTab);
  const setTab = useMrvStore((s) => s.setDrawerTab);
  const calcs = useMrvStore((s) => s.data.calcs);
  const close = useMrvStore((s) => s.closeCalc);
  const navigate = useNavStore((s) => s.navigate);
  const askConfirm = useMrvStore((s) => s.askConfirm);
  const runCalc = useMrvStore((s) => s.runCalc);
  const markReviewed = useMrvStore((s) => s.markReviewed);
  const approve = useMrvStore((s) => s.approve);
  const setVerify = useMrvStore((s) => s.setVerify);
  const confirmCalc = useMrvStore((s) => s.confirmCalc);
  const toReport = useMrvStore((s) => s.toReport);

  const c = calcs.find((x) => x.id === id);
  if (!c) return null;
  const act = REDUCTION[c.activity];

  const actions: React.ReactNode[] = [];
  if (c.calc === 'calculable' || c.calc === 'recalcNeeded' || c.calc === 'dataShort') actions.push(<Act key="run" icon="gauge" label={c.calc === 'recalcNeeded' ? '재산정' : '산정 실행'} onClick={() => runCalc(c.id)} />);
  if (c.calc === 'calculated' && (c.review === 'reviewing' || c.review === 'none')) actions.push(<Act key="rev" icon="check-circle" label="검토 완료" onClick={() => markReviewed(c.id)} />);
  if (c.review === 'reviewed') actions.push(<Act key="app" icon="shield-check" label="승인" onClick={() => approve(c.id)} />);
  if (c.review === 'approved' && c.verify !== 'verified') actions.push(<Act key="ver" icon="clipboard-check" label="검증 완료 처리" onClick={() => askConfirm({ title: '외부 검증 완료 처리', desc: `"${c.id}"의 검증을 완료 처리합니다. 확정 후 공식 보고서에 사용할 수 있습니다.`, onOk: () => setVerify(c.id, 'verified') })} />);
  if (c.verify === 'verified' && c.calc !== 'confirmed') actions.push(<Act key="conf" icon="shield-check" label="산정 확정" accent onClick={() => askConfirm({ title: '산정 확정', desc: `"${c.id}"을(를) 확정합니다. 확정 버전은 수정할 수 없으며, 변경 시 새 버전을 생성합니다.`, onOk: () => confirmCalc(c.id) })} />);
  if (c.verify === 'verified') actions.push(<Act key="rep" icon="file-bar-chart" label="보고서로 전달" accent onClick={() => toReport(c.id)} />);

  return (
    <Drawer
      open onClose={close} widthClass="w-[620px]"
      title={<span className="flex flex-wrap items-center gap-2"><Icon name={act.icon} size={17} className="text-[var(--fg-muted)]" />{act.label}<span className="tnum text-[0.82rem] font-normal text-[var(--fg-subtle)]">{c.id}</span></span>}
      subtitle={<span className="flex flex-wrap items-center gap-1.5"><ScopeBadge scope={c.scope} /> · {c.plant} · {c.period}</span>}
      footer={actions.length ? <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{actions}</div> : undefined}
    >
      {/* 감축량 요약 헤더 */}
      <div className="mb-3 flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
        <div>
          <div className="text-[0.72rem] text-[var(--fg-subtle)]">총 감축량</div>
          <div className="flex items-center gap-2"><span className="text-[1.5rem]"><Co2e value={c.amount} /></span><ValueTag provisional={c.provisional} /></div>
          <div className="tnum mt-0.5 text-[0.72rem] text-[var(--fg-subtle)]">산정 범위 {c.uncertaintyLow.toLocaleString()}~{c.uncertaintyHigh.toLocaleString()} tCO₂e · 추정 비중 {c.estimateRatio}%</div>
        </div>
        <div className="text-right"><CompletenessMeter pct={c.completenessPct} state={c.completeness} /></div>
      </div>

      {/* 3축 상태 */}
      <div className="mb-3 grid grid-cols-3 gap-2">
        <StatusCell label="산정"><CalcBadge status={c.calc} /></StatusCell>
        <StatusCell label="검토">{c.review === 'none' ? <span className="text-[0.78rem] text-[var(--fg-subtle)]">—</span> : <ReviewBadge status={c.review} />}</StatusCell>
        <StatusCell label="검증"><VerifyBadge status={c.verify} /></StatusCell>
      </div>

      {/* 탭 */}
      <div className="mb-3 flex flex-wrap gap-1">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} className={cn('inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[0.76rem] font-medium transition-colors', tab === t.id ? 'bg-[var(--accent-soft)] text-[var(--accent)]' : 'text-[var(--fg-muted)] hover:bg-[var(--surface-2)]')}>
            <Icon name={t.icon} size={13} />{t.label}
          </button>
        ))}
      </div>

      {tab === 'overview' ? (
        <div className="grid gap-3">
          <p className="text-[0.84rem] text-[var(--fg-muted)]">{c.desc}</p>
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
            <KV label="감축 활동" value={<ActivityBadge activity={c.activity} />} />
            <KV label="배출 범위" value={<ScopeBadge scope={c.scope} />} />
            <KV label="조직 경계" value={c.boundary} />
            <KV label="대상 기간" value={c.period} />
            <KV label="기준 시나리오" value={c.baseline} />
            <KV label="프로젝트 시나리오" value={c.projectScenario} />
            <KV label="산정 담당자" value={c.owner} />
            <KV label="검토자 / 검증자" value={`${c.reviewer ?? '미지정'} / ${c.verifier ?? '미지정'}`} />
            <KV label="산정 버전" value={<span className="tnum">{c.version}</span>} />
            <KV label="산정 시각" value={<span className="tnum">{c.calculatedAt}</span>} />
          </div>
        </div>
      ) : null}

      {tab === 'activity' ? (
        <div className="grid gap-1.5">
          {c.activityData.map((a) => (
            <button key={a.item} disabled={!a.module} onClick={() => { if (a.module) { close(); navigate(a.module); } }}
              className={cn('rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 text-left', a.module && 'transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)]')}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[0.84rem] font-medium">{a.item}</span>
                <span className="tnum text-[0.9rem] font-semibold">{a.value} <span className="text-[0.72rem] font-normal text-[var(--fg-muted)]">{a.unit}</span></span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.72rem] text-[var(--fg-subtle)]">
                <span className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-medium" style={{ background: `var(--${METHOD_TONE[a.method]}-soft)`, color: `var(--${METHOD_TONE[a.method]})` }}>{a.method}</span>
                <span>출처 {a.source}</span><span>· {a.cycle}</span><span>· 갱신 {a.updatedAt}</span>
                {a.quality === 'missing' ? <span className="font-medium text-[var(--red)]">· 누락</span> : a.quality === 'estimated' ? <span className="font-medium text-[var(--amber)]">· 추정</span> : null}
                {a.module ? <Icon name="arrow-up-right" size={11} className="text-[var(--fg-subtle)]" /> : null}
              </div>
            </button>
          ))}
          <p className="flex items-center gap-1.5 text-[0.72rem] text-[var(--fg-subtle)]"><Icon name="info" size={12} />수기 입력값·추정값은 별도 표시됩니다. 항목 클릭 시 원본 모듈로 이동합니다.</p>
        </div>
      ) : null}

      {tab === 'formula' ? (
        <div className="grid gap-3">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
            <div className="mb-2 text-[0.82rem] font-semibold">산정 방법론</div>
            <p className="text-[0.82rem] text-[var(--fg-muted)]">{c.methodology}</p>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
            <div className="mb-3 text-[0.82rem] font-semibold">감축량 = 기준 시나리오 − 프로젝트 시나리오 − 누출</div>
            <div className="grid gap-2">
              <FormulaRow label="기준 시나리오 배출량" sub={c.baseline} value={c.baselineEmission} tone="fg" />
              <FormulaRow label="프로젝트 시나리오 배출량" sub={c.projectScenario} value={c.projectEmission} tone="fg" op="−" />
              <FormulaRow label="누출·간접 영향" sub="Leakage" value={c.leakage} tone="fg" op="−" />
              <div className="my-1 h-px bg-[var(--border)]" />
              <FormulaRow label="최종 감축량" sub={`반올림: 정수 tCO₂e`} value={c.amount} tone="green" op="=" strong />
            </div>
          </div>
          <p className="flex items-center gap-1.5 text-[0.72rem] text-[var(--fg-subtle)]"><Icon name="lock" size={12} />산정식 변경은 관리자 권한과 승인 절차가 필요합니다.</p>
        </div>
      ) : null}

      {tab === 'factor' ? (
        <div className="grid gap-1.5">
          {c.factors.map((f) => (
            <div key={f.name} className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[0.84rem] font-medium">{f.name}</span>
                <span className="tnum text-[0.88rem] font-semibold">{f.value} <span className="text-[0.72rem] font-normal text-[var(--fg-muted)]">{f.unit}</span></span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.72rem] text-[var(--fg-subtle)]">
                <span>출처 {f.source}</span><span>· {f.year}</span><span>· {f.region}</span><span className="tnum">· {f.version}</span>
                <span className={cn('inline-flex items-center gap-1 font-medium', f.verified ? 'text-[var(--green)]' : 'text-[var(--amber)]')}><Icon name={f.verified ? 'shield-check' : 'clock'} size={11} />{f.verified ? '검증됨' : '검토 대기'}</span>
              </div>
            </div>
          ))}
          <p className="flex items-center gap-1.5 text-[0.72rem] text-[var(--fg-subtle)]"><Icon name="info" size={12} />배출계수 변경 시 기존 산정 결과에 미치는 영향(재산정 필요 여부)이 함께 표시됩니다.</p>
        </div>
      ) : null}

      {tab === 'quality' ? (
        <div className="grid gap-3">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
            <div className="mb-2 flex items-center justify-between"><span className="text-[0.82rem] font-semibold">전체 데이터 완전성</span></div>
            <CompletenessMeter pct={c.completenessPct} state={c.completeness} />
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <Mini label="자동 수집" value={`${100 - c.estimateRatio - 8}%`} />
              <Mini label="수기 입력" value="8%" />
              <Mini label="추정값" value={`${c.estimateRatio}%`} tone={c.estimateRatio > 20 ? 'amber' : undefined} />
            </div>
          </div>
          {c.gaps.length > 0 ? (
            <div className="rounded-xl border border-[var(--amber)]/40 bg-[var(--amber-soft)]/40 p-3.5">
              <div className="mb-2 flex items-center gap-1.5 text-[0.82rem] font-semibold text-[var(--amber)]"><Icon name="alert-triangle" size={14} />부족·확인 필요 항목 {c.gaps.length}건</div>
              <ul className="grid gap-1.5">
                {c.gaps.map((g, i) => (
                  <li key={i} className="flex items-start gap-2 rounded-lg bg-[var(--surface)] px-2.5 py-2 text-[0.8rem]">
                    <Icon name={g.kind === 'missing' ? 'alert-octagon' : g.kind === 'estimated' ? 'eye' : 'clock'} size={13} className="mt-0.5 shrink-0" style={{ color: g.kind === 'missing' ? 'var(--red)' : 'var(--amber)' }} />
                    <span><span className="font-medium">{g.label}</span><span className="ml-1.5 text-[0.74rem] text-[var(--fg-muted)]">{g.detail}</span></span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-[var(--green)]/40 bg-[var(--green-soft)] px-3 py-2.5 text-[0.82rem] font-medium text-[var(--green)]"><Icon name="check-circle" size={14} />필수 데이터가 모두 확보되었습니다.</div>
          )}
        </div>
      ) : null}

      {tab === 'evidence' ? (
        <div className="grid gap-1.5">
          {c.evidence.length > 0 ? c.evidence.map((e) => (
            <div key={e.name} className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2">
              <span className="flex min-w-0 items-center gap-2">
                <Icon name="file-text" size={14} className="shrink-0 text-[var(--fg-muted)]" />
                <span className="min-w-0"><span className="block truncate text-[0.82rem] font-medium">{e.name}</span><span className="text-[0.7rem] text-[var(--fg-subtle)]">{e.type} · {e.relatedData} · {e.registeredAt}{e.validUntil ? ` · 유효 ~${e.validUntil}` : ''}</span></span>
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 text-[0.72rem] font-medium" style={{ color: e.review === 'ok' ? 'var(--green)' : e.review === 'supplement' ? 'var(--red)' : 'var(--amber)' }}>
                <Icon name={e.review === 'ok' ? 'check-circle' : e.review === 'supplement' ? 'alert-triangle' : 'clock'} size={12} />{e.review === 'ok' ? '검토 완료' : e.review === 'supplement' ? '보완 요청' : '검토 대기'}
              </span>
            </div>
          )) : (
            <div className="grid place-items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] py-8 text-center"><Icon name="paperclip" size={22} className="text-[var(--fg-subtle)]" /><span className="text-[0.84rem] font-medium">등록된 증빙 자료가 없습니다.</span></div>
          )}
        </div>
      ) : null}

      {tab === 'verify' ? (
        <div className="grid gap-3">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
            <div className="mb-2 text-[0.82rem] font-semibold">검증 체크리스트</div>
            <ul className="grid gap-1 sm:grid-cols-2">
              {c.checklist.map((ck) => (
                <li key={ck.label} className="flex items-center gap-1.5 text-[0.8rem]">
                  <Icon name={ck.state === 'pass' ? 'check-circle' : ck.state === 'fail' ? 'x-circle' : 'clock'} size={13} style={{ color: ck.state === 'pass' ? 'var(--green)' : ck.state === 'fail' ? 'var(--red)' : 'var(--amber)' }} />
                  <span className={ck.state === 'pass' ? '' : 'text-[var(--fg-muted)]'}>{ck.label}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-wrap gap-2">
            {c.verify === 'internalIng' ? <MiniBtn icon="check-circle" label="내부 검증 완료" onClick={() => setVerify(c.id, 'internalDone')} /> : null}
            {c.verify === 'internalDone' ? <MiniBtn icon="clock" label="외부 검증 준비" onClick={() => setVerify(c.id, 'externalPrep')} /> : null}
            {c.verify === 'externalPrep' ? <MiniBtn icon="eye" label="외부 검증 시작" onClick={() => setVerify(c.id, 'externalIng')} /> : null}
            {c.verify === 'externalIng' ? <MiniBtn icon="shield-check" label="검증 완료" accent onClick={() => askConfirm({ title: '외부 검증 완료', desc: `"${c.id}"의 외부 검증을 완료 처리합니다.`, onOk: () => setVerify(c.id, 'verified') })} /> : null}
            {c.verify === 'supplement' ? <MiniBtn icon="refresh-cw" label="보완 후 재검증" onClick={() => setVerify(c.id, 'internalIng')} /> : null}
          </div>
          <p className="flex items-center gap-1.5 text-[0.72rem] text-[var(--fg-subtle)]"><Icon name="info" size={12} />검증 결과: 적합 / 조건부 적합 / 보완 필요 / 부적합. 검증 완료 결과만 공식 보고서에 사용됩니다.</p>
        </div>
      ) : null}

      {tab === 'versions' ? (
        <div className="grid gap-2">
          {c.versions.map((v) => (
            <div key={v.version} className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5"><span className="tnum font-semibold">{v.version}</span>{v.confirmed ? <span className="inline-flex items-center gap-1 rounded bg-[var(--green-soft)] px-1.5 py-0.5 text-[0.66rem] font-semibold text-[var(--green)]"><Icon name="shield-check" size={10} />확정</span> : null}</span>
                <span className="tnum text-[0.72rem] text-[var(--fg-subtle)]">{v.at}</span>
              </div>
              <div className="mt-0.5 flex items-center gap-2"><Co2e value={v.amount} /><span className="text-[0.78rem] text-[var(--fg-muted)]">· {v.reason}</span></div>
              <div className="mt-1 flex flex-wrap gap-x-2 text-[0.7rem] text-[var(--fg-subtle)]"><span className="tnum">활동 {v.activityVer}</span><span className="tnum">· 계수 {v.factorVer}</span><span className="tnum">· 기준 {v.baselineVer}</span><span>· {v.by}</span></div>
            </div>
          ))}
          <p className="flex items-center gap-1.5 text-[0.72rem] text-[var(--fg-subtle)]"><Icon name="info" size={12} />확정된 산정 버전은 임의 수정하지 않고 새 버전을 생성합니다.</p>
        </div>
      ) : null}
    </Drawer>
  );
}

function Act({ icon, label, accent, onClick }: { icon: string; label: string; accent?: boolean; onClick: () => void }) {
  return <button onClick={onClick} style={accent ? { background: 'var(--accent)', color: 'var(--accent-fg)' } : undefined} className={cn('inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-[0.8rem] font-medium', !accent && 'border border-[var(--border)] hover:bg-[var(--surface-2)]')}><Icon name={icon} size={14} />{label}</button>;
}
function MiniBtn({ icon, label, accent, onClick }: { icon: string; label: string; accent?: boolean; onClick: () => void }) {
  return <button onClick={onClick} style={accent ? { background: 'var(--accent)', color: 'var(--accent-fg)' } : undefined} className={cn('inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[0.78rem] font-medium', !accent && 'border border-[var(--border)] hover:bg-[var(--surface-2)]')}><Icon name={icon} size={13} />{label}</button>;
}
function StatusCell({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2 text-center"><div className="mb-1 text-[0.66rem] text-[var(--fg-subtle)]">{label}</div><div className="flex justify-center">{children}</div></div>;
}
function Mini({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return <div className="rounded-lg bg-[var(--surface-2)] p-2"><div className="text-[0.66rem] text-[var(--fg-subtle)]">{label}</div><div className="tnum text-[0.9rem] font-semibold" style={tone ? { color: `var(--${tone})` } : undefined}>{value}</div></div>;
}
function FormulaRow({ label, sub, value, tone, op, strong }: { label: string; sub: string; value: number; tone: string; op?: string; strong?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-4 shrink-0 text-center text-[0.9rem] font-semibold text-[var(--fg-subtle)]">{op ?? ''}</span>
      <div className="min-w-0 flex-1"><span className={cn('block text-[0.82rem]', strong && 'font-semibold')}>{label}</span><span className="text-[0.7rem] text-[var(--fg-subtle)]">{sub}</span></div>
      <span className="tnum shrink-0 text-right text-[0.92rem]" style={{ color: tone === 'green' ? 'var(--green)' : 'var(--fg)', fontWeight: strong ? 700 : 600 }}>{value.toLocaleString()} <span className="text-[0.68rem] font-normal text-[var(--fg-muted)]">tCO₂e</span></span>
    </div>
  );
}
