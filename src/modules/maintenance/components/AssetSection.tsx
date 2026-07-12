/**
 * ============================================================================
 * 파일: src/modules/maintenance/components/AssetSection.tsx
 * 목적: 설비 Health·이상 점수·RUL 현황 표 + 설비 상세 드로어(탭형)
 * 설명:
 *   - 표: 감시 방식·퓨전 상태·데이터 품질까지 표시해 모든 설비가 동일 수준으로
 *     예측되는 것처럼 보이지 않게 한다. Health(낮을수록 위험)와 이상 점수
 *     (높을수록 위험)는 반대 방향 지표로 분리 표시한다.
 *   - 드로어: 종합 / 시계열 분석 / Vision AI / 알람·정비 이력 / 데이터 품질 탭.
 *     WATCH·CRITICAL에는 판단 근거(XAI)와 퓨전 판정(적용 규칙)을 반드시 표시한다.
 *     원인 후보는 확정 원인이 아니라 우선 점검 후보로 표현한다.
 * 주요 export: AssetTable, AssetDrawer
 * ============================================================================
 */
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { StatusPill } from '@/shared/ui/StatusPill';
import { HealthBar } from '@/shared/ui/HealthBar';
import { Drawer } from '@/shared/ui/Drawer';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { useMaintStore, type ModalKind, type DrawerTab } from '../store';
import {
  GRADE, MONITOR_MODE, FUSION_STATE, MAINT_STATUS, DATA_QUALITY,
  healthBand, anomalyBand, rulLabel, rulTone, type Asset,
} from '../mock';
import { DrawerVision } from './VisionSection';

/* ── 현황 표 ─────────────────────────────────────────────────────────────── */

/** 설비 중요도 칩 (A=빨강/B=앰버/C=중성) — 전달력 강화 */
const IMPORTANCE_TONE: Record<Asset['importance'], string> = { A: 'red', B: 'amber', C: 'neutral' };
export function ImportanceChip({ level }: { level: Asset['importance'] }) {
  const tone = IMPORTANCE_TONE[level];
  return (
    <span
      className="inline-flex shrink-0 items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[0.66rem] font-bold"
      style={{ background: `var(--${tone}-soft)`, color: tone === 'neutral' ? 'var(--fg-muted)' : `var(--${tone})` }}
      title={`설비 중요도 ${level}등급`}
    >
      중요도 {level}
    </span>
  );
}

