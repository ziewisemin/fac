/**
 * ============================================================================
 * 파일: src/main.tsx
 * 목적: 애플리케이션 진입점 (부트스트랩)
 * 설명:
 *   - 전역 스타일과 i18n/테마를 초기화한다.
 *   - 개발 모드에서는 MSW(목 API)를 먼저 시작한 뒤 앱을 마운트한다.
 *   - React Query, i18n 프로바이더로 앱을 감싼다.
 * ============================================================================
 */
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { I18nextProvider } from 'react-i18next';

// Pretendard 가변 폰트 (단일 파일 — 로딩 안정성/스크린샷 검증 용이. 내부망 오프라인 대응)
import 'pretendard/dist/web/variable/pretendardvariable.css';
import './index.css';
import App from '@/core/app/App';
import { initI18n } from '@/core/i18n';
import { useThemeStore, applyTheme } from '@/core/theme/themeStore';

// React Query 클라이언트 (서버 상태 캐싱)
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1, // 목/개발 단계에서는 과도한 재시도를 피한다.
      refetchOnWindowFocus: false,
    },
  },
});

/** 앱을 실제로 마운트한다. */
function mount() {
  // 저장된 테마/언어로 초기화
  const { theme, locale } = useThemeStore.getState();
  applyTheme(theme); // <html data-theme="..."> 반영
  const i18n = initI18n(locale); // i18next 초기화

  createRoot(document.getElementById('root')!).render(
    <QueryClientProvider client={queryClient}>
      <I18nextProvider i18n={i18n}>
        <App />
      </I18nextProvider>
    </QueryClientProvider>,
  );
}

/**
 * 개발 모드이거나, 백엔드가 없는 쇼케이스 배포(VITE_ENABLE_MOCKS=true)에서는
 * MSW(목 API)를 시작한 뒤 앱을 마운트한다. 실제 백엔드 연동 배포에서는 이 플래그를
 * 끄면(또는 제거하면) 목이 비활성화되고 프록시/리버스 프록시가 실제 서버로 전달한다.
 */
async function bootstrap() {
  if (import.meta.env.DEV || import.meta.env.VITE_ENABLE_MOCKS === 'true') {
    const { worker } = await import('@/mock/browser');
    // 등록되지 않은 요청은 그대로 통과시켜, 정적 자산 로딩을 방해하지 않는다.
    await worker.start({ onUnhandledRequest: 'bypass' });
  }
  mount();
}

void bootstrap();
