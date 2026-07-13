/**
 * ============================================================================
 * 파일: src/core/registry/modules.ts
 * 목적: 전체 모듈 레지스트리 (매니페스트 + 지연 로더 집합)
 * 설명:
 *   - 앱이 제공할 수 있는 모든 모듈을 한 곳에 등록한다.
 *   - 'dashboard'는 실제 구현된 모듈로 자기 폴더의 매니페스트/화면을 사용한다.
 *   - 나머지는 현재 임시(PlaceholderPage)이며, 각자 자기 폴더로 승격될 예정이다.
 *   - getEnabledModules()가 config(활성 목록) ∩ role(권한)로 필터링해
 *     실제 노출 모듈을 결정한다. → 시스템 관리자의 모듈 on/off가 여기서 작동.
 * 주요 export: MODULE_REGISTRY, getModule, getEnabledModules
 * ============================================================================
 */
import type { ModuleDefinition, ModuleManifest, Plane } from './types';
import { dashboardManifest } from '@/modules/command-center/manifest';

/**
 * 간단한 매니페스트 생성 헬퍼.
 * 아직 자기 폴더가 없는 모듈들을 레지스트리에 등록할 때 사용한다.
 */
function m(
  id: string,
  group: string,
  fallbackLabel: string,
  icon: string,
  planes: Plane[],
  order: number,
  roles: string[] = [],
): ModuleManifest {
  return { id, group, labelKey: `${id}.title`, fallbackLabel, icon, planes, roles, order };
}

// 도메인 모듈 공통 평면(운영·분석·구성)
const DOMAIN_PLANES: Plane[] = ['operate', 'analyze', 'configure'];