// 개요 표는 핵심 열만 노출하고(가로 스크롤 방지), 세부 정보는 상세 드로어에 둔다.
export const assetColumns: Column<Asset>[] = [
  {
    header: '설비',
    cell: (r) => (
      <div className="whitespace-nowrap">
        <div className="flex items-center justify-center gap-1.5 font-medium">
          <ImportanceChip level={r.importance} />
          {r.name}
          {r.vision ? <Icon name="camera" size={12} className="shrink-0 text-[var(--fg-subtle)]" aria-label="Vision 감시 적용" /> : null}
        </div>
        <div className="tnum text-[0.72rem] text-[var(--fg-subtle)]">{r.code} · {r.process}</div>
      </div>
    ),
  },
  {
    header: '감시 / 퓨전',
    cell: (r) => (
      <div className="grid justify-items-center gap-0.5 whitespace-nowrap">
        <StatusPill tone={MONITOR_MODE[r.monitorMode].tone as never}>{MONITOR_MODE[r.monitorMode].label}</StatusPill>
        <span className="text-[0.68rem] text-[var(--fg-subtle)]">{FUSION_STATE[r.fusionState].label}</span>
        {r.onboarding ? <span className="text-[0.66rem] font-medium text-[var(--violet)]">{r.onboarding}</span> : null}
      </div>
    ),
  },
  { header: '알람 등급', cell: (r) => <StatusPill tone={GRADE[r.grade].tone as never}>{r.grade === 'normal' ? '정상' : GRADE[r.grade].label}</StatusPill> },
  {
    header: 'Health / 이상 점수',
    cell: (r) => {
      const b = anomalyBand(r.anomalyScore);
      return (
        <div className="grid justify-items-center gap-1">
          <HealthBar value={r.health} />
          <span className="tnum whitespace-nowrap text-[0.72rem] font-semibold" style={{ color: `var(--${b.tone})` }} title="이상 점수: 정상 패턴에서 벗어난 정도 (높을수록 이상)">
            <span className="font-medium text-[var(--fg-subtle)]">이상 점수</span> {r.anomalyScore}
          </span>
        </div>
      );
    },
  },
  {
    header: 'RUL / 위험 구간',
    cell: (r) => {
      const tone = rulTone(r.rul);
      return <span className="tnum whitespace-nowrap font-medium" style={{ color: tone === 'neutral' ? 'var(--fg-muted)' : `var(--${tone})` }}>{rulLabel(r.rul)}</span>;
    },
  },
  { header: '주요 전조', cell: (r) => <span className="whitespace-nowrap">{r.precursor}</span> },
  {
    header: 'AI 신뢰도 / 품질',
    cell: (r) => (
      <div className="grid justify-items-center gap-0.5 whitespace-nowrap">
        <span className="tnum">{r.aiConfidence ? `${r.aiConfidence}%` : '—'}</span>
        <StatusPill tone={DATA_QUALITY[r.dataQuality].tone as never}>{DATA_QUALITY[r.dataQuality].label}</StatusPill>
      </div>
    ),
  },
  { header: '정비 상태', cell: (r) => <StatusPill tone={MAINT_STATUS[r.maintStatus].tone as never}>{MAINT_STATUS[r.maintStatus].label}</StatusPill> },
  { header: '담당자', cell: (r) => <span className="whitespace-nowrap text-[var(--fg-muted)]">{r.assignee ?? '미지정'}</span> },
];

export function AssetTable() {
  const assets = useMaintStore((s) => s.data.assets);
  const openAsset = useMaintStore((s) => s.openAsset);
  const openList = useMaintStore((s) => s.openList);
  return (
    <Card>
      <CardHeader
        title={<span className="flex items-center gap-2">설비 Health·이상 점수·RUL 현황<span className="tnum text-[0.78rem] font-normal text-[var(--fg-subtle)]">{assets.length}대</span></span>}
        actions={
          <div className="flex items-center gap-3">
            <span className="hidden text-[0.72rem] text-[var(--fg-subtle)] sm:inline">Health는 낮을수록 · 이상 점수는 높을수록 위험</span>
            {assets.length > 0 ? <MoreButton onClick={() => openList('assets')} /> : null}
          </div>
        }
      />
      <CardBody className="p-1">
        {assets.length === 0 ? (
          <div className="py-8 text-center text-[0.86rem] text-[var(--fg-muted)]">표시할 설비가 없습니다.</div>
        ) : (
          <DataTable columns={assetColumns} rows={assets.slice(0, 6)} align="center" onRowClick={(r) => openAsset(r.id)} />
        )}
      </CardBody>
    </Card>
  );
}

/** "전체 보기" 버튼 (섹션 헤더 공용) — 전체 목록 모달을 연다 */
export function MoreButton({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] px-2 py-1 text-[0.76rem] font-medium text-[var(--fg-muted)] hover:bg-[var(--surface-2)]">
      전체 보기
      <Icon name="chevron-down" size={13} className="-rotate-90" />
    </button>
  );
}

/* ── 상세 드로어 (탭형) ──────────────────────────────────────────────────── */

const TABS: { id: DrawerTab; label: string }[] = [
  { id: 'overview', label: '종합' },
  { id: 'timeseries', label: '시계열 분석' },
  { id: 'vision', label: 'Vision AI' },
  { id: 'history', label: '알람·정비 이력' },
  { id: 'quality', label: '데이터 품질' },
];

