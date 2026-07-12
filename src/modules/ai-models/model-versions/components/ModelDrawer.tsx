/**
 * ============================================================================
 * 파일: src/modules/ai-models/model-versions/components/ModelDrawer.tsx
 * 목적: 모델 상세 드로어 (탭형)
 * 설명: 개요/성능/검증/배포/운영 모니터링/변경 이력 6개 탭으로 구성한다. 개요 탭에는
 *       기본 정보·입출력 스펙·프레임워크·해시·이전/다음 버전·적용 범위와 함께 데이터셋
 *       요약(학습 데이터 관리 링크)·라벨 검토 요약(오탐 검토·라벨링 링크)을 요약+링크로만
 *       제공한다(편집은 각 모듈에서 수행). 성능 탭은 모델 유형별 지표를 검증 vs 현장
 *       운영, 24h/7d/30d, 이전 버전 대비로 보여준다. 하단 액션은 배포·롤백·비교·승인·
 *       반려 모달을 겹쳐 열거나 상태를 갱신한다.
 * 주요 export: ModelDrawer
 * ============================================================================
 */
import { useState } from 'react';
import { Drawer } from '@/shared/ui/Drawer';
import { StatusPill } from '@/shared/ui/StatusPill';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { useNavStore } from '@/core/router/navStore';
import { useModelStore } from '../store';
import {
  MODEL_TYPE, DEV_STATE, VAL_STATE, DEPLOY_STATE, fmtMetric,
  type Model,
} from '../mock';
import { TypeBadge, DomainChip, diffText } from './bits';

type Tab = 'overview' | 'perf' | 'validation' | 'deploy' | 'monitor' | 'changelog';
const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'overview', label: '개요', icon: 'info' },
  { id: 'perf', label: '성능', icon: 'bar-chart-3' },
  { id: 'validation', label: '검증', icon: 'flask-conical' },
  { id: 'deploy', label: '배포', icon: 'git-branch' },
  { id: 'monitor', label: '운영 모니터링', icon: 'activity' },
  { id: 'changelog', label: '변경 이력', icon: 'history' },
];

function KV({ label, value, tone, mono }: { label: string; value: string; tone?: string; mono?: boolean }) {
  return (
    <div className="grid gap-0.5">
      <span className="text-[0.72rem] text-[var(--fg-subtle)]">{label}</span>
      <span className={cn('text-[0.84rem] font-medium break-keep', mono && 'tnum')} style={tone ? { color: `var(--${tone})` } : undefined}>{value}</span>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
      <div className="mb-2 text-[0.82rem] font-semibold">{title}</div>
      {children}
    </div>
  );
}

function Check({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[0.82rem]">
      <Icon name={ok ? 'check-circle' : 'alert-circle'} size={15} className={ok ? 'text-[var(--green)]' : 'text-[var(--red)]'} />
      <span className={ok ? '' : 'text-[var(--fg-muted)]'}>{label}</span>
    </span>
  );
}

function Act({ label, icon, accent, danger, onClick }: { label: string; icon: string; accent?: boolean; danger?: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      style={accent ? { background: 'var(--accent)', color: 'var(--accent-fg)' } : undefined}
      className={cn(
        'inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-[0.8rem] font-medium',
        !accent && 'border border-[var(--border)] hover:bg-[var(--surface-2)]',
        danger && 'text-[var(--red)]',
      )}
    >
      <Icon name={icon} size={14} strokeWidth={2} />{label}
    </button>
  );
}

