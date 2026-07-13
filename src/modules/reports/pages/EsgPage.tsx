/**
 * ============================================================================
 * 파일: src/modules/reports/pages/EsgPage.tsx
 * 목적: 탄소 MRV 관리 (측정 → 산정 → 보고 → 검증 → 공시)
 * 설명: 온실가스 감축 실적의 측정·산정·보고·검증을 관리하는 업무 모듈. 상단 연결
 *       상태 + 핵심 현황 카드 6종(총 감축량 tCO₂e·검증 완료·데이터 완전성·검토 대기·
 *       공시 준비율·주요 감축원) + 감축원별 기여도 + MRV 산정 목록 + 상세 드로어(개요·
 *       활동 데이터·산정식·배출계수·데이터 품질·증빙·검토·검증·변경 이력) + 공시 준비 +
 *       활동 성과로 구성한다. 감축량은 tCO₂e 단위, 잠정값과 확정값을 구분한다. 검증
 *       완료 결과는 보고서 관리로 전달하며, 프론트는 백엔드 통합 API로만 데이터를 받는다.
 * 주요 export: EsgPage (default)
 * ============================================================================
 */
import { Card, CardBody } from '@/shared/ui/Card';
import { Icon } from '@/shared/ui/Icon';
import { Skeleton } from '@/shared/ui/Skeleton';
import { useMrvStore } from '../carbon-mrv/store';
import { MrvKpi } from '../carbon-mrv/components/MrvKpi';
import { ContributionSection } from '../carbon-mrv/components/ContributionSection';
import { MrvToolbar } from '../carbon-mrv/components/MrvToolbar';
import { MrvTable } from '../carbon-mrv/components/MrvTable';
import { MrvDrawer } from '../carbon-mrv/components/MrvDrawer';
import { DisclosurePanel, PerformancePanel } from '../carbon-mrv/components/DisclosurePanel';
import { ConfirmModal, GapModal, ScenarioPanel } from '../carbon-mrv/components/MrvModals';

const CONN: { key: 'activityCollect' | 'envResource' | 'factorStore' | 'calcEngine' | 'evidenceStore'; label: string }[] = [
  { key: 'activityCollect', label: '활동 데이터 수집' },
  { key: 'envResource', label: '환경·자원순환' },
  { key: 'factorStore', label: '배출계수 저장소' },
  { key: 'calcEngine', label: 'MRV 계산 엔진' },
  { key: 'evidenceStore', label: '증빙 저장소' },
];

function FullError() {
  const refresh = useMrvStore((s) => s.refresh);
  return (
    <Card><CardBody className="grid min-h-[300px] place-items-center gap-3 text-center">
      <Icon name="wifi-off" size={30} className="text-[var(--red)]" />
      <div className="text-[1.05rem] font-semibold">백엔드 연결에 실패했습니다.</div>
      <p className="text-[0.86rem] text-[var(--fg-muted)]">MRV 데이터를 불러올 수 없습니다. 잠시 후 다시 시도해 주세요.</p>
      <button onClick={refresh} className="mt-1 rounded-lg px-3.5 py-2 text-[0.84rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>다시 시도</button>
    </CardBody></Card>
  );
}

function LoadingSkeleton() {
  return (
    <div className="grid gap-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-[92px]" />)}</div>
      <Skeleton className="h-[240px]" /><Skeleton className="h-[360px]" />
    </div>
  );
}

export default function EsgPage() {
  const loading = useMrvStore((s) => s.loading);
  const data = useMrvStore((s) => s.data);
  const drawerId = useMrvStore((s) => s.drawerId);
  const toast = useMrvStore((s) => s.toast);

  const dot = (s: 'ok' | 'delay' | 'down') => (s === 'ok' ? 'bg-[var(--green)]' : s === 'delay' ? 'bg-[var(--amber)]' : 'bg-[var(--red)]');

  return (
    <div className="grid gap-5">
      <div className="-mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-1.5 text-[0.85rem] text-[var(--fg-muted)]">
          온실가스 감축 실적의 측정·산정·보고 및 검증 과정을 관리합니다.
          <span className="inline-flex items-center gap-1 rounded-md bg-[var(--surface-2)] px-1.5 py-0.5 text-[0.7rem] text-[var(--fg-subtle)]" title="온실가스 감축 실적을 측정하고 보고하며 검증하는 관리 체계"><Icon name="info" size={11} />MRV</span>
        </p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.74rem]">
          {CONN.map((c) => (<span key={c.key} className="flex items-center gap-1.5 text-[var(--fg-muted)]"><span className={`h-1.5 w-1.5 rounded-full ${dot(data.conn[c.key])}`} />{c.label}</span>))}
          <span className="tnum text-[var(--fg-subtle)]">· 마지막 산정 {data.conn.lastCalc}</span>
        </div>
      </div>

      {!data.ok ? <FullError /> : loading ? <LoadingSkeleton /> : (
        <>
          {data.conn.calcEngine === 'down' ? <Banner icon="gauge" text="MRV 계산 엔진 장애 — 활동 데이터는 표시되나 산정 기능이 제한됩니다." /> : null}
          {data.conn.evidenceStore === 'down' ? <Banner icon="paperclip" text="증빙 저장소 장애 — 증빙 업로드·미리보기가 제한됩니다." /> : null}

          <MrvKpi />
          <ContributionSection />

          <Card>
            <CardBody className="grid gap-3">
              <div className="flex items-center gap-2 text-[0.86rem] font-semibold"><Icon name="list-checks" size={15} className="text-[var(--fg-muted)]" />MRV 산정 목록</div>
              <MrvToolbar />
              <MrvTable />
            </CardBody>
          </Card>

          <div className="grid gap-5 xl:grid-cols-2">
            <DisclosurePanel />
            <PerformancePanel />
          </div>
        </>
      )}

      {drawerId ? <MrvDrawer /> : null}
      <ConfirmModal />
      <GapModal />
      <ScenarioPanel />

      {toast ? (
        <div className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-lg bg-[var(--fg)] px-4 py-2.5 text-[0.84rem] font-medium text-[var(--bg)] shadow-[var(--shadow-md)]">{toast}</div>
      ) : null}
    </div>
  );
}

function Banner({ icon, text }: { icon: string; text: string }) {
  return <div className="flex items-center gap-2.5 rounded-xl border border-[var(--amber)]/40 bg-[var(--amber-soft)] px-4 py-2.5 text-[0.84rem] font-medium"><Icon name={icon} size={16} className="text-[var(--amber)]" />{text}</div>;
}
