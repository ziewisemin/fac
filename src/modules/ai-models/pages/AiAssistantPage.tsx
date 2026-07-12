/**
 * ============================================================================
 * 파일: src/modules/ai-models/pages/AiAssistantPage.tsx
 * 목적: AI 비서 설정 (자연어 운영 인터페이스의 권한·컨텍스트·응답·승인 정책)
 * 설명:
 *   - AI 비서는 자연어로 공장 AI 콘솔의 정보를 조회하고, 화면을 이동하고, 업무
 *     문서를 작성하며, 승인 기반으로 업무를 실행하는 대화형 운영 인터페이스다.
 *     이 페이지는 그 비서의 도구 연결·허용 액션·컨텍스트·데이터 접근·응답·승인·
 *     역할 권한·프롬프트 템플릿을 설정하고, 테스트 콘솔과 대화 드로어로 검증한다.
 *   - 정보 우선순위: 핵심 현황(6 KPI) → 컨텍스트·데이터 접근 → 도구·액션 → 승인·
 *     응답 정책 → 역할 권한·프롬프트 → 테스트 콘솔 → 실행 이력·감사 로그.
 *   - 프론트는 백엔드 통합 API로만 동작한다(설비·모델 직접 제어 불가). 금지 도구는
 *     항상 잠기고, 부작용이 있는 액션은 확인·승인을 거친다.
 *   - Mock 시나리오로 정상/차단/승인/실패/장애 상태를 검증하며 KPI↔목록 정합을
 *     유지한다. 전체 백엔드 장애는 FullError로 구분한다.
 * 주요 export: AiAssistantPage (default)
 * ============================================================================
 */
import { useState } from 'react';
import { Card, CardBody } from '@/shared/ui/Card';
import { Icon } from '@/shared/ui/Icon';
import { Skeleton } from '@/shared/ui/Skeleton';
import { cn } from '@/shared/utils/cn';
import { useAssistantStore } from '../assistant/store';
import { FreshnessBadge } from '../assistant/components/AssistantToolbar';
import { KpiCards, KpiModal } from '../assistant/components/KpiCards';
import { ContextScope } from '../assistant/components/ContextScope';
import { DataAccess } from '../assistant/components/DataAccess';
import { ToolConfig } from '../assistant/components/ToolConfig';
import { ActionPolicy } from '../assistant/components/ActionPolicy';
import { ApprovalPolicy } from '../assistant/components/ApprovalPolicy';
import { ResponsePolicy } from '../assistant/components/ResponsePolicy';
import { RolePermissions } from '../assistant/components/RolePermissions';
import { PromptTemplates, PromptTemplateModal } from '../assistant/components/PromptTemplates';
import { TestConsole } from '../assistant/components/TestConsole';
import { ExecutionHistory } from '../assistant/components/ExecutionHistory';
import { AuditLogCard } from '../assistant/components/AuditLog';
import { ScenarioPanel } from '../assistant/components/ScenarioPanel';
import { SecurityPolicy } from '../assistant/components/SecurityPolicy';
import { ModelSettings } from '../assistant/components/ModelSettings';
import { UsageDashboard } from '../assistant/components/UsageDashboard';

/** 설정 탭 정의 */
type TabId = 'overview' | 'access' | 'tools' | 'policy' | 'roles' | 'test';
const TABS: { id: TabId; label: string; icon: string }[] = [
  { id: 'overview', label: '개요·사용량', icon: 'layout-dashboard' },
  { id: 'access', label: '접근·컨텍스트', icon: 'key-round' },
  { id: 'tools', label: '도구·액션', icon: 'settings' },
  { id: 'policy', label: '모델·정책·보안', icon: 'shield' },
  { id: 'roles', label: '역할·프롬프트', icon: 'users' },
  { id: 'test', label: '테스트·이력', icon: 'flask-conical' },
];

/** 전체 장애 (백엔드 API 오프라인) */
function FullError() {
  const refresh = useAssistantStore((s) => s.refresh);
  return (
    <Card>
      <CardBody className="grid min-h-[300px] place-items-center gap-3 text-center">
        <Icon name="wifi-off" size={30} className="text-[var(--red)]" />
        <div className="text-[1.05rem] font-semibold">백엔드 연결에 실패했습니다.</div>
        <p className="text-[0.86rem] text-[var(--fg-muted)] break-keep">AI 비서 설정 데이터를 불러올 수 없습니다. 잠시 후 다시 시도해 주세요.</p>
        <button onClick={refresh} className="mt-1 rounded-lg px-3.5 py-2 text-[0.84rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>
          다시 시도
        </button>
      </CardBody>
    </Card>
  );
}