function KV({ label, value, tone, hint }: { label: string; value: string; tone?: string; hint?: string }) {
  return (
    <div className="grid gap-0.5" title={hint}>
      <span className="text-[0.72rem] text-[var(--fg-subtle)]">{label}</span>
      <span className="text-[0.84rem] font-medium" style={tone ? { color: `var(--${tone})` } : undefined}>{value}</span>
    </div>
  );
}

function Section({ title, children, badge }: { title: string; children: React.ReactNode; badge?: React.ReactNode }) {
  return (
    <div className="mt-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
      <div className="mb-2.5 flex items-center justify-between">
        <span className="text-[0.82rem] font-semibold">{title}</span>
        {badge}
      </div>
      {children}
    </div>
  );
}

function Act({ label, icon, accent, onClick }: { label: string; icon: string; accent?: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      style={accent ? { background: 'var(--accent)', color: 'var(--accent-fg)' } : undefined}
      className={cn('inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-[0.8rem] font-medium', !accent && 'border border-[var(--border)] hover:bg-[var(--surface-2)]')}
    >
      <Icon name={icon} size={14} strokeWidth={2} />
      {label}
    </button>
  );
}

/** 판정 배지 (퓨전 카드용) */
function VerdictChip({ label, grade }: { label: string; grade: string }) {
  const g = grade === 'none' ? { label: '미설치', tone: 'neutral' } : GRADE[grade as keyof typeof GRADE];
  return (
    <div className="grid flex-1 gap-1 rounded-lg bg-[var(--surface-2)] px-2.5 py-2 text-center">
      <span className="text-[0.7rem] text-[var(--fg-subtle)]">{label}</span>
      <span className="text-[0.82rem] font-bold" style={{ color: `var(--${g.tone === 'neutral' ? 'fg-muted' : g.tone})` }}>{g.label}</span>
    </div>
  );
}

