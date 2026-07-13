/**
 * ============================================================================
 * 파일: src/modules/reports/report-mgmt/components/ReportDrawer.tsx
 * 목적: 보고서 상세 드로어 (탭형)
 * 설명: 개요/미리보기/데이터 구성/검토·승인/배포/버전 이력/생성 로그 탭으로 구성한다.
 *       데이터 구성 탭의 원천 데이터는 원본 모듈로 이동할 수 있고, 검토·승인 탭은
 *       승인 단계 타임라인과 검토·승인·수정 요청 액션을 제공한다(위험 액션은 확인
 *       모달). 배포 탭은 수신자·채널·발송 결과와 배포·재발송을 제공한다. AI 초안은
 *       항상 "AI 초안"으로 표기하고, 잠정 데이터 포함 시 경고를 노출한다. 공식 확정·
 *       배포는 승인 절차를 거친다.
 * 주요 export: ReportDrawer
 * ============================================================================
 */
import { Drawer } from '@/shared/ui/Drawer';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { useNavStore } from '@/core/router/navStore';
import { useReportStore, type ReportTab } from '../store';
import { REPORT_TYPE, GEN_METHOD, CYCLE, CHANNEL } from '../mock';
import { TypeBadge, GenBadge, ReviewBadge, DeployBadge, AiDraftTag, Freshness } from './bits';

const TABS: { id: ReportTab; label: string; icon: string }[] = [
  { id: 'overview', label: '개요', icon: 'list-checks' },
  { id: 'preview', label: '미리보기', icon: 'file-text' },
  { id: 'data', label: '데이터 구성', icon: 'database' },
  { id: 'review', label: '검토·승인', icon: 'shield-check' },
  { id: 'deploy', label: '배포', icon: 'send' },
  { id: 'versions', label: '버전 이력', icon: 'history' },
  { id: 'logs', label: '생성 로그', icon: 'scroll-text' },
];

function KV({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid gap-0.5">
      <span className="text-[0.72rem] text-[var(--fg-subtle)]">{label}</span>
      <span className="text-[0.84rem] font-medium">{value}</span>
    </div>
  );
}

const STATE_META: Record<string, { tone: string; icon: string }> = {
  done: { tone: 'green', icon: 'check-circle' },
  current: { tone: 'amber', icon: 'clock' },
  pending: { tone: 'neutral', icon: 'minus' },
  rejected: { tone: 'red', icon: 'x-circle' },
};

