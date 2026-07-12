/**
 * ============================================================================
 * 파일: src/core/theme/themeStore.ts
 * 목적: 테마(다크/라이트) 및 언어 전역 상태 관리
 * 설명:
 *   - Zustand 스토어로 테마/언어를 관리하고 localStorage에 저장한다.
 *   - 테마는 <html data-theme="..."> 속성으로 반영된다(index.css의 토큰과 연동).
 *   - 초기값: 저장된 값 → 없으면 시스템 선호(prefers-color-scheme).
 * 주요 export: useThemeStore, applyTheme
 * ============================================================================
 */
import { create } from 'zustand';

export type ThemeMode = 'light' | 'dark';
export type Locale = 'ko' | 'en';

const THEME_KEY = 'fac.theme';
const LOCALE_KEY = 'fac.locale';

/** 시스템 다크모드 선호를 읽어 초기 테마를 정한다. */
function initialTheme(): ThemeMode {
  const saved = localStorage.getItem(THEME_KEY) as ThemeMode | null;
  if (saved === 'light' || saved === 'dark') return saved;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/** 저장된 언어를 읽는다. 없으면 한국어. */
function initialLocale(): Locale {
  const saved = localStorage.getItem(LOCALE_KEY) as Locale | null;
  return saved === 'en' ? 'en' : 'ko';
}

/** <html> 요소에 테마 속성을 반영한다. */
export function applyTheme(mode: ThemeMode) {
  document.documentElement.setAttribute('data-theme', mode);
}

interface ThemeState {
  theme: ThemeMode;
  locale: Locale;
  /** 테마를 토글하고 저장/반영한다. */
  toggleTheme: () => void;
  /** 언어를 설정하고 저장한다. (실제 i18n 전환은 호출측에서 처리) */
  setLocale: (locale: Locale) => void;
}

export const useThemeStore = create<ThemeState>((set, get) => ({
  theme: initialTheme(),
  locale: initialLocale(),
  toggleTheme: () => {
    const next: ThemeMode = get().theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem(THEME_KEY, next);
    applyTheme(next);
    set({ theme: next });
  },
  setLocale: (locale) => {
    localStorage.setItem(LOCALE_KEY, locale);
    set({ locale });
  },
}));