export function AssetDrawer() {
  const id = useMaintStore((s) => s.drawerAssetId);
  const assets = useMaintStore((s) => s.data.assets);
  const tags = useMaintStore((s) => s.data.tags);
  const tab = useMaintStore((s) => s.drawerTab);
  const setTab = useMaintStore((s) => s.setDrawerTab);
  const close = useMaintStore((s) => s.closeAsset);
  const openModal = useMaintStore((s) => s.openModal);
  const openTrendModal = useMaintStore((s) => s.openTrendModal);

  const a = assets.find((x) => x.id === id);
  if (!a) return null;
  const g = GRADE[a.grade];
  const hb = healthBand(a.health);
  const ab = anomalyBand(a.anomalyScore);
  const dq = DATA_QUALITY[a.dataQuality];
  const open = (kind: ModalKind) => openModal(kind, { assetId: a.id });
  const assetTags = tags.filter((t) => t.asset === a.name);

  return (
    <Drawer
      open onClose={close} widthClass="w-[640px]"
      title={
        <span className="flex flex-wrap items-center gap-2">
          {a.name}
          <StatusPill tone={g.tone as never}>{a.grade === 'normal' ? '정상' : `${g.label} · ${g.ko}`}</StatusPill>
          <StatusPill tone={MONITOR_MODE[a.monitorMode].tone as never}>{MONITOR_MODE[a.monitorMode].label}</StatusPill>
          {a.onboarding ? <StatusPill tone="violet">{a.onboarding}</StatusPill> : null}
        </span>
      }
      subtitle={`${a.code} · ${a.process} · ${a.type} · 중요도 ${a.importance} · 모델 ${a.model} ${a.modelVersion}`}
      footer={
        <div className="grid grid-cols-4 gap-2">
          <Act label="현장 점검" icon="wrench" onClick={() => open('inspect')} />
          <Act label="담당자 배정" icon="user" onClick={() => open('assign')} />
          <Act label="작업 지시" icon="clipboard-list" accent onClick={() => open('workorder')} />
          <Act label="정비 일정" icon="calendar" onClick={() => open('schedule')} />
          <Act label="관찰 처리" icon="eye" onClick={() => open('observe')} />
          <Act label="오탐 등록" icon="brain-circuit" onClick={() => open('falsePositive')} />
          <Act label="정비 완료 기록" icon="check-circle" onClick={() => open('complete')} />
          <Act label="메모" icon="file-text" onClick={() => open('memo')} />
        </div>
      }
    >
      {/* 탭 */}
      <div className="mb-3 inline-flex rounded-lg bg-[var(--surface-2)] p-0.5">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} className={cn('rounded-md px-2.5 py-1 text-[0.76rem] font-medium', tab === t.id ? 'bg-[var(--surface)] text-[var(--fg)] shadow-[var(--shadow-sm)]' : 'text-[var(--fg-muted)]')}>
            {t.label}
          </button>
        ))}
      </div>

      {/* 데이터 품질 경고 (전 탭 공통) */}
      {a.qualityWarning ? (
        <div className="mb-3 flex items-start gap-2 rounded-lg border border-[var(--amber)]/40 bg-[var(--amber-soft)] px-3 py-2 text-[0.78rem] font-medium">
          <Icon name="alert-triangle" size={14} className="mt-0.5 shrink-0 text-[var(--amber)]" />
          {a.qualityWarning}
        </div>
      ) : null}

      {/* ── 종합 탭 ── */}
      {tab === 'overview' ? (
        <>
          <div className="grid grid-cols-3 gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
            <KV label="Health" value={`${a.health} / 100 (${hb.label})`} tone={hb.tone} hint="Health: 설비의 현재 상태를 0~100으로 표현 (낮을수록 위험)" />
            <KV label="이상 점수" value={`${a.anomalyScore} / 100 (${ab.label})`} tone={ab.tone} hint="이상 점수: 정상 패턴에서 벗어난 정도 (높을수록 이상)" />
            <KV label="RUL / 위험 구간" value={rulLabel(a.rul)} tone={rulTone(a.rul) === 'neutral' ? undefined : rulTone(a.rul)} hint="RUL: 예상 잔여 수명 — 데이터가 충분한 설비군에만 일 단위 제공" />
            <KV label="AI 신뢰도" value={a.aiConfidence ? `${a.aiConfidence}%` : '—'} />
            <KV label="데이터 품질" value={dq.label} tone={dq.tone} />
            <KV label="다음 권장 점검일" value={a.nextInspect} />
          </div>

          {/* RUL 상세 (일 단위 산출 시) */}
          {a.rul.state === 'days' && a.rul.detail ? (
            <Section title="RUL 상세" badge={<span className="tnum text-[0.72rem] text-[var(--fg-subtle)]">산출 {a.rul.detail.computedAt}</span>}>
              <div className="grid grid-cols-4 gap-3">
                <KV label="예상값" value={`${a.rul.days}일`} />
                <KV label="하한" value={`${a.rul.detail.low}일`} />
                <KV label="상한" value={`${a.rul.detail.high}일`} />
                <KV label="신뢰도" value={`${a.rul.detail.confidence}%`} />
              </div>
              <div className="mt-2 text-[0.76rem] text-[var(--fg-muted)]">적용 고장모드: {a.rul.detail.failureMode} · {a.rul.detail.sufficient ? '데이터 충분' : '데이터 제한적'}</div>
            </Section>
          ) : null}

          {/* 퓨전 판정 (적용 규칙 포함) */}
          {a.fusion ? (
            <Section title="시계열·Vision 퓨전 판정" badge={<StatusPill tone={FUSION_STATE[a.fusionState].tone as never}>{FUSION_STATE[a.fusionState].label}</StatusPill>}>
              <div className="flex gap-2">
                <VerdictChip label="시계열 AI" grade={a.fusion.ts} />
                <VerdictChip label="Vision AI" grade={a.fusion.vision} />
                <VerdictChip label="최종 판정" grade={a.fusion.final} />
              </div>
              <div className="mt-2 grid gap-1 text-[0.78rem]">
                <div><span className="text-[var(--fg-subtle)]">판정 사유:</span> {a.fusion.reason}</div>
                <div><span className="text-[var(--fg-subtle)]">적용 규칙:</span> {a.fusion.rule}</div>
              </div>
            </Section>
          ) : null}

          {/* 설명 가능한 AI — WATCH·CRITICAL 필수 */}
          {a.xai ? (
            <Section title="AI 판단 근거" badge={<StatusPill tone={a.xai.sufficient ? 'green' : 'amber'}>{a.xai.sufficient ? '데이터 충분' : '데이터 부족'}</StatusPill>}>
              <p className="mb-2.5 text-[0.8rem] leading-relaxed">{a.xai.summary}</p>

              <div className="mb-1 text-[0.74rem] font-medium text-[var(--fg-muted)]" title="기여 TAG: AI 판단에 큰 영향을 준 센서 또는 공정 데이터">주요 기여 TAG Top-5</div>
              <div className="overflow-hidden rounded-lg border border-[var(--border)]">
                <table className="w-full text-[0.74rem]">
                  <thead className="bg-[var(--surface-2)] text-[var(--fg-muted)]">
                    <tr>
                      <th className="px-2 py-1 text-left font-medium">TAG</th>
                      <th className="px-2 py-1 text-center font-medium">현재</th>
                      <th className="px-2 py-1 text-center font-medium">정상 범위</th>
                      <th className="px-2 py-1 text-center font-medium">편차</th>
                      <th className="px-2 py-1 text-center font-medium">변화율</th>
                    </tr>
                  </thead>
                  <tbody>
                    {a.xai.contribTags.map((t, i) => (
                      <tr key={i} className="border-t border-[var(--border)]">
                        <td className="tnum px-2 py-1 font-medium">{t.tag}</td>
                        <td className="tnum px-2 py-1 text-center">{t.current}</td>
                        <td className="tnum px-2 py-1 text-center text-[var(--fg-muted)]">{t.normal}</td>
                        <td className="tnum px-2 py-1 text-center">{t.deviation}</td>
                        <td className="tnum px-2 py-1 text-center">{t.change}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {a.xai.relations.length ? (
                <>
                  <div className="mb-1 mt-2.5 text-[0.74rem] font-medium text-[var(--fg-muted)]">주요 관계 변화</div>
                  <ul className="grid gap-1">
                    {a.xai.relations.map((r, i) => (
                      <li key={i} className="rounded-md bg-[var(--surface-2)] px-2 py-1 text-[0.78rem]">{r}</li>
                    ))}
                  </ul>
                </>
              ) : null}

              <div className="mb-1 mt-2.5 text-[0.74rem] font-medium text-[var(--fg-muted)]">원인 후보 순위 (우선 점검 후보)</div>
              <ol className="grid gap-1">
                {a.xai.causes.map((c, i) => (
                  <li key={i} className="flex items-center gap-2 rounded-md bg-[var(--surface-2)] px-2 py-1 text-[0.78rem]">
                    <span className="tnum font-semibold text-[var(--fg-subtle)]">{i + 1}</span>{c}
                  </li>
                ))}
              </ol>
              <div className="mt-1.5 text-[0.72rem] text-[var(--fg-subtle)]">AI가 제시한 원인 후보이며, 최종 원인은 현장 점검을 통해 확인해야 합니다.</div>

              <div className="mt-2.5 grid gap-1 text-[0.78rem]">
                <div><span className="text-[var(--fg-subtle)]">과거 유사 사례:</span> {a.xai.similar}</div>
                <div><span className="text-[var(--fg-subtle)]">권장 점검 항목:</span> {a.xai.checks.join(' · ')}</div>
              </div>
            </Section>
          ) : null}
        </>
      ) : null}

      {/* ── 시계열 분석 탭 ── */}
      {tab === 'timeseries' ? (
        <>
          <Section title="시계열 분석">
            <p className="text-[0.8rem] leading-relaxed text-[var(--fg-muted)]">
              Health·이상 점수·RUL·주요 TAG 추세와 임계선(WATCH/CRITICAL), 알람 발생 시점을 차트에서 확인합니다.
              Health와 이상 점수는 단위·방향이 달라 별도 축으로 표시합니다.
            </p>
            <button onClick={() => openTrendModal(a.id)} className="mt-2.5 w-full rounded-lg px-3 py-2 text-[0.82rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>
              추세 차트 크게 보기 →
            </button>
          </Section>
          {a.xai ? (
            <Section title="태그 관계 분석">
              <ul className="grid gap-1">
                {a.xai.relations.map((r, i) => (
                  <li key={i} className="rounded-md bg-[var(--surface-2)] px-2 py-1 text-[0.78rem]">{r}</li>
                ))}
              </ul>
              <div className="mt-1.5 text-[0.72rem] text-[var(--fg-subtle)]">정상 관계 대비 이탈 정도를 기준으로 표시합니다.</div>
            </Section>
          ) : (
            <div className="mt-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5 text-[0.8rem] text-[var(--fg-muted)]">현재 알람이 없어 관계 분석 결과가 없습니다.</div>
          )}
        </>
      ) : null}

      {/* ── Vision AI 탭 ── */}
      {tab === 'vision' ? <DrawerVision asset={a} /> : null}

      {/* ── 알람·정비 이력 탭 ── */}
      {tab === 'history' ? (
        <>
          <Section title="알람 이력">
            {a.alarmHistory.length === 0 ? (
              <div className="text-[0.8rem] text-[var(--fg-muted)]">알람 이력이 없습니다.</div>
            ) : (
              <ul className="grid gap-1">
                {a.alarmHistory.map((h, i) => (
                  <li key={i} className="flex items-center justify-between rounded-md bg-[var(--surface-2)] px-2 py-1.5 text-[0.78rem]">
                    <span className="flex items-center gap-2"><span className="tnum text-[var(--fg-subtle)]">{h.time}</span>{h.label}</span>
                    <StatusPill tone={GRADE[h.grade].tone as never}>{GRADE[h.grade].label}</StatusPill>
                  </li>
                ))}
              </ul>
            )}
          </Section>
          <Section title="정비 이력">
            {a.maintHistory.length === 0 ? (
              <div className="text-[0.8rem] text-[var(--fg-muted)]">정비 이력이 없습니다.</div>
            ) : (
              <ul className="grid gap-1">
                {a.maintHistory.map((h, i) => (
                  <li key={i} className="flex items-center justify-between rounded-md bg-[var(--surface-2)] px-2 py-1.5 text-[0.78rem]">
                    <span className="flex items-center gap-2"><span className="tnum text-[var(--fg-subtle)]">{h.date}</span>{h.label}</span>
                    <span className="text-[var(--fg-muted)]">{h.result}</span>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </>
      ) : null}

      {/* ── 데이터 품질 탭 ── */}
      {tab === 'quality' ? (
        <Section title="연결 TAG 상태" badge={<StatusPill tone={dq.tone as never}>{dq.label}</StatusPill>}>
          {assetTags.length === 0 ? (
            <div className="text-[0.8rem] text-[var(--fg-muted)]">이 설비에 매핑된 TAG가 없습니다. (계통 간접 감시 또는 자산대장 관리 대상)</div>
          ) : (
            <ul className="grid gap-1">
              {assetTags.map((t) => (
                <li key={t.tag} className="flex items-center justify-between rounded-md bg-[var(--surface-2)] px-2 py-1.5 text-[0.78rem]">
                  <span className="tnum font-medium">{t.tag} <span className="font-normal text-[var(--fg-muted)]">{t.dataType}</span></span>
                  <span className="flex items-center gap-2">
                    <span className="tnum">{t.value} {t.unit}</span>
                    <span className="tnum text-[0.7rem] text-[var(--fg-subtle)]">{t.lastRecv} · {t.qualityCode}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-2 text-[0.72rem] text-[var(--fg-subtle)]">Read-Only 수집: DCS 제어에 개입하지 않고 데이터를 읽기만 합니다.</div>
        </Section>
      ) : null}
    </Drawer>
  );
}
