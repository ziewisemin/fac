/**
 * ============================================================================
 * 파일: src/core/app/App.tsx
 * 목적: 앱 루트 컴포넌트 (부팅 시퀀스 오케스트레이션)
 * 설명:
 *   1) 세션(로그인) 확인 — 미로그인 시 로그인 화면을 렌더한다.
 *   2) GET /config로 브랜딩·활성 모듈을 조회한다.
 *   3) 로그인 계정(계층·역할)으로 현재 사용자를 구성하고, 브랜딩 색상을 주입한다.
 *   4) 준비되면 AppShell을 렌더한다. 노출 모듈은 활성목록 ∩ 계정 역할로 결정된다.
 *      → 플랫폼 관리자만 모듈 설정·브랜딩·연동을 보고, 고객 계정에는 보이지 않는다.
 * 주요 export: App (default)
 * ============================================================================
 */
import { useEffect, useMemo } from 'react';
import { useConfig } from '@/core/config/useConfig';
import { useSessionStore } from '@/core/auth/sessionStore';
import { useAccountStore, rolesForTier } from '@/core/auth/accountStore';
import { LoginPage } from '@/core/auth/LoginPage';
import type { CurrentUser } from '@/core/auth/useAuth';
import { getEnabledModules } from '@/core/registry/modules';
import { useModuleToggle } from '@/core/registry/moduleToggleStore';
import { AppShell } from '@/core/shell/AppShell';
import { FullScreenLoader } from './FullScreenLoader';

export default function App() {
  const configQ = useConfig();
  const accountId = useSessionStore((s) => s.accountId);
  const account = useAccountStore((s) => (accountId ? s.accounts.find((a) => a.id === accountId) : undefined));
  const toggleEnabled = useModuleToggle((s) => s.enabled);
  const seedModules = useModuleToggle((s) => s.seed);

  // 로그인 계정 → 현재 사용자 + 권한 역할
  const roles = useMemo(() => (account ? rolesForTier(account.tier, account.role) : []), [account]);
  const user: CurrentUser | null = account ? { id: account.id, name: account.name, roleLabel: account.role, roles } : null;

  // 브랜딩 주색상을 CSS 변수(--brand-color)로 주입한다.
  useEffect(() => {
    const color = configQ.data?.branding.brandColor;
    if (color) document.documentElement.style.setProperty('--brand-color', color);
  }, [configQ.data?.branding.brandColor]);

  // config의 활성 모듈로 토글 스토어를 최초 1회 시드한다.
  useEffect(() => {
    if (configQ.data) seedModules(configQ.data.enabledModules);
  }, [configQ.data, seedModules]);

  const enabledIds = toggleEnabled
    ? Object.entries(toggleEnabled).filter(([, on]) => on).map(([id]) => id)
    : (configQ.data?.enabledModules ?? []);

  const enabledKey = enabledIds.join(',');
  const rolesKey = roles.join(',');
  const modules = useMemo(
    () => getEnabledModules(enabledIds, roles),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [enabledKey, rolesKey],
  );

  // 미로그인 → 로그인 화면 (config 브랜딩이 있으면 반영)
  if (!user) return <LoginPage branding={configQ.data?.branding} />;

  // 구성 로딩 중
  if (configQ.isLoading) return <FullScreenLoader />;

  // 구성 조회 실패
  if (configQ.error || !configQ.data) {
    return (
      <div className="grid h-screen place-items-center bg-[var(--bg)] p-6 text-center">
        <div>
          <div className="text-lg font-extrabold text-[var(--red)]">초기화 실패</div>
          <p className="mt-2 text-[var(--fg-muted)]">서버 구성을 불러오지 못했습니다.</p>
        </div>
      </div>
    );
  }

  return <AppShell modules={modules} user={user} branding={configQ.data.branding} />;
}
