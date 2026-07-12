/**
 * ============================================================================
 * 파일: src/modules/command-center/api.ts
 * 목적: 커맨드 센터(대시보드) 데이터 조회 훅 + 타입
 * 설명: 이벤트 큐와 대시보드 KPI를 조회한다. Zod 스키마로 응답을 검증해
 *       목/실 API 전환 시에도 안전하게 동작한다.
 * 주요 export: useEvents, useKpi, FactoryEvent
 * ============================================================================
 */
import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { apiGet } from '@/core/api/client';

/** 이벤트 스키마 */
export const FactoryEventSchema = z.object({
  id: z.string(),
  title: z.string(),
  zone: z.string(),
  camera: z.string(),
  risk: z.enum(['high', 'medium', 'low']),
  type: z.string(),
  signal: z.string(),
  time: z.string(),
  status: z.string(),
});
export type FactoryEvent = z.infer<typeof FactoryEventSchema>;

/** KPI 구성 요소 (분포 바 세그먼트) */
export const SegmentSchema = z.object({
  key: z.string(), // 범례 i18n 키
  value: z.number(),
  tone: z.string(), // 색 톤
});

/** 단일 KPI 지표 (현재값·단위·증감·구성) */
export const MetricSchema = z.object({
  value: z.number(),
  unit: z.string(), // 단위 (건/대/% 등)
  delta: z.number(), // 전일 대비 증감
  breakdown: z.array(SegmentSchema), // 값의 내부 구성(분포 바)
});
export type Metric = z.infer<typeof MetricSchema>;

/** 대시보드 KPI 스키마 */
export const KpiSchema = z.object({
  highRisk: MetricSchema,
  rulWarning: MetricSchema,
  completionRate: MetricSchema,
  assistantHandled: MetricSchema,
});
export type Kpi = z.infer<typeof KpiSchema>;

/** 실시간 이벤트 큐를 조회한다. */
export function useEvents() {
  return useQuery<FactoryEvent[]>({
    queryKey: ['events'],
    queryFn: async () => z.array(FactoryEventSchema).parse(await apiGet('/events')),
  });
}

/** 대시보드 KPI를 조회한다. */
export function useKpi() {
  return useQuery<Kpi>({
    queryKey: ['dashboard', 'kpi'],
    queryFn: async () => KpiSchema.parse(await apiGet('/dashboard/kpi')),
  });
}

/** 시간대별 추세 포인트 */
export const TrendPointSchema = z.object({
  hour: z.string(),
  events: z.number(),
  detect: z.number(),
});
export type TrendPoint = z.infer<typeof TrendPointSchema>;

/** 대시보드 추세(시간대별 이벤트·감지량)를 조회한다. */
export function useTrend() {
  return useQuery<TrendPoint[]>({
    queryKey: ['dashboard', 'trend'],
    queryFn: async () => z.array(TrendPointSchema).parse(await apiGet('/dashboard/trend')),
  });
}
