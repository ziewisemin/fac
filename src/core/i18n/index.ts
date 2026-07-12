/**
 * ============================================================================
 * 파일: src/core/i18n/index.ts
 * 목적: 다국어(i18next) 초기화 및 리소스 정의 (한국어/영어)
 * 설명:
 *   - 앱 공통 라벨(그룹·헤더·평면·모듈 제목)을 ko/en으로 제공한다.
 *   - 미번역 키는 코드에서 fallback 라벨(한국어)로 대체되므로 안전하다.
 *   - 언어 전환은 themeStore.locale과 연동해 i18n.changeLanguage로 처리한다.
 * 주요 export: i18n (default), initI18n
 * ============================================================================
 */
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

/** 한국어 리소스 */
const ko = {
  app: { loading: '불러오는 중…', moduleNotAvailable: '사용할 수 없는 모듈입니다.' },
  group: {
    command: '통합 관제',
    domain: '업무 관리',
    ai: 'AI 모델 관리',
    workflow: '조치 및 자동화',
    reports: '보고서·ESG',
    admin: '시스템 관리',
  },
  plane: { operate: '운영', analyze: '분석', configure: '구성' },
  header: {
    searchPlaceholder: '카메라, TAG, LOT, 설비 검색',
    notifications: '알림',
    quickCreate: '빠른 생성',
    assistant: 'AI 비서',
    theme: '테마',
    language: '언어',
    plant: '공장',
    line: '라인',
    shift: '교대',
  },
  dashboard: {
    title: '통합 대시보드',
    kpiHighRisk: '긴급 이벤트',
    kpiRul: 'RUL 우선 관리 설비',
    kpiCompletion: '조치 완료율',
    kpiAssistant: 'AI 자동 처리',
    cameraWall: '실시간 카메라 월',
    eventQueue: '실시간 이벤트',
    vsYesterday: '어제 대비',
    capHighRisk: '즉시 확인 필요',
    capRul: '7일 이내 2대 임박',
    capCompletion: '목표 95% 달성',
    capAssistant: '오늘 처리 건수',
    viewAll: '전체 보기',
    seg: {
      unconfirmed: '미확인',
      inProgress: '조치 중',
      done: '완료',
      d7: '7일 이내',
      d30: '30일 이내',
      watch: '관찰',
      incomplete: '미완료',
      rootCause: '원인 분석',
      draft: '대응안 작성',
      report: '보고서 작성',
    },
  },
  'live-wall': { title: '실시간 영상' },
  'event-inbox': { title: '이벤트 목록' },
  quality: { title: '품질 검사' },
  maintenance: { title: '예지 보전' },
  safety: { title: '안전 관리' },
  environment: { title: '환경 관리' },
  resource: { title: '자원 순환' },
  'model-registry': { title: '모델 버전 관리' },
  datasets: { title: '학습 데이터 관리' },
  'label-queue': { title: '오탐 검토·라벨링' },
  'ai-assistant': { title: 'AI 비서 설정' },
  'work-orders': { title: '작업 지시 관리' },
  'workflow-builder': { title: '업무 진행 설정' },
  escalation: { title: '단계별 보고 정책' },
  'report-studio': { title: '보고서 관리' },
  esg: { title: '탄소 MRV 관리' },
  devices: { title: '장치·카메라·Edge' },
  integrations: { title: '시스템 연동' },
  notifications: { title: '알림 채널·템플릿' },
  users: { title: '계정 관리' },
  audit: { title: '감사 로그' },
  modules: { title: '모듈 사용 설정' },
  branding: { title: '브랜드 설정' },
};

/** 영어 리소스 (한국어와 동일한 키 구조) */
const en = {
  app: { loading: 'Loading…', moduleNotAvailable: 'This module is not available.' },
  group: {
    command: 'Command Center',
    domain: 'Domain Operations',
    ai: 'AI · Models',
    workflow: 'Actions · Automation',
    reports: 'Reports · ESG',
    admin: 'System Admin',
  },
  plane: { operate: 'Operate', analyze: 'Analyze', configure: 'Configure' },
  header: {
    searchPlaceholder: 'Search camera, TAG, LOT, asset',
    notifications: 'Notifications',
    quickCreate: 'Quick Create',
    assistant: 'AI Assistant',
    theme: 'Theme',
    language: 'Language',
    plant: 'Plant',
    line: 'Line',
    shift: 'Shift',
  },
  dashboard: {
    title: 'Overview Dashboard',
    kpiHighRisk: 'High-risk Events',
    kpiRul: 'RUL Warnings',
    kpiCompletion: 'Resolution Rate',
    kpiAssistant: 'AI Assist Handled',
    cameraWall: 'Live Camera Wall',
    eventQueue: 'Event Queue',
    vsYesterday: 'vs yesterday',
    capHighRisk: 'Needs immediate action',
    capRul: '2 approaching within D-7',
    capCompletion: 'Target 95% met',
    capAssistant: 'Handled today',
    viewAll: 'View all',
    seg: {
      unconfirmed: 'Unconfirmed',
      inProgress: 'In progress',
      done: 'Done',
      d7: 'Within D-7',
      d30: 'Within D-30',
      watch: 'Watch',
      incomplete: 'Incomplete',
      rootCause: 'Root cause',
      draft: 'Action draft',
      report: 'Report',
    },
  },
  'live-wall': { title: 'Live Camera Wall' },
  'event-inbox': { title: 'Event Inbox' },
  quality: { title: 'Quality Inspection' },
  maintenance: { title: 'Predictive Maintenance' },
  safety: { title: 'Safety' },
  environment: { title: 'Environment' },
  resource: { title: 'Resource Circulation' },
  'model-registry': { title: 'Model Registry' },
  datasets: { title: 'Training · Datasets' },
  'label-queue': { title: 'False-positive · Label Queue' },
  'ai-assistant': { title: 'AI Assistant Settings' },
  'work-orders': { title: 'Work Orders' },
  'workflow-builder': { title: 'Workflow Builder' },
  escalation: { title: 'Escalation Policy' },
  'report-studio': { title: 'Report Studio' },
  esg: { title: 'ESG · Carbon MRV' },
  devices: { title: 'Devices · Cameras · Edge' },
  integrations: { title: 'Integrations' },
  notifications: { title: 'Notification Channels' },
  users: { title: 'Users · Roles' },
  audit: { title: 'Audit Log' },
  modules: { title: 'Modules on/off' },
  branding: { title: 'Branding' },
};

/** i18next를 초기화한다. (main.tsx에서 앱 마운트 전에 호출) */
export function initI18n(locale: 'ko' | 'en') {
  void i18n.use(initReactI18next).init({
    resources: {
      ko: { translation: ko },
      en: { translation: en },
    },
    lng: locale,
    fallbackLng: 'ko', // 미번역 시 한국어로 대체
    interpolation: { escapeValue: false }, // React가 XSS를 이미 방지하므로 비활성
  });
  return i18n;
}

export default i18n;
