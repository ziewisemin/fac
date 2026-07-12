/**
 * ============================================================================
 * 파일: src/core/shell/uiStore.ts
 * 목적: 앱 셸 UI 상태 (평면, 현장 컨텍스트, 모바일 사이드바)
 * 설명:
 *   - plane: 현재 관점(운영/분석/구성). 도메인 모듈의 기본 탭을 결정하는 축.
 *   - context: 공장/라인/교대 스코프 선택값.
 *   - mobileNavOpen: 좁은 화면에서 사이드바 열림 여부.
 * 주요 export: useUiStore, Plane
 * ============================================================================
 */
import { create } from 'zustand';
import type { Plane } from '@/core/registry/types';

export type { Plane };

interface UiState {
  /** 현재 평면(관점) */
  plane: Plane;
  setPlane: (plane: Plane) => void;

  /** 현장 컨텍스트 스코프 */
  plant: string;
  line: string;
  shift: string;
  setContext: (patch: Partial<{ plant: string; line: string; shift: string }>) => void;

  /** 모바일 사이드바 열림 상태 */
  mobileNavOpen: boolean;
  setMobileNavOpen: (open: boolean) => void;
}

export const useUiStore = create<UiState>((set) => ({
  plane: 'operate', // 기본은 운영(관제) 관점
  setPlane: (plane) => set({ plane }),

  plant: '천안 성거공장',
  line: '전체 라인',
  shift: '주간 A조',
  setContext: (patch) => set(patch),

  mobileNavOpen: false,
  setMobileNavOpen: (mobileNavOpen) => set({ mobileNavOpen }),
}));
