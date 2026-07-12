/**
 * ============================================================================
 * 파일: src/core/config/types.ts
 * 목적: 앱 런타임 구성(config) 타입 + 검증 스키마
 * 설명: GET /config 응답 형태를 Zod로 정의한다. 브랜딩(로고·색상),
 *       활성 모듈 목록, 기본 언어를 담는다. Zod 스키마는 목/실 API 공용 계약이다.
 * 주요 export: AppConfigSchema, AppConfig
 * ============================================================================
 */
import { z } from 'zod';

/** 브랜딩(화이트라벨) 설정 */
export const BrandingSchema = z.object({
  appName: z.string(), // 앱 표시 이름
  logoText: z.string(), // 로고 자리 텍스트(추후 이미지 URL로 확장 가능)
  brandColor: z.string().optional(), // 브랜드 주색상 (CSS 변수로 주입)
});

/** 앱 전체 구성 */
export const AppConfigSchema = z.object({
  branding: BrandingSchema,
  /** 시스템 관리자가 켠 모듈 id 목록 (모듈 on/off의 원천) */
  enabledModules: z.array(z.string()),
  /** 기본 언어 */
  defaultLocale: z.enum(['ko', 'en']),
});

export type Branding = z.infer<typeof BrandingSchema>;
export type AppConfig = z.infer<typeof AppConfigSchema>;
