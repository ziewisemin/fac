/**
 * ============================================================================
 * 파일: src/core/config/useConfig.ts
 * 목적: 앱 구성(config) 조회 훅
 * 설명: GET /config를 호출해 브랜딩·활성모듈·기본언어를 가져오고 Zod로 검증한다.
 *       부팅 시퀀스의 첫 단계로, 이 값이 네비게이션과 테마 브랜딩을 결정한다.
 * 주요 export: useConfig
 * ============================================================================
 */
import { useQuery } from '@tanstack/react-query';
import { apiGet } from '@/core/api/client';
import { AppConfigSchema, type AppConfig } from './types';

/** 서버 구성을 조회한다. (앱 부팅 시 1회, 이후 캐시) */
export function useConfig() {
  return useQuery<AppConfig>({
    queryKey: ['config'],
    queryFn: async () => {
      const raw = await apiGet<unknown>('/config');
      // 서버 응답을 스키마로 검증해 잘못된 형태를 조기에 잡는다.
      return AppConfigSchema.parse(raw);
    },
    staleTime: Infinity, // 구성은 세션 중 자주 바뀌지 않으므로 재요청하지 않는다.
  });
}
