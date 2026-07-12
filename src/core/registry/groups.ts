/**
 * ============================================================================
 * 파일: src/core/registry/groups.ts
 * 목적: 좌측 네비게이션 그룹 정의
 * 설명: 청사진의 9그룹 중 현 단계 6개 상위 그룹을 정의한다.
 *       (A 커맨드센터 / B~F 도메인 / G AI·모델 / H 조치·자동화 / I 리포트 / J 시스템관리)
 * 주요 export: GROUPS
 * ============================================================================
 */
import type { ModuleGroup } from './types';

export const GROUPS: ModuleGroup[] = [
  { id: 'command', labelKey: 'group.command', fallbackLabel: '통합 관제', order: 10 },
  { id: 'domain', labelKey: 'group.domain', fallbackLabel: '업무 관리', order: 20 },
  { id: 'ai', labelKey: 'group.ai', fallbackLabel: 'AI 모델 관리', order: 30 },
  { id: 'workflow', labelKey: 'group.workflow', fallbackLabel: '조치 및 자동화', order: 40 },
  { id: 'reports', labelKey: 'group.reports', fallbackLabel: '보고서·ESG', order: 50 },
  { id: 'admin', labelKey: 'group.admin', fallbackLabel: '시스템 관리', order: 60 },
];