/** 로딩 스켈레톤 */
function LoadingSkeleton() {
  return (
    <div className="grid gap-5">
      <Skeleton className="h-[52px]" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-[112px]" />)}
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <Skeleton className="h-[300px]" />
        <Skeleton className="h-[300px]" />
      </div>
      <Skeleton className="h-[320px]" />
    </div>
  );
}

/** 비활성(일시 중지) 안내 배너 */
function Banner({ icon, children }: { icon: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-[var(--amber)]/40 bg-[var(--amber-soft)] px-4 py-2.5 text-[0.84rem] font-medium break-keep">
      <Icon name={icon} size={16} className="text-[var(--amber)]" />
      {children}
    </div>
  );
}

export default function AiAssistantPage() {
  const loading = useAssistantStore((s) => s.loading);
  const data = useAssistantStore((s) => s.data);
  const openChat = useAssistantStore((s) => s.openChat);
  const toast = useAssistantStore((s) => s.toast);
  const [tab, setTab] = useState<TabId>('overview');

  const state = data.kpi.state;

  return (
    <div className="grid gap-5">
      {/* 설명 문구 + 비서 열기 + 연결 상태 */}
      <div className="-mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-[52ch] text-[0.85rem] text-[var(--fg-muted)] break-keep">
          자연어로 공장 AI 콘솔의 정보를 조회하고, 업무를 작성·실행하도록 AI 비서의 권한과 동작 정책을 설정합니다.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <button onClick={openChat} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[0.82rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>
            <Icon name="bot" size={15} />AI 비서 열기
          </button>
          <FreshnessBadge />
        </div>
      </div>

      {!data.ok ? (
        <FullError />
      ) : loading ? (
        <LoadingSkeleton />
      ) : (
        <>
          {/* 상태 배너 */}
          {state === 'error' ? <Banner icon="alert-triangle">AI 비서 연결에 오류가 있습니다 — LLM 또는 백엔드 도구 연결을 확인하세요. 설정 변경은 가능하며 실제 응답만 제한됩니다.</Banner> : null}
          {state === 'paused' ? <Banner icon="pause">AI 비서가 일시 중지되어 있습니다 — 사용자는 조회·실행 요청을 할 수 없습니다.</Banner> : null}
          {data.status.toolBackend === '지연' && state === 'enabled' ? <Banner icon="clock">백엔드 도구 응답이 지연되고 있습니다 — 조회·실행 응답 시간이 길어질 수 있습니다.</Banner> : null}

          {/* 탭 내비게이션 */}
          <div className="flex gap-1 overflow-x-auto border-b border-[var(--border)] pb-px">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={cn(
                  'inline-flex shrink-0 items-center gap-1.5 border-b-2 px-3.5 py-2 text-[0.84rem] font-medium transition-colors -mb-px',
                  tab === t.id ? 'border-[var(--accent)] text-[var(--accent)]' : 'border-transparent text-[var(--fg-muted)] hover:text-[var(--fg)]',
                )}
              >
                <Icon name={t.icon} size={14} />{t.label}
              </button>
            ))}
          </div>

          {/* 탭 콘텐츠 */}
          {tab === 'overview' ? (
            <div className="grid gap-5">
              <KpiCards />
              <UsageDashboard />
            </div>
          ) : null}

          {tab === 'access' ? (
            <div className="grid gap-5 xl:grid-cols-2">
              <ContextScope />
              <DataAccess />
            </div>
          ) : null}

          {tab === 'tools' ? (
            <div className="grid gap-5">
              <ToolConfig />
              <ActionPolicy />
            </div>
          ) : null}

          {tab === 'policy' ? (
            <div className="grid gap-5">
              <div className="grid gap-5 xl:grid-cols-2">
                <ModelSettings />
                <ResponsePolicy />
              </div>
              <ApprovalPolicy />
              <SecurityPolicy />
            </div>
          ) : null}

          {tab === 'roles' ? (
            <div className="grid gap-5">
              <RolePermissions />
              <PromptTemplates />
            </div>
          ) : null}

          {tab === 'test' ? (
            <div className="grid gap-5">
              <TestConsole />
              <ExecutionHistory />
              <AuditLogCard />
            </div>
          ) : null}
        </>
      )}

      {/* 모달 · 시나리오 · 토스트 (드로어는 전역 셸에 마운트됨) */}
      <KpiModal />
      <PromptTemplateModal />
      <ScenarioPanel />

      {toast ? (
        <div className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-lg bg-[var(--fg)] px-4 py-2.5 text-[0.84rem] font-medium text-[var(--bg)] shadow-[var(--shadow-md)]">
          {toast}
        </div>
      ) : null}
    </div>
  );
}