/** 전체 모듈 등록부 */
export const MODULE_REGISTRY: ModuleDefinition[] = [
  // ── A. 커맨드 센터 ──
  {
    manifest: dashboardManifest,
    load: () => import('@/modules/command-center/pages/DashboardPage'),
  },
  {
    manifest: m('live-wall', 'command', '라이브 관제 월', 'monitor-play', ['operate'], 20),
    load: () => import('@/modules/command-center/pages/LiveWallPage'),
  },
  {
    manifest: m('event-inbox', 'command', '이벤트 인박스', 'list-checks', ['operate'], 30),
    load: () => import('@/modules/command-center/pages/EventInboxPage'),
  },

  // ── B~F. 업무 도메인 ──
  {
    manifest: m('quality', 'domain', '품질검사', 'scan-search', DOMAIN_PLANES, 10),
    load: () => import('@/modules/quality/pages/QualityPage'),
  },
  {
    manifest: m('maintenance', 'domain', '예지보전', 'activity', DOMAIN_PLANES, 20),
    load: () => import('@/modules/maintenance/pages/MaintenancePage'),
  },
  {
    manifest: m('safety', 'domain', '안전 관리', 'shield-alert', DOMAIN_PLANES, 30),
    load: () => import('@/modules/safety/pages/SafetyPage'),
  },
  {
    manifest: m('environment', 'domain', '환경 관리', 'leaf', DOMAIN_PLANES, 40),
    load: () => import('@/modules/environment/pages/EnvironmentPage'),
  },
  {
    manifest: m('resource', 'domain', '자원순환', 'recycle', DOMAIN_PLANES, 50),
    load: () => import('@/modules/resource/pages/ResourcePage'),
  },

  // ── G. AI·모델 ──
  {
    manifest: m('model-registry', 'ai', '모델 버전 관리', 'git-branch', DOMAIN_PLANES, 10),
    load: () => import('@/modules/ai-models/pages/ModelRegistryPage'),
  },
  {
    manifest: m('datasets', 'ai', '학습 데이터 관리', 'layers', DOMAIN_PLANES, 20),
    load: () => import('@/modules/ai-models/pages/DatasetsPage'),
  },
  {
    manifest: m('label-queue', 'ai', '오탐 검토·라벨링', 'square-dashed', DOMAIN_PLANES, 30),
    load: () => import('@/modules/ai-models/pages/LabelQueuePage'),
  },
  {
    manifest: m('ai-assistant', 'ai', 'AI 비서 설정', 'bot', DOMAIN_PLANES, 40),
    load: () => import('@/modules/ai-models/pages/AiAssistantPage'),
  },

  // ── H. 조치·자동화 ──
  {
    manifest: m('work-orders', 'workflow', '작업 지시 관리', 'clipboard-list', ['operate', 'analyze'], 10),
    load: () => import('@/modules/workflow/pages/WorkOrdersPage'),
  },
  {
    manifest: m('workflow-builder', 'workflow', '업무 진행 설정', 'workflow', ['operate', 'configure'], 20),
    load: () => import('@/modules/workflow/pages/WorkflowBuilderPage'),
  },
  {
    manifest: m('escalation', 'workflow', '단계별 보고 정책', 'siren', ['operate', 'configure'], 30),
    load: () => import('@/modules/workflow/pages/EscalationPage'),
  },

  // ── I. 리포트·ESG ──
  {
    manifest: m('report-studio', 'reports', '리포트 스튜디오', 'file-bar-chart', ['analyze', 'configure'], 10),
    load: () => import('@/modules/reports/pages/ReportStudioPage'),
  },
  {
    manifest: m('esg', 'reports', 'ESG·탄소 MRV', 'leaf', ['analyze'], 20),
    load: () => import('@/modules/reports/pages/EsgPage'),
  },

  // ── J. 시스템 관리 (시스템 관리자 전용: roles=['admin']) ──
  {
    manifest: m('devices', 'admin', '장치·카메라·Edge', 'camera', ['configure'], 10, ['admin']),
    load: () => import('@/modules/system-admin/pages/DevicesPage'),
  },
  {
    manifest: m('integrations', 'admin', '연동', 'network', ['configure'], 20, ['platform']),
    load: () => import('@/modules/system-admin/pages/IntegrationsPage'),
  },
  {
    manifest: m('notifications', 'admin', '알림 채널·템플릿', 'bell', ['configure'], 30, ['admin']),
    load: () => import('@/modules/system-admin/pages/NotificationsPage'),
  },
  {
    manifest: m('users', 'admin', '사용자·역할·권한', 'users', ['configure'], 40, ['admin']),
    load: () => import('@/modules/system-admin/pages/UsersPage'),
  },
  {
    manifest: m('audit', 'admin', '감사 로그', 'database', ['analyze'], 50, ['admin']),
    load: () => import('@/modules/system-admin/pages/AuditPage'),
  },
  {
    manifest: m('modules', 'admin', '모듈 on/off', 'toggle-left', ['configure'], 60, ['platform']),
    load: () => import('@/modules/system-admin/pages/ModulesPage'),
  },
  {
    manifest: m('branding', 'admin', '브랜딩', 'palette', ['configure'], 70, ['platform']),
    load: () => import('@/modules/system-admin/pages/BrandingPage'),
  },
];

/** id로 단일 모듈 정의를 조회한다. */
export function getModule(id: string): ModuleDefinition | undefined {
  return MODULE_REGISTRY.find((mod) => mod.manifest.id === id);
}

/**
 * 실제 노출할 모듈을 계산한다.
 * 규칙: 활성 목록(enabledIds)에 포함되고 && 사용자 역할(userRoles)이 허용되는 모듈만.
 * @param enabledIds  config.enabledModules (시스템 관리자가 켠 모듈 id 목록)
 * @param userRoles   현재 사용자 역할 목록
 */
export function getEnabledModules(
  enabledIds: string[],
  userRoles: string[],
): ModuleDefinition[] {
  const enabled = new Set(enabledIds);
  return MODULE_REGISTRY.filter((mod) => {
    // 1) 시스템 관리자가 켠 모듈인가?
    if (!enabled.has(mod.manifest.id)) return false;
    // 2) 역할 제한이 없거나(전체 허용), 사용자 역할과 교집합이 있는가?
    const { roles } = mod.manifest;
    if (roles.length === 0) return true;
    return roles.some((r) => userRoles.includes(r));
  }).sort((a, b) => a.manifest.order - b.manifest.order);
}