export function ModelDrawer() {
  const id = useModelStore((s) => s.drawerModelId);
  const models = useModelStore((s) => s.data.models);
  const close = useModelStore((s) => s.closeModel);
  const openDeploy = useModelStore((s) => s.openDeploy);
  const openRollback = useModelStore((s) => s.openRollback);
  const openCompare = useModelStore((s) => s.openCompare);
  const openEdit = useModelStore((s) => s.openEdit);
  const openArchive = useModelStore((s) => s.openArchive);
  const openExport = useModelStore((s) => s.openExport);
  const setValState = useModelStore((s) => s.setValState);
  const notify = useModelStore((s) => s.notify);
  const navigate = useNavStore((s) => s.navigate);
  const [tab, setTab] = useState<Tab>('overview');

  const m = models.find((x) => x.id === id);
  if (!m) return null;

  const approve = () => { setValState(m.id, 'passed', 'approved'); notify(`${m.label} v${m.version} 승인되었습니다.`); };
  const reject = () => { setValState(m.id, m.valState === 'failed' ? 'failed' : 'conditional', 'rejected'); notify(`${m.label} v${m.version} 반려되었습니다.`); };

  return (
    <Drawer
      open onClose={close} widthClass="w-[600px]"
      title={
        <span className="flex flex-wrap items-center gap-2">
          <Icon name={MODEL_TYPE[m.type].icon} size={17} className="text-[var(--fg-muted)]" />
          {m.label}
          <span className="tnum rounded-md bg-[var(--surface-2)] px-1.5 py-0.5 text-[0.74rem] font-semibold text-[var(--fg-muted)]">v{m.version}</span>
          <StatusPill tone={DEPLOY_STATE[m.deployState].tone as never}>{DEPLOY_STATE[m.deployState].label}</StatusPill>
        </span>
      }
      subtitle={<span className="tnum flex items-center gap-1.5">{m.fullId} · {m.metric.name} {m.metric.value}</span>}
      footer={
        <div className="grid grid-cols-3 gap-2">
          <Act label="배포 요청" icon="rocket" accent onClick={() => openDeploy(m.id)} />
          <Act label="롤백" icon="rotate-ccw" danger onClick={() => openRollback(m.id)} />
          <Act label="버전 비교" icon="git-compare" onClick={() => openCompare(m.id)} />
          <Act label="승인" icon="check-circle" onClick={approve} />
          <Act label="반려" icon="x" onClick={reject} />
          <Act label="정보 편집" icon="pencil" onClick={() => openEdit(m.id)} />
          <Act label="내보내기" icon="download" onClick={() => openExport(m.id)} />
          <Act label="재학습 요청" icon="refresh-cw" onClick={() => { notify(`${m.label} 재학습을 요청합니다 — 학습 데이터 관리로 이동. (Mock)`); close(); navigate('datasets'); }} />
          <Act label="제거" icon="trash-2" danger onClick={() => openArchive(m.id)} />
        </div>
      }
    >
      {/* 탭 */}
      <div className="mb-3 flex flex-wrap gap-1">
        {TABS.map((tb) => (
          <button key={tb.id} onClick={() => setTab(tb.id)} className={cn('inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[0.76rem] font-medium transition-colors', tab === tb.id ? 'bg-[var(--accent-soft)] text-[var(--accent)]' : 'text-[var(--fg-muted)] hover:bg-[var(--surface-2)]')}>
            <Icon name={tb.icon} size={13} />{tb.label}
          </button>
        ))}
      </div>

      {tab === 'overview' ? <Overview m={m} navigate={navigate} close={close} /> : null}
      {tab === 'perf' ? <Perf m={m} /> : null}
      {tab === 'validation' ? <ValidationTab m={m} /> : null}
      {tab === 'deploy' ? <DeployTab m={m} openDeploy={openDeploy} /> : null}
      {tab === 'monitor' ? <Monitor m={m} /> : null}
      {tab === 'changelog' ? <ChangeLog m={m} /> : null}
    </Drawer>
  );
}

