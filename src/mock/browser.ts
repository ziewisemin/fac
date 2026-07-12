/**
 * ============================================================================
 * 파일: src/mock/browser.ts
 * 목적: 브라우저용 MSW 워커 인스턴스 생성
 * 설명: 정의된 핸들러로 서비스 워커를 구성한다. main.tsx가 개발 모드에서만
 *       worker.start()를 호출해 목 API를 활성화한다.
 * 주요 export: worker
 * ============================================================================
 */
import { setupWorker } from 'msw/browser';
import { handlers } from './handlers';

export const worker = setupWorker(...handlers);
