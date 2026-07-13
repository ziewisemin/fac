/**
 * ============================================================================
 * 파일: src/modules/reports/pages/ReportStudioPage.tsx
 * 목적: 보고서 관리 (생성 → 검토 → 승인 → 배포)
 * 설명: 여러 도메인의 정보를 모아 보고서를 생성·검토·승인·배포하는 업무 모듈. 상단
 *       연결 상태(생성 서버·파일 저장소·메일·집계) + 핵심 현황 카드 6종 + 목록/일정/
 *       템플릿 탭 + 상세 드로어(개요·미리보기·데이터 구성·검토·승인·배포·버전·로그) +
 *       생성 모달 + 확인 모달로 구성한다. 데이터/조치는 zustand store가 관리하며,
 *       공식 확정·배포는 승인 절차를 거친다. 프론트는 백엔드 통합 API로만 데이터를 받는다.
 * 주요 export: ReportStudioPage (default)
 * ============================================================================
 */
import { Card, CardBody } from '@/shared/ui/Card';
import { Icon } from '@/shared/ui/Icon';
import { Skeleton } from '@/shared/ui/Skeleton';
import { cn } from '@/shared/utils/cn';
import { useReportStore, type PageTab } from '../report-mgmt/store';
import { ReportKpi } from '../report-mgmt/components/ReportKpi';
import { ReportToolbar } from '../report-mgmt/components/ReportToolbar';
import { ReportTable } from '../report-mgmt/components/ReportTable';
import { ScheduleSection, TemplateSection } from '../report-mgmt/components/SchedulePanel';
import { ReportDrawer } from '../report-mgmt/components/ReportDrawer';
import { CreateReportModal } from '../report-mgmt/components/CreateReportModal';
import { ConfirmModal } from '../report-mgmt/components/ConfirmModal';
import { ScenarioPanel } from '../report-mgmt/components/ScenarioPanel';

const CONN: { key: 'genServer' | 'fileStore' | 'mail' | 'aggregate'; label: string }[] = [
  { key: 'genServer', label: '보고서 생성 서버' },
  { key: 'fileStore', label: '파일 저장소' },
  { key: 'mail', label: '메일·알림' },
  { key: 'aggregate', label: '데이터 집계' },
];

const PAGE_TABS: { id: PageTab; label: string; icon: string }[] = [
  { id: 'list', label: '보고서 목록', icon: 'file-bar-chart' },
  { id: 'schedule', label: '정기 생성 일정', icon: 'calendar-clock' },
  { id: 'template', label: '템플릿', icon: 'layers' },
];

function FullError() {
  const refresh = useReportStore((s) => s.refresh);
  return (
    <Card><CardBody className="grid min-h-[300px] place-items-center gap-3 text-center">
      <Icon name="wifi-off" size={30} className="text-[var(--red)]" />
      <div className="text-[1.05rem] font-semibold">백엔드 연결에 실패했습니다.</div>
      <p className="text-[0.86rem] text-[var(--fg-muted)]">보고서 데이터를 불러올 수 없습니다. 잠시 후 다시 시도해 주세요.</p>
      <button onClick={refresh} className="mt-1 rounded-lg px-3.5 py-2 text-[0.84rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>다시 시도</button>
    </CardBody></Card>
  );
}

function LoadingSkeleton() {
  return (
    <div className="grid gap-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-[92px]" />)}</div>
      <Skeleton className="h-[44px]" /><Skeleton className="h-[420px]" />
    </div>
  );
}

export default function ReportStudioPage() {
  const loading = useReportStore((s) => s.loading);
  const data = useReportStore((s) => s.data);
  const pageTab = useReportStore((s) => s.pageTab);
  const setPageTab = useReportStore((s) => s.setPageTab);
  const drawerId = useReportStore((s) => s.drawerId);
  const toast = useReportStore((s) => s.toast);

  const dot = (s: 'ok' | 'delay' | 'down') => (s === 'ok' ? 'bg-[var(--green)]' : s === 'delay' ? 'bg-[var(--amber)]' : 'bg-[var(--red)]');

  return (
    <div className="grid gap-5">
      {/* 설명 + 연결 상태 */}
      <div className="-mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[0.85rem] text-[var(--fg-muted)]">공장 운영·AI 성능·품질·설비·안전·환경·자원순환 및 ESG 보고서를 생성하고 검토·배포합니다.</p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.74rem]">
          {CONN.map((c) => (
            <span key={c.key} className="flex items-center gap-1.5 text-[var(--fg-muted)]"><span className={`h-1.5 w-1.5 rounded-full ${dot(data.conn[c.key])}`} />{c.label}</span>
          ))}
          <span className="tnum text-[var(--fg-subtle)]">· 동기화 {data.conn.lastSync}</span>
        </div>
      </div>

      {!data.ok ? <FullError /> : loading ? <LoadingSkeleton /> : (
        <>
          {data.conn.fileStore === 'down' ? <Banner icon="box" text="파일 저장소 장애 — 목록은 표시하지만 다운로드·신규 생성이 제한됩니다." /> : null}
          {data.conn.mail === 'down' ? <Banner icon="mail" text="메일 시스템 장애 — 생성·다운로드는 가능하나 발송이 제한됩니다." /> : null}

          <ReportKpi />

          <Card>
            <CardBody className="grid gap-3">
              {/* 페이지 탭 */}
              <div className="flex flex-wrap gap-1">
                {PAGE_TABS.map((t) => (
                  <button key={t.id} onClick={() => setPageTab(t.id)} className={cn('inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[0.8rem] font-medium transition-colors', pageTab === t.id ? 'bg-[var(--accent-soft)] text-[var(--accent)]' : 'text-[var(--fg-muted)] hover:bg-[var(--surface-2)]')}>
                    <Icon name={t.icon} size={14} />{t.label}
                  </button>
                ))}
              </div>

              {pageTab === 'list' ? (<><ReportToolbar /><ReportTable /></>) : null}
              {pageTab === 'schedule' ? <ScheduleSection /> : null}
              {pageTab === 'template' ? <TemplateSection /> : null}
            </CardBody>
          </Card>
        </>
      )}

      {drawerId ? <ReportDrawer /> : null}
      <CreateReportModal />
      <ConfirmModal />
      <ScenarioPanel />

      {toast ? (
        <div className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-lg bg-[var(--fg)] px-4 py-2.5 text-[0.84rem] font-medium text-[var(--bg)] shadow-[var(--shadow-md)]">{toast}</div>
      ) : null}
    </div>
  );
}

function Banner({ icon, text }: { icon: string; text: string }) {
  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-[var(--amber)]/40 bg-[var(--amber-soft)] px-4 py-2.5 text-[0.84rem] font-medium">
      <Icon name={icon} size={16} className="text-[var(--amber)]" />{text}
    </div>
  );
}
