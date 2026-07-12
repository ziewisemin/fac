/**
 * ============================================================================
 * 파일: src/modules/command-center/manifest.ts
 * 목적: '통합 대시보드'(커맨드 센터 A1) 모듈의 메타데이터 선언
 * 설명: 모듈 레지스트리가 이 값을 읽어 네비게이션 항목과 라우트를 만든다.
 *       이 파일은 모든 모듈이 따라야 할 '자기완결 모듈' 패턴의 표준 예시다.
 * 주요 export: dashboardManifest
 * ============================================================================
 */
import type { ModuleManifest } from '@/core/registry/types';

export const dashboardManifest: ModuleManifest = {
  id: 'dashboard', // 라우트: /dashboard
  group: 'command',
  labelKey: 'dashboard.title',
  fallbackLabel: '통합 대시보드',
  icon: 'layout-dashboard',
  planes: ['operate'], // 대시보드는 운영(실시간) 전용
  roles: [], // 전체 역할 접근 허용
  order: 10,
};
