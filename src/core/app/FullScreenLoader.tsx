/**
 * ============================================================================
 * 파일: src/core/app/FullScreenLoader.tsx
 * 목적: 전체 화면 로딩 표시 (Minimal Pro)
 * 설명: 부팅(구성/사용자 조회) 및 모듈 지연 로딩 중 표시하는 절제된 로더.
 * 주요 export: FullScreenLoader
 * ============================================================================
 */
import { useTranslation } from 'react-i18next';

export function FullScreenLoader() {
  const { t } = useTranslation();
  return (
    <div className="grid h-screen place-items-center bg-[var(--bg)] text-[var(--fg-muted)]">
      <div className="flex flex-col items-center gap-3">
        {/* 뉴트럴 스피너 */}
        <div
          className="h-7 w-7 animate-spin rounded-full border-2 border-[var(--border-strong)]"
          style={{ borderTopColor: 'var(--fg)' }}
        />
        <span className="text-[0.82rem] font-medium">{t('app.loading', '불러오는 중…')}</span>
      </div>
    </div>
  );
}
