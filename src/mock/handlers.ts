/**
 * ============================================================================
 * 파일: src/mock/handlers.ts
 * 목적: MSW 요청 핸들러 정의 (엔드포인트별 목 응답)
 * 설명: 프론트가 호출하는 '/api/*' 경로를 가로채 목 데이터를 반환한다.
 *       백엔드 완성 시 이 핸들러들을 비활성화하면 실제 서버로 요청이 나간다.
 * 주요 export: handlers
 * ============================================================================
 */
import { http, HttpResponse } from 'msw';
import { MOCK_CONFIG, MOCK_ME, MOCK_EVENTS, MOCK_KPI, MOCK_TREND } from './data';

export const handlers = [
  // 앱 구성 (브랜딩·활성모듈·언어)
  http.get('/api/config', () => HttpResponse.json(MOCK_CONFIG)),

  // 현재 사용자
  http.get('/api/me', () => HttpResponse.json(MOCK_ME)),

  // 이벤트 큐
  http.get('/api/events', () => HttpResponse.json(MOCK_EVENTS)),

  // 대시보드 KPI
  http.get('/api/dashboard/kpi', () => HttpResponse.json(MOCK_KPI)),

  // 대시보드 추세
  http.get('/api/dashboard/trend', () => HttpResponse.json(MOCK_TREND)),
];