/* ── 개요 ────────────────────────────────────────────────────────────────── */
function Overview({ m, navigate, close }: { m: Model; navigate: (id: string) => void; close: () => void }) {
  return (
    <div className="grid gap-3">
      <Section title="기본 정보">
        <div className="grid grid-cols-2 gap-3">
          <div className="grid gap-0.5"><span className="text-[0.72rem] text-[var(--fg-subtle)]">모델 유형</span><TypeBadge type={m.type} /></div>
          <div className="grid gap-0.5"><span className="text-[0.72rem] text-[var(--fg-subtle)]">적용 도메인</span><span><DomainChip domain={m.domain} /></span></div>
          <div className="grid gap-0.5"><span className="text-[0.72rem] text-[var(--fg-subtle)]">개발 상태</span><span><StatusPill tone={DEV_STATE[m.devState].tone as never}>{DEV_STATE[m.devState].label}</StatusPill></span></div>
          <div className="grid gap-0.5"><span className="text-[0.72rem] text-[var(--fg-subtle)]">검증 상태</span><span><StatusPill tone={VAL_STATE[m.valState].tone as never}>{VAL_STATE[m.valState].label}</StatusPill></span></div>
          <KV label="대표 성능" value={`${m.metric.name} ${m.metric.value}`} />
          <KV label="담당자" value={m.owner} />
          <KV label="이전 버전" value={m.prevVersion ? `v${m.prevVersion}` : '없음'} />
          <KV label="다음 후보" value={m.nextCandidate ?? '없음'} />
          <KV label="생성일" value={m.createdAt} mono />
          <KV label="마지막 배포일" value={m.lastDeploy} mono />
        </div>
      </Section>

      <Section title="모델 아티팩트">
        <div className="grid grid-cols-2 gap-3">
          <KV label="프레임워크" value={m.framework} />
          <KV label="파일 크기" value={m.fileSize} mono />
          <KV label="해시" value={m.hash} mono />
          <KV label="입력 스펙" value={m.inputSpec} />
          <KV label="출력 스펙" value={m.outputSpec} />
        </div>
      </Section>

      <Section title="적용 범위">
        <div className="grid gap-1.5 text-[0.82rem] text-[var(--fg-muted)]">
          <div><span className="text-[var(--fg-subtle)]">공장 </span><span className="font-medium text-[var(--fg)]">{m.target.factory}</span></div>
          <div><span className="text-[var(--fg-subtle)]">라인 </span>{m.target.lines.join(' · ')}</div>
          <div><span className="text-[var(--fg-subtle)]">카메라·설비 </span>{m.target.cameras.join(' · ')} <span className="tnum">({m.target.cameras.length}대)</span></div>
        </div>
      </Section>

      {/* 데이터셋 요약 (요약 + 링크만) */}
      <Section title="데이터셋 요약">
        <div className="grid grid-cols-2 gap-3">
          <KV label="데이터셋" value={m.datasetRef.name} />
          <KV label="버전" value={m.datasetRef.version} mono />
          <KV label="샘플 수" value={m.datasetRef.samples.toLocaleString('en-US')} mono />
          <KV label="클래스 수" value={`${m.datasetRef.classes}개`} mono />
          <KV label="수집 기간" value={m.datasetRef.period} mono />
        </div>
        <button onClick={() => { close(); navigate('datasets'); }} className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-[0.78rem] font-medium hover:bg-[var(--surface-2)]">
          <Icon name="layers" size={14} />학습 데이터 관리로 이동<Icon name="arrow-right" size={13} />
        </button>
      </Section>

      {/* 라벨 검토 요약 (요약 + 링크만) */}
      <Section title="라벨 검토 요약">
        <div className="flex flex-wrap gap-4 text-[0.82rem]">
          <span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-[var(--red)]" />오탐 검토 대기 <span className="tnum font-semibold">{m.labelPending.fp}건</span></span>
          <span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-[var(--amber)]" />미탐 검토 대기 <span className="tnum font-semibold">{m.labelPending.fn}건</span></span>
        </div>
        <button onClick={() => { close(); navigate('label-queue'); }} className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-[0.78rem] font-medium hover:bg-[var(--surface-2)]">
          <Icon name="square-dashed" size={14} />오탐 검토·라벨링으로 이동<Icon name="arrow-right" size={13} />
        </button>
      </Section>

      <p className="flex items-center gap-1.5 text-[0.72rem] text-[var(--fg-subtle)]">
        <Icon name="info" size={12} />데이터셋·라벨 편집은 각 전용 모듈에서 수행합니다. 여기서는 요약과 이동 링크만 제공합니다.
      </p>
    </div>
  );
}

