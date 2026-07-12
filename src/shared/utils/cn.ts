/**
 * ============================================================================
 * 파일: src/shared/utils/cn.ts
 * 목적: Tailwind 클래스 병합 유틸리티
 * 설명: clsx로 조건부 클래스를 합치고, tailwind-merge로 상충되는 유틸리티
 *       (예: p-2 p-4)를 올바르게 정리한다.
 * 주요 export: cn()
 * ============================================================================
 */
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** 여러 클래스 값을 조건부로 합쳐 하나의 문자열로 반환한다. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
