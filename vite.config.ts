/**
 * ============================================================================
 * 파일: vite.config.ts
 * 목적: Vite 빌드/개발 서버 설정
 * 설명: React 플러그인, Tailwind v4 플러그인, 경로 별칭(@ → src), 그리고
 *       백엔드 API 프록시(/api)를 정의한다. 프론트는 항상 상대경로(/api)로
 *       호출하므로, 접속 위치(내부망/외부망)와 무관하게 동작한다.
 * 관련 파일: tsconfig.json(경로 별칭), src/core/api/client.ts(API baseURL)
 * ============================================================================
 */
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  plugins: [
    react(), // React(JSX/Fast Refresh) 지원
    tailwindcss(), // Tailwind CSS v4 (PostCSS 설정 불필요)
  ],
  resolve: {
    alias: {
      // '@/...' 형태로 src 하위를 절대경로처럼 import 하기 위한 별칭
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    proxy: {
      // 개발 중 '/api' 요청을 백엔드로 프록시한다.
      // 실제 백엔드가 붙기 전에는 MSW(Mock Service Worker)가 가로채므로
      // 이 프록시는 백엔드 연동 단계에서 활성화된다.
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
    },
  },
});
