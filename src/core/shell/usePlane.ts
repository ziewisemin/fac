/**
 * ============================================================================
 * 파일: src/core/shell/usePlane.ts
 * 목적: 현재 유효 평면 계산 훅
 * 설명: 헤더의 전역 평면(운영/분석/구성) 값을, 해당 모듈이 지원하는 평면으로
 *       클램프한다. 모듈이 현재 평면을 지원하지 않으면 첫 지원 평면으로 대체한다.
 * 주요 export: useEffectivePlane
 * ============================================================================
 */
import { useUiStore } from './uiStore';
import type { Plane } from '@/core/registry/types';

export function useEffectivePlane(supported: Plane[]): Plane {
  const plane = useUiStore((s) => s.plane);
  return supported.includes(plane) ? plane : supported[0];
}
