/**
 * ============================================================================
 * 파일: src/core/api/client.ts
 * 목적: 공용 API 호출 클라이언트 (fetch 래퍼)
 * 설명:
 *   - 모든 요청은 상대경로 베이스('/api')를 사용한다. 접속 도메인을 하드코딩하지
 *     않으므로 내부망/외부망 어디서 접속해도 동일하게 동작한다.
 *   - 개발 단계에서는 MSW(Mock Service Worker)가 이 요청을 가로채 목 응답을 준다.
 *   - 백엔드 연동 시에는 vite proxy(또는 리버스 프록시)가 실제 서버로 전달한다.
 * 주요 export: apiGet, apiSend, API_BASE
 * ============================================================================
 */

/** API 기본 경로 (상대경로). 환경변수로 덮어쓸 수 있다. */
export const API_BASE = import.meta.env.VITE_API_BASE ?? '/api';

/** 응답을 JSON으로 파싱하고, 실패 시 예외를 던진다. */
async function parse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    // 상태 코드와 본문을 함께 담아 상위에서 처리할 수 있게 한다.
    const text = await res.text().catch(() => '');
    throw new Error(`API ${res.status} ${res.statusText}: ${text}`);
  }
  return (await res.json()) as T;
}

/** GET 요청 */
export async function apiGet<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { Accept: 'application/json' },
  });
  return parse<T>(res);
}

/** POST/PUT/PATCH/DELETE 등 본문을 보내는 요청 */
export async function apiSend<T>(
  path: string,
  method: 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  body?: unknown,
): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return parse<T>(res);
}