/* ── 성능 ────────────────────────────────────────────────────────────────── */
function Perf({ m }: { m: Model }) {
  return (
    <div className="grid gap-3">
      <Section title="대표 지표 추이 (검증 vs 현장 운영)">
        <table className="w-full text-[0.82rem]">
          <thead>
            <tr className="text-[0.72rem] text-[var(--fg-subtle)]">
              <th className="py-1 text-left font-medium">기간</th>
              <th className="py-1 text-right font-medium">검증</th>
              <th className="py-1 text-right font-medium">현장 운영</th>
            </tr>
          </thead>
          <tbody>
            {m.perfWindows.map((w) => (
              <tr key={w.label} className="border-t border-[var(--border)]">
                <td className="py-1.5">{w.label}</td>
                <td className="tnum py-1.5 text-right font-medium">{w.validation}</td>
                <td className="tnum py-1.5 text-right font-medium">{w.field}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      <Section title={`유형별 지표 · ${MODEL_TYPE[m.type].label}`}>
        <table className="w-full text-[0.82rem]">
          <thead>
            <tr className="text-[0.72rem] text-[var(--fg-subtle)]">
              <th className="py-1 text-left font-medium">지표</th>
              <th className="py-1 text-right font-medium">검증</th>
              <th className="py-1 text-right font-medium">현장</th>
              <th className="py-1 text-right font-medium">이전 버전 대비</th>
            </tr>
          </thead>
          <tbody>
            {m.metrics.map((mt) => (
              <tr key={mt.name} className="border-t border-[var(--border)]">
                <td className="py-1.5">{mt.name}</td>
                <td className="tnum py-1.5 text-right font-medium">{fmtMetric(mt.val, mt)}</td>
                <td className="tnum py-1.5 text-right">{fmtMetric(mt.field, mt)}</td>
                <td className="py-1.5 text-right">{diffText(mt.vsPrev, mt.suffix, mt.digits, mt.up)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 text-[0.72rem] text-[var(--fg-subtle)]">검증 값은 검증 데이터셋 기준, 현장 값은 배포 후 실제 운영 데이터 기준입니다.</p>
      </Section>
    </div>
  );
}

/* ── 검증 ────────────────────────────────────────────────────────────────── */
function ValidationTab({ m }: { m: Model }) {
  const setValState = useModelStore((s) => s.setValState);
  const notify = useModelStore((s) => s.notify);
  const v = m.validation;
  return (
    <div className="grid gap-3">
      <Section title="검증 항목">
        <div className="grid grid-cols-2 gap-2.5">
          <Check ok={v.autoPass} label="자동 검증 통과" />
          <Check ok={v.fieldPass} label="현장 검증 통과" />
          <Check ok={v.perfPass} label="성능 기준 통과" />
          <Check ok={v.fpUnder} label="오탐률 기준 이내" />
          <Check ok={v.fnUnder} label="미탐률 기준 이내" />
          <Check ok={v.datasetIntegrity} label="데이터셋 무결성" />
        </div>
      </Section>
      <Section title="검증 상세">
        <div className="grid grid-cols-2 gap-3">
          <KV label="추론 시간" value={v.inferTime} mono />
          <KV label="자원 사용량" value={v.resource} mono />
          <KV label="기존 대비 개선" value={v.vsPrevImprove} tone={v.vsPrevImprove.startsWith('-') ? 'red' : 'green'} />
          <KV label="현재 검증 상태" value={VAL_STATE[m.valState].label} />
        </div>
      </Section>
      <div className="grid grid-cols-3 gap-2">
        <button onClick={() => { setValState(m.id, 'passed', 'approved'); notify('승인되었습니다.'); }} className="rounded-lg px-3 py-2 text-[0.82rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>승인</button>
        <button onClick={() => { setValState(m.id, 'conditional', 'approved'); notify('조건부 승인되었습니다.'); }} className="rounded-lg border border-[var(--border)] px-3 py-2 text-[0.82rem] font-medium hover:bg-[var(--surface-2)]">조건부 승인</button>
        <button onClick={() => { setValState(m.id, 'failed', 'rejected'); notify('반려되었습니다.'); }} className="rounded-lg border border-[var(--border)] px-3 py-2 text-[0.82rem] font-medium text-[var(--red)] hover:bg-[var(--surface-2)]">반려</button>
      </div>
    </div>
  );
}

/* ── 배포 ────────────────────────────────────────────────────────────────── */
function DeployTab({ m, openDeploy }: { m: Model; openDeploy: (id: string) => void }) {
  const d = m.deploy;
  return (
    <div className="grid gap-3">
      <Section title="배포 대상 · 방식">
        <div className="grid grid-cols-2 gap-3">
          <KV label="대상 범위" value={d.scope} />
          <KV label="배포 방식" value={d.method} />
          <KV label="예약" value={d.schedule} />
          <KV label="영향받는 장치 수" value={`${d.impactDevices}대`} mono />
          <KV label="예상 중단 시간" value={d.downtime} />
          <KV label="현재 배포 상태" value={DEPLOY_STATE[m.deployState].label} />
        </div>
      </Section>
      <Section title="진행 상황">
        <div className="mb-1.5 flex items-center justify-between text-[0.8rem]">
          <span className="text-[var(--fg-muted)]">{d.stage}</span>
          <span className="tnum font-semibold">{d.progress}%</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-2)]">
          <span className="block h-full rounded-full" style={{ width: `${d.progress}%`, background: m.deployState === 'rolledback' ? 'var(--red)' : 'var(--accent)' }} />
        </div>
      </Section>
      <button onClick={() => openDeploy(m.id)} className="inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-[0.84rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>
        <Icon name="rocket" size={15} />배포 요청
      </button>
    </div>
  );
}

/* ── 운영 모니터링 ───────────────────────────────────────────────────────── */
function Monitor({ m }: { m: Model }) {
  const mo = m.monitor;
  return (
    <div className="grid gap-3">
      <Section title="현장 운영 지표">
        <div className="grid grid-cols-2 gap-3">
          <KV label="현장 성능" value={mo.fieldPerf} />
          <KV label="오탐률" value={mo.fp} tone={parseFloat(mo.fp) > 6 ? 'red' : undefined} mono />
          <KV label="미탐률" value={mo.fn} mono />
          <KV label="추론 실패율" value={mo.failRate} mono />
          <KV label="평균 추론시간" value={mo.inferMs} mono />
          <KV label="작업자 재판정률" value={mo.reReview} mono />
          <KV label="드리프트" value={mo.drift} tone={parseFloat(mo.drift) >= 5 ? 'red' : undefined} mono />
        </div>
      </Section>
      <Section title="입력 분포 변화 원인 후보 (AI 추정)">
        <ul className="grid gap-1.5">
          {mo.causes.map((c) => (
            <li key={c.rank} className="rounded-lg bg-[var(--surface-2)] px-2.5 py-2 text-[0.8rem]">
              <div className="flex items-center justify-between">
                <span className="font-medium"><span className="tnum mr-1.5 text-[var(--fg-subtle)]">{c.rank}순위</span>{c.label}</span>
                <span className="tnum text-[0.72rem] text-[var(--amber)]">{c.deviation}</span>
              </div>
              <div className="mt-0.5 text-[0.72rem] text-[var(--fg-subtle)]">근거: {c.source}</div>
            </li>
          ))}
        </ul>
        <p className="mt-2 flex items-center gap-1.5 text-[0.72rem] text-[var(--fg-subtle)]">
          <Icon name="info" size={12} />확정 원인이 아닙니다. 재학습·현장 검증으로 실제 원인을 확인하세요.
        </p>
      </Section>
    </div>
  );
}

/* ── 변경 이력 ───────────────────────────────────────────────────────────── */
function ChangeLog({ m }: { m: Model }) {
  return (
    <Section title="변경 이력">
      <ul className="grid gap-0.5">
        {m.changeLog.map((c, i) => {
          const last = i === m.changeLog.length - 1;
          return (
            <li key={c.version} className="flex gap-2.5">
              <div className="flex flex-col items-center">
                <span className={cn('mt-1 h-2 w-2 shrink-0 rounded-full', i === 0 ? 'bg-[var(--accent)]' : 'bg-[var(--fg-subtle)]')} />
                {!last ? <span className="w-px flex-1 bg-[var(--border)]" /> : null}
              </div>
              <div className="pb-3 text-[0.8rem]">
                <div className="flex items-center gap-2">
                  <span className="tnum font-semibold">{c.version}</span>
                  <span className="tnum text-[0.72rem] text-[var(--fg-subtle)]">{c.date}</span>
                  <span className="text-[0.72rem] text-[var(--fg-subtle)]">{c.author}</span>
                </div>
                <div className="mt-0.5 text-[var(--fg-muted)] break-keep">{c.summary}</div>
              </div>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
