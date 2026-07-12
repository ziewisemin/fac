/**
 * ============================================================================
 * 파일: src/core/registry/types.ts
 * 목적: 모듈 시스템의 핵심 타입 정의
 * 설명: 모듈 매니페스트(메타데이터), 지원 평면(운영/분석/구성), 모듈 정의
 *       (매니페스트 + 지연 로더)를 정의한다. 레지스트리가 이 타입을 기반으로
 *       네비게이션과 라우트를 런타임에 조립한다.
 * 주요 export: Plane, ModuleManifest, ModuleDefinition, ModuleGroup
 * ============================================================================
 */
import type { ComponentType } from 'react';

/** 3-평면: 운영(지금) / 분석(추세) / 구성(설정) */
export type Plane = 'operate' | 'analyze' | 'configure';

/** 모듈 메타데이터 — 각 모듈이 자기 자신을 설명한다. */
export interface ModuleManifest {
  /** 모듈 고유 식별자 (라우트 경로로도 사용) */
  id: string;
  /** 소속 그룹 id (좌측 네비 그룹) */
  group: string;
  /** 다국어 라벨 키 (예: 'quality.title') */
  labelKey: string;
  /** 다국어 미탑재 시 사용할 기본(한국어) 라벨 */
  fallbackLabel: string;
  /** lucide 아이콘 이름 */
  icon: string;
  /** 지원 평면 목록 */
  planes: Plane[];
  /** 접근 허용 역할 목록. 비어 있으면 전체 허용 */
  roles: string[];
  /** 네비 정렬 순서 */
  order: number;
}

/** 모듈 정의 = 매니페스트 + 화면 지연 로더(코드 분할) */
export interface ModuleDefinition {
  manifest: ModuleManifest;
  /** 실제 화면을 동적 import 한다. (활성 모듈만 로드) */
  load: () => Promise<{ default: ComponentType }>;
}

/** 좌측 네비게이션 그룹 정의 */
export interface ModuleGroup {
  id: string;
  labelKey: string;
  fallbackLabel: string;
  order: number;
}
