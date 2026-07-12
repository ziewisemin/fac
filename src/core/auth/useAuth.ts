/**
 * ============================================================================
 * 파일: src/core/auth/useAuth.ts
 * 목적: 현재 로그인 사용자 조회 훅 + 사용자 타입
 * 설명: GET /me로 사용자·역할을 가져온다. 역할(roles)은 모듈 접근 게이팅에 쓰인다.
 *       (예: 'admin'만 시스템 관리 모듈 접근)
 * 주요 export: useAuth, CurrentUser
 * ============================================================================
 */
import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { apiGet } from '@/core/api/client';

/** 현재 사용자 스키마 */
export const CurrentUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  /** 대표 역할 라벨 (헤더 표시용) */
  roleLabel: z.string(),
  /** 권한 판정용 역할 목록 */
  roles: z.array(z.string()),
});

export type CurrentUser = z.infer<typeof CurrentUserSchema>;

/** 현재 사용자 정보를 조회한다. */
export function useAuth() {
  return useQuery<CurrentUser>({
    queryKey: ['me'],
    queryFn: async () => {
      const raw = await apiGet<unknown>('/me');
      return CurrentUserSchema.parse(raw);
    },
    staleTime: Infinity,
  });
}