export function ReportDrawer() {
  const id = useReportStore((s) => s.drawerId);
  const tab = useReportStore((s) => s.drawerTab);
  const setTab = useReportStore((s) => s.setDrawerTab);
  const reports = useReportStore((s) => s.data.reports);
  const close = useReportStore((s) => s.closeReport);
  const navigate = useNavStore((s) => s.navigate);
  const askConfirm = useReportStore((s) => s.askConfirm);
  const markReviewed = useReportStore((s) => s.markReviewed);
  const requestChange = useReportStore((s) => s.requestChange);
  const approve = useReportStore((s) => s.approve);
  const deploy = useReportStore((s) => s.deploy);
  const redeploy = useReportStore((s) => s.redeploy);
  const retry = useReportStore((s) => s.retry);
  const notify = useReportStore((s) => s.notify);

  const r = reports.find((x) => x.id === id);
  if (!r) return null;
  const type = REPORT_TYPE[r.type];

  // 하단 액션 — 현재 상태에 따라 다음 단계 버튼 노출
  const actions: React.ReactNode[] = [];
  if (r.gen === 'failed' || r.gen === 'dataShort') actions.push(<Act key="retry" icon="refresh-cw" label="재시도" onClick={() => retry(r.id)} />);
  if (r.gen === 'generated' && (r.review === 'reviewPending' || r.review === 'reviewing')) {
    actions.push(<Act key="rev" icon="check-circle" label="검토 완료" onClick={() => markReviewed(r.id)} />);
    actions.push(<Act key="chg" icon="file-pen" label="수정 요청" onClick={() => requestChange(r.id, '검토 의견 반영 요청')} />);
  }
  if (r.review === 'approvalPending') actions.push(<Act key="app" icon="shield-check" label="승인" accent onClick={() => askConfirm({ title: '보고서 승인', desc: `"${r.name}"을(를) 최종 승인합니다. 승인 후 배포할 수 있습니다.`, onOk: () => approve(r.id) })} />);
  if (r.review === 'approved' && r.deploy !== 'deployed' && r.deploy !== 'deploying') actions.push(<Act key="dep" icon="send" label="배포" accent onClick={() => askConfirm({ title: '보고서 배포', desc: `"${r.name}"을(를) 수신자에게 배포합니다.`, onOk: () => deploy(r.id) })} />);
  actions.push(<Act key="dl" icon="download" label="다운로드" onClick={() => notify(r.gen === 'generated' ? '파일을 다운로드합니다. (Mock)' : '생성 완료 후 다운로드할 수 있습니다.')} />);

  return (
    <Drawer
      open onClose={close} widthClass="w-[600px]"
      title={<span className="flex flex-wrap items-center gap-2"><Icon name={type.icon} size={17} className="text-[var(--fg-muted)]" /><span className="max-w-[320px] truncate" title={r.name}>{r.name}</span>{r.aiDraft ? <AiDraftTag /> : null}</span>}
      subtitle={<span className="flex flex-wrap items-center gap-1.5"><TypeBadge type={r.type} /> · {r.id} · {r.period}</span>}
      footer={<div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{actions}</div>}
    >
      {/* 잠정 데이터 경고 */}
      {r.provisional ? (
        <div className="mb-3 flex items-center gap-2 rounded-lg border border-[var(--amber)]/40 bg-[var(--amber-soft)] px-3 py-2 text-[0.78rem] font-medium">
          <Icon name="alert-triangle" size={14} className="shrink-0 text-[var(--amber)]" />검토 중·잠정 데이터가 포함되어 있습니다. 확정값이 아닙니다.
        </div>
      ) : null}
      {(r.gen === 'failed' || r.gen === 'dataShort') && r.failReason ? (
        <div className="mb-3 flex items-start gap-2 rounded-lg border border-[var(--red)]/40 bg-[var(--red-soft)] px-3 py-2 text-[0.78rem]">
          <Icon name="alert-octagon" size={14} className="mt-0.5 shrink-0 text-[var(--red)]" /><span><span className="font-semibold text-[var(--red)]">생성 실패 원인 · </span>{r.failReason}</span>
        </div>
      ) : null}

      {/* 3축 상태 요약 */}
      <div className="mb-3 grid grid-cols-3 gap-2">
        <StatusCell label="생성 상태"><GenBadge status={r.gen} /></StatusCell>
        <StatusCell label="검토 상태">{r.review === 'none' ? <span className="text-[0.78rem] text-[var(--fg-subtle)]">—</span> : <ReviewBadge status={r.review} />}</StatusCell>
        <StatusCell label="배포 상태">{r.deploy === 'none' ? <span className="text-[0.78rem] text-[var(--fg-subtle)]">—</span> : <DeployBadge status={r.deploy} />}</StatusCell>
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
          <p className="text-[0.84rem] text-[var(--fg-muted)]">{r.desc}</p>
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
            <KV label="적용 도메인" value={r.domainLabel} />
            <KV label="대상 공장·라인" value={`${r.plant} · ${r.lines}`} />
            <KV label="생성 주기" value={CYCLE[r.cycle]} />
            <KV label="생성 방식" value={GEN_METHOD[r.method]} />
            <KV label="템플릿" value={r.template} />
            <KV label="파일 형식" value={r.formats.join(' · ')} />
            <KV label="작성자" value={r.author} />
            <KV label="검토자 / 승인자" value={`${r.reviewer ?? '미지정'} / ${r.approver ?? '미지정'}`} />
            <KV label="데이터 기준 시각" value={<span className="tnum">{r.dataAsOf}</span>} />
            <KV label="파일 크기 / 페이지" value={`${r.fileSize ?? '—'} · ${r.pages ? `${r.pages}p` : '—'}`} />
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
            <div className="mb-1.5 text-[0.82rem] font-semibold">포함 섹션</div>
            <div className="flex flex-wrap gap-1.5">{r.sections.map((s) => <span key={s} className="rounded-md bg-[var(--surface-2)] px-2 py-0.5 text-[0.76rem] text-[var(--fg-muted)]">{s}</span>)}</div>
          </div>
        </div>
      ) : null}

      {tab === 'preview' ? (
        <div className="grid gap-3">
          {r.pages > 0 ? (
            <>
              <div className="flex items-center justify-between text-[0.78rem]">
                <span className="font-semibold">PDF 미리보기 <span className="font-normal text-[var(--fg-subtle)]">Mock</span></span>
                <span className="flex items-center gap-1.5 text-[var(--fg-muted)]"><Icon name="search" size={12} />{r.pages}페이지</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {Array.from({ length: Math.min(6, r.pages) }).map((_, i) => (
                  <div key={i} className="flex aspect-[3/4] flex-col gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] p-2">
                    <div className="h-1.5 w-2/3 rounded bg-[var(--border-strong)]" />
                    <div className="h-1 w-full rounded bg-[var(--border)]" />
                    <div className="h-1 w-5/6 rounded bg-[var(--border)]" />
                    <div className="mt-auto grid grid-cols-2 gap-1">
                      <div className="h-6 rounded bg-[var(--border)]" /><div className="h-6 rounded bg-[var(--border)]" />
                    </div>
                    <span className="text-center text-[0.62rem] text-[var(--fg-subtle)]">{i + 1}p</span>
                  </div>
                ))}
              </div>
              <p className="flex items-center gap-1.5 text-[0.72rem] text-[var(--fg-subtle)]"><Icon name="info" size={12} />목차·확대·페이지 이동은 실제 파일 저장소 연동 시 제공됩니다.</p>
            </>
          ) : (
            <Empty icon="file-text" text="아직 생성된 파일이 없습니다." sub="생성이 완료되면 미리보기가 표시됩니다." />
          )}
        </div>
      ) : null}

      {tab === 'data' ? (
        <div className="grid gap-3">
          <div className="flex items-center justify-between text-[0.78rem]">
            <span className="font-semibold">사용한 원천 데이터</span>
            <span className="tnum text-[var(--fg-subtle)]">기준 {r.dataAsOf}</span>
          </div>
          {r.sources.length > 0 ? (
            <div className="grid gap-1.5">
              {r.sources.map((s) => (
                <button key={s.label} disabled={!s.module} onClick={() => { if (s.module) { close(); navigate(s.module); } }}
                  className={cn('flex items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-left', s.module && 'transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)]')}>
                  <span className="min-w-0"><span className="block truncate text-[0.8rem] font-medium">{s.label}</span><span className="tnum text-[0.72rem] text-[var(--fg-subtle)]">갱신 {s.updatedAt}</span></span>
                  <span className="flex shrink-0 items-center gap-2">
                    <span className="tnum text-[0.82rem] font-semibold">{s.value}</span>
                    <Freshness f={s.freshness} />
                    {s.module ? <Icon name="arrow-up-right" size={13} className="text-[var(--fg-subtle)]" /> : null}
                  </span>
                </button>
              ))}
              <p className="flex items-center gap-1.5 text-[0.72rem] text-[var(--fg-subtle)]"><Icon name="info" size={12} />항목을 클릭하면 원본 모듈로 이동합니다. 잠정값은 확정값이 아닙니다.</p>
            </div>
          ) : <Empty icon="database" text="원천 데이터 정보가 없습니다." />}
        </div>
      ) : null}

      {tab === 'review' ? (
        <div className="grid gap-3">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
            <div className="mb-2 text-[0.82rem] font-semibold">승인 흐름</div>
            {r.approvals.length > 0 ? (
              <ul className="grid gap-0.5">
                {r.approvals.map((a, i) => {
                  const m = STATE_META[a.state];
                  const last = i === r.approvals.length - 1;
                  return (
                    <li key={i} className="flex gap-2.5">
                      <div className="flex flex-col items-center">
                        <span className="mt-0.5 grid h-5 w-5 place-items-center rounded-full" style={{ background: `var(--${m.tone}-soft)`, color: `var(--${m.tone})` }}><Icon name={m.icon} size={12} /></span>
                        {!last ? <span className="w-px flex-1 bg-[var(--border)]" /> : null}
                      </div>
                      <div className="pb-2.5 text-[0.82rem]">
                        <span className="font-medium">{a.name}</span>
                        <span className="ml-1.5 text-[0.72rem] text-[var(--fg-subtle)]">{a.role}{a.assignee ? ` · ${a.assignee}` : ''}</span>
                        {a.at ? <span className="tnum ml-1.5 text-[0.72rem] text-[var(--fg-subtle)]">{a.at}</span> : null}
                        {a.comment ? <div className="mt-0.5 text-[0.74rem] text-[var(--fg-muted)]">"{a.comment}"</div> : null}
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : <p className="text-[0.8rem] text-[var(--fg-muted)]">아직 검토·승인 단계가 없습니다.</p>}
          </div>
          <div className="flex flex-wrap gap-2">
            {(r.review === 'reviewPending' || r.review === 'reviewing') ? (
              <>
                <MiniBtn icon="check-circle" label="검토 완료" onClick={() => markReviewed(r.id)} />
                <MiniBtn icon="file-pen" label="수정 요청" onClick={() => requestChange(r.id, '검토 의견 반영 요청')} />
              </>
            ) : null}
            {r.review === 'approvalPending' ? <MiniBtn icon="shield-check" label="승인" accent onClick={() => askConfirm({ title: '보고서 승인', desc: `"${r.name}"을(를) 최종 승인합니다.`, onOk: () => approve(r.id) })} /> : null}
          </div>
          <p className="flex items-center gap-1.5 text-[0.72rem] text-[var(--fg-subtle)]"><Icon name="info" size={12} />보고서 유형에 따라 승인 단계가 다릅니다. ESG·MRV·외부 제출 보고서는 책임자 승인이 필요합니다.</p>
        </div>
      ) : null}

      {tab === 'deploy' ? (
        <div className="grid gap-3">
          {r.recipients.length > 0 ? (
            <div className="divide-y divide-[var(--border)] overflow-hidden rounded-xl border border-[var(--border)]">
              {r.recipients.map((rc, i) => (
                <div key={i} className="flex items-center justify-between gap-2 px-3 py-2 text-[0.82rem]">
                  <span className="flex items-center gap-1.5"><Icon name={CHANNEL[rc.channel].icon} size={13} className="text-[var(--fg-muted)]" />{rc.name}<span className="text-[0.72rem] text-[var(--fg-subtle)]">{rc.dept}</span></span>
                  <span className="flex items-center gap-1.5">
                    <span className="text-[0.72rem] text-[var(--fg-subtle)]">{CHANNEL[rc.channel].label}</span>
                    <span className="inline-flex items-center gap-1 text-[0.74rem] font-medium" style={{ color: rc.state === 'sent' ? 'var(--green)' : rc.state === 'failed' ? 'var(--red)' : 'var(--fg-muted)' }}>
                      <Icon name={rc.state === 'sent' ? 'check-circle' : rc.state === 'failed' ? 'x-circle' : 'clock'} size={12} />{rc.state === 'sent' ? '발송 완료' : rc.state === 'failed' ? '실패' : '대기'}
                    </span>
                  </span>
                </div>
              ))}
            </div>
          ) : <Empty icon="send" text="지정된 수신자가 없습니다." />}
          <div className="flex flex-wrap gap-2">
            {r.review === 'approved' && r.deploy !== 'deployed' ? <MiniBtn icon="send" label="배포" accent onClick={() => askConfirm({ title: '보고서 배포', desc: `"${r.name}"을(를) 배포합니다.`, onOk: () => deploy(r.id) })} /> : null}
            {r.deploy === 'deployFailed' ? <MiniBtn icon="refresh-cw" label="실패 수신자 재발송" onClick={() => redeploy(r.id)} /> : null}
          </div>
          <p className="flex items-center gap-1.5 text-[0.72rem] text-[var(--fg-subtle)]"><Icon name="info" size={12} />초기 단계에서는 실제 메일 발송 대신 발송 상태·이력을 시뮬레이션합니다.</p>
        </div>
      ) : null}

      {tab === 'versions' ? (
        <div className="grid gap-2">
          {r.versions.length > 0 ? r.versions.map((v) => (
            <div key={v.version} className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
              <div className="flex items-center justify-between">
                <span className="tnum font-semibold">{v.version}</span>
                <span className="tnum text-[0.72rem] text-[var(--fg-subtle)]">{v.at}</span>
              </div>
              <div className="mt-0.5 text-[0.8rem] text-[var(--fg-muted)]">{v.change}</div>
              <div className="mt-1 flex items-center gap-2 text-[0.72rem] text-[var(--fg-subtle)]"><span>변경자 {v.by}</span><span>· 데이터 기준 {v.dataAsOf}</span></div>
            </div>
          )) : <Empty icon="history" text="버전 이력이 없습니다." />}
        </div>
      ) : null}

      {tab === 'logs' ? (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
          <ul className="grid gap-0.5">
            {r.logs.map((l, i) => (
              <li key={i} className="flex gap-2.5">
                <div className="flex flex-col items-center">
                  <span className={cn('mt-1 h-2 w-2 shrink-0 rounded-full', l.level === 'error' ? 'bg-[var(--red)]' : l.level === 'warn' ? 'bg-[var(--amber)]' : i === r.logs.length - 1 ? 'bg-[var(--accent)]' : 'bg-[var(--fg-subtle)]')} />
                  {i !== r.logs.length - 1 ? <span className="w-px flex-1 bg-[var(--border)]" /> : null}
                </div>
                <div className="pb-2 text-[0.8rem]">
                  <span className="tnum mr-2 text-[var(--fg-subtle)]">{l.time}</span>
                  <span style={l.level === 'error' ? { color: 'var(--red)' } : l.level === 'warn' ? { color: 'var(--amber)' } : undefined}>{l.label}</span>
                  {l.by ? <span className="ml-1.5 text-[0.72rem] text-[var(--fg-subtle)]">{l.by}</span> : null}
                </div>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </Drawer>
  );
}

function Act({ icon, label, accent, onClick }: { icon: string; label: string; accent?: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} style={accent ? { background: 'var(--accent)', color: 'var(--accent-fg)' } : undefined}
      className={cn('inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-[0.8rem] font-medium', !accent && 'border border-[var(--border)] hover:bg-[var(--surface-2)]')}>
      <Icon name={icon} size={14} />{label}
    </button>
  );
}
function MiniBtn({ icon, label, accent, onClick }: { icon: string; label: string; accent?: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} style={accent ? { background: 'var(--accent)', color: 'var(--accent-fg)' } : undefined}
      className={cn('inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[0.78rem] font-medium', !accent && 'border border-[var(--border)] hover:bg-[var(--surface-2)]')}>
      <Icon name={icon} size={13} />{label}
    </button>
  );
}
function StatusCell({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2 text-center">
      <div className="mb-1 text-[0.66rem] text-[var(--fg-subtle)]">{label}</div>
      <div className="flex justify-center">{children}</div>
    </div>
  );
}
function Empty({ icon, text, sub }: { icon: string; text: string; sub?: string }) {
  return (
    <div className="grid place-items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] py-8 text-center">
      <Icon name={icon} size={22} className="text-[var(--fg-subtle)]" />
      <div className="text-[0.84rem] font-medium">{text}</div>
      {sub ? <p className="text-[0.76rem] text-[var(--fg-muted)]">{sub}</p> : null}
    </div>
  );
}
