/**
 * ============================================================================
 * 파일: src/core/shell/AppShell.tsx
 * 목적: 앱 전체 레이아웃 (사이드바 + 헤더 + 콘텐츠)
 * 설명: navStore의 현재 route로 활성 모듈을 정하고, 해당 모듈 화면을 지연 로드해
 *       콘텐츠 영역에 렌더링한다. (react-router 없이 store가 라우팅을 구동)
 * 주요 export: AppShell
 * ============================================================================
 */
import { Suspense, lazy, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { ModuleDefinition } from '@/core/registry/types';
import type { CurrentUser } from '@/core/auth/useAuth';
import type { Branding } from '@/core/config/types';
import { GROUPS } from '@/core/registry/groups';
import { useNavStore } from '@/core/router/navStore';
import { FullScreenLoader } from '@/core/app/FullScreenLoader';
import { ChatDrawer } from '@/modules/ai-models/assistant/components/ChatDrawer';
import { Sidebar } from './Sidebar';
import { Header } from './Header';

interface AppShellProps {
  modules: ModuleDefinition[];
  user: CurrentUser;
  branding: Branding;
}

/** 현재 모듈 화면을 지연 로드해 렌더링한다. */
function ModuleRenderer({ def }: { def: ModuleDefinition }) {
  // load 함수 기준으로 lazy 컴포넌트를 메모이즈 (모듈이 바뀌면 새로 로드)
  const Lazy = useMemo(() => lazy(def.load), [def.load]);
  return (
    <Suspense fallback={<div className="grid min-h-[300px] place-items-center text-[var(--fg-muted)]">…</div>}>
      <Lazy />
    </Suspense>
  );
}

export function AppShell({ modules, user, branding }: AppShellProps) {
  const { t } = useTranslation();
  const route = useNavStore((s) => s.route);

  // 현재 route에 해당하는 모듈. 없으면 첫 모듈로 대체.
  const current = modules.find((m) => m.manifest.id === route) ?? modules[0];
  const group = current ? GROUPS.find((g) => g.id === current.manifest.group) : undefined;

  return (
    <div className="grid h-screen grid-cols-[240px_minmax(0,1fr)] bg-[var(--bg)]">
      <Sidebar modules={modules} branding={branding} currentId={current?.manifest.id} />

      <div className="flex min-w-0 flex-col overflow-hidden">
        <Header user={user} />

        <main className="min-w-0 flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-[1400px] px-6 py-6">
            {/* 페이지 헤더: 그룹 브레드크럼 + 모듈 제목 */}
            {current ? (
              <div className="mb-6">
                <div className="text-[0.78rem] font-medium text-[var(--fg-subtle)]">
                  {group ? t(group.labelKey, group.fallbackLabel) : ''}
                </div>
                <h1 className="mt-0.5 text-[1.4rem] font-semibold tracking-tight">
                  {t(current.manifest.labelKey, current.manifest.fallbackLabel)}
                </h1>
              </div>
            ) : null}

            {/* 현재 모듈 화면 */}
            {current ? <ModuleRenderer def={current} /> : <FullScreenLoader />}
          </div>
        </main>
      </div>

      {/* 전역 AI 비서 드로어 — 어느 화면에서나 헤더 버튼으로 열린다 */}
      <ChatDrawer />
    </div>
  );
}
