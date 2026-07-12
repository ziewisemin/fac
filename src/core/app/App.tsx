/**
 * ============================================================================
 * 파일: src/core/app/App.tsx
 * 목적: 앱 루트 컴포넌트 (부팅 시퀀스 오케스트레이션)
 * 설명:
 *   1) GET /config, GET /me를 조회한다.
 *   2) 로딩/에러 상태를 처리한다.
 *   3) 브랜딩 색상(brandColor)을 CSS 변수로 주입한다.(화이트라벨)
 *   4) 준비되면 AppRouter를 렌더링한다.
 * 주요 export: App (default)
 * ============================================================================
 */
import { useEffect, useMemo } from 'react';
import { useConfig } from '@/core/config/useConfig';
import { useAuth } from '@/core/auth/useAuth';
import { getEnabledModules } from '@/core/registry/modules';
import { useModuleToggle } from '@/core/registry/moduleToggleStore';
import { AppShell } from '@/core/shell/AppShell';
import { FullScreenLoader } from './FullScreenLoader';

export default function App() {
  const configQ = useConfig();
  const meQ = useAuth();
  const toggleEnabled = useModuleToggle((s) => s.enabled);
  const seedModules = useModuleToggle((s) => s.seed);

  // 브랜딩 주색상을 CSS 변수(--brand-color)로 주입한다.
  // index.css의 --brand가 이 값을 우선 사용하므로 로고/포인트 색이 바뀐다.
  useEffect(() => {
    const color = configQ.data?.branding.brandColor;
    if (color) {
      document.documentElement.style.setProperty('--brand-color', color);
    }
  }, [configQ.data?.branding.brandColor]);

  // config의 활성 모듈로 토글 스토어를 최초 1회 시드한다.
  useEffect(() => {
    if (configQ.data) seedModules(configQ.data.enabledModules);
  }, [configQ.data, seedModules]);

  // 관리자 토글(있으면) 우선, 없으면 config 기본값 → 활성 모듈 id 목록
  const enabledIds = toggleEnabled
    ? Object.entries(toggleEnabled)
        .filter(([, on]) => on)
        .map(([id]) => id)
    : (configQ.data?.enabledModules ?? []);

  // 노출할 모듈 목록 (활성 + 권한). 훅 규칙상 조건부 반환 이전에 계산한다.
  const enabledKey = enabledIds.join(',');
  const modules = useMemo(
    () => getEnabledModules(enabledIds, meQ.data?.roles ?? []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [enabledKey, meQ.data?.roles],
  );

  // 부팅 데이터 로딩 중
  if (configQ.isLoading || meQ.isLoading) return <FullScreenLoader />;

  // 부팅 실패 처리 (구성/사용자 조회 실패)
  if (configQ.error || meQ.error || !configQ.data || !meQ.data) {
    return (
      <div className="grid h-screen place-items-center bg-[var(--bg)] p-6 text-center">
        <div>
          <div className="text-lg font-extrabold text-[var(--red)]">초기화 실패</div>
          <p className="mt-2 text-[var(--fg-muted)]">
            서버 구성 또는 사용자 정보를 불러오지 못했습니다.
          </p>
        </div>
      </div>
    );
  }

  // 준비 완료 → 앱 셸 렌더링 (navStore가 라우팅 구동)
  return <AppShell modules={modules} user={meQ.data} branding={configQ.data.branding} />;
}
