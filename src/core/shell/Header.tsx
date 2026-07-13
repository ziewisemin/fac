/**
 * ============================================================================
 * 파일: src/core/shell/Header.tsx
 * 목적: 상단 헤더 (Premium · 그룹 정돈)
 * 설명:
 *   - 좌측: 현장 컨텍스트(공장/라인/교대)를 하나의 보더 pill로 묶고, 3-평면
 *     세그먼트 컨트롤을 그 옆에 둔다. → 흩어짐 없이 그룹으로 정돈.
 *   - 우측: 검색 → 아이콘 그룹(언어/테마/알림) → 구분선 → 계정 순으로 정렬.
 * 주요 export: Header
 * ============================================================================
 */
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { CurrentUser } from '@/core/auth/useAuth';
import { useThemeStore } from '@/core/theme/themeStore';
import { useUiStore } from '@/core/shell/uiStore';
import { useSessionStore } from '@/core/auth/sessionStore';
import { useAssistantStore } from '@/modules/ai-models/assistant/store';
import { useInboxStore } from '@/modules/command-center/event-inbox/store';
import { useNavStore } from '@/core/router/navStore';
import type { Plane } from '@/core/registry/types';
import i18n from '@/core/i18n';
import { Icon } from '@/shared/ui/Icon';
import { IconButton } from '@/shared/ui/IconButton';
import { cn } from '@/shared/utils/cn';

/** 평면 스위치 항목 */
const PLANES: { id: Plane; icon: string }[] = [
  { id: 'operate', icon: 'monitor-play' },
  { id: 'analyze', icon: 'activity' },
  { id: 'configure', icon: 'sliders-horizontal' },
];

export function Header({ user }: { user: CurrentUser }) {
  const { t } = useTranslation();
  const { theme, locale, toggleTheme, setLocale } = useThemeStore();
  const { plane, setPlane, plant, line, shift, setContext } = useUiStore();
  const openChat = useAssistantStore((s) => s.openChat);
  const logout = useSessionStore((s) => s.logout);
  const resetInboxFilters = useInboxStore((s) => s.resetFilters);
  const setInboxFilters = useInboxStore((s) => s.setFilters);
  const navigate = useNavStore((s) => s.navigate);
  const [query, setQuery] = useState('');

  /** 언어 토글 + i18n 즉시 반영 */
  const toggleLocale = () => {
    const next = locale === 'ko' ? 'en' : 'ko';
    setLocale(next);
    void i18n.changeLanguage(next);
  };

  /** 검색 실행 — 이벤트 인박스로 이동해 검색어로 필터한다. */
  const onSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const term = query.trim();
    if (!term) return;
    resetInboxFilters();
    setInboxFilters({ query: term });
    navigate('event-inbox');
    setQuery('');
  };

  return (
    <header className="flex h-14 items-center gap-3 border-b border-[var(--border)] bg-[var(--bg)] px-4">
      {/* ── 좌측: 컨텍스트 pill + 평면 스위치 ── */}
      <div className="hidden items-center gap-2 lg:flex">
        {/* 현장 컨텍스트 (하나의 보더 pill, 내부 구분선) */}
        <div className="flex h-9 items-center divide-x divide-[var(--border)] overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)]">
          <ScopeSelect
            value={plant}
            options={['구지 3공장', '천안 성거공장', '울산 자원순환센터']}
            onChange={(v) => setContext({ plant: v })}
          />
          <ScopeSelect
            value={line}
            options={['전체 라인', '소성 RHK-2', '분쇄·분급 A', '포장·출하 B']}
            onChange={(v) => setContext({ line: v })}
          />
          <ScopeSelect
            value={shift}
            options={['주간 A조', '야간 B조', '정비조']}
            onChange={(v) => setContext({ shift: v })}
          />
        </div>
      </div>

      {/* 평면 세그먼트 컨트롤 */}
      <div className="flex rounded-lg bg-[var(--surface-2)] p-0.5">
        {PLANES.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setPlane(p.id)}
            className={cn(
              'inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[0.8rem] font-medium transition-colors',
              plane === p.id
                ? 'bg-[var(--surface)] text-[var(--fg)] shadow-[var(--shadow-sm)]'
                : 'text-[var(--fg-muted)] hover:text-[var(--fg)]',
            )}
          >
            <Icon name={p.icon} size={15} strokeWidth={1.75} />
            {t(`plane.${p.id}`)}
          </button>
        ))}
      </div>

      {/* ── 우측 ── */}
      <div className="ml-auto flex items-center gap-2">
        {/* 검색 — 제출 시 이벤트 인박스로 이동해 검색어로 필터 */}
        <form
          onSubmit={onSearch}
          className="hidden h-9 items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[var(--fg-muted)] transition-colors focus-within:border-[var(--border-strong)] xl:flex"
        >
          <button
            type="submit"
            aria-label={t('header.search', '검색')}
            className="hdr-search grid place-items-center rounded text-[var(--fg-muted)] transition-colors hover:text-[var(--fg)]"
          >
            <Icon name="search" size={15} strokeWidth={1.75} />
          </button>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="hdr-search w-44 bg-transparent text-[0.82rem] text-[var(--fg)] placeholder:text-[var(--fg-subtle)]"
            placeholder={t('header.searchPlaceholder')}
          />
          <kbd className="rounded border border-[var(--border)] bg-[var(--surface-2)] px-1 text-[0.62rem] font-medium text-[var(--fg-subtle)]">
            ⌘K
          </kbd>
        </form>

        {/* AI 비서 열기 — 어느 화면에서나 전역 드로어를 연다 */}
        <AiAssistantButton onClick={openChat} label={t('header.aiAssistant', 'AI 비서')} />

        {/* 아이콘 그룹 (언어/테마/알림) */}
        <div className="flex items-center">
          <IconButton label={t('header.language')} onClick={toggleLocale} className="w-auto px-2 text-[0.76rem] font-semibold">
            {locale.toUpperCase()}
          </IconButton>
          <IconButton label={t('header.theme')} onClick={toggleTheme}>
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={17} strokeWidth={1.75} />
          </IconButton>
          <IconButton label={t('header.notifications')} className="relative">
            <Icon name="bell" size={17} strokeWidth={1.75} />
            <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[var(--red)] ring-2 ring-[var(--bg)]" />
          </IconButton>
        </div>

        {/* 구분선 */}
        <div className="h-6 w-px bg-[var(--border)]" />

        {/* 계정 */}
        <button
          type="button"
          className="flex items-center gap-2 rounded-lg py-1 pl-1 pr-1.5 transition-colors hover:bg-[var(--surface-2)]"
        >
          <span className="grid h-7 w-7 place-items-center rounded-full border border-[var(--border)] bg-[var(--surface-2)] text-[0.72rem] font-semibold">
            {user.name.slice(0, 1)}
          </span>
          <span className="hidden text-left leading-tight md:block">
            <span className="block text-[0.8rem] font-medium">{user.name}</span>
            <span className="block text-[0.66rem] text-[var(--fg-subtle)]">{user.roleLabel}</span>
          </span>
          <Icon name="chevron-down" size={15} className="hidden text-[var(--fg-subtle)] md:block" />
        </button>

        {/* 로그아웃 */}
        <IconButton label="로그아웃" onClick={logout}>
          <Icon name="log-out" size={17} strokeWidth={1.75} />
        </IconButton>
      </div>
    </header>
  );
}

/**
 * AI 비서 버튼 — 헤더에 상시 노출되는 premium CTA.
 *   - 에메랄드 그라디언트 + 부드러운 글로우, hover 시 살짝 떠오른다.
 *   - sparkles 아이콘은 hover에서 회전·확대되고, 우상단 라이브 도트가 미세하게 점멸한다.
 *   - 클릭하면 전역 AI 비서 드로어가 열린다(현재 화면 어디서나).
 */
function AiAssistantButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="group relative inline-flex h-9 items-center gap-1.5 rounded-lg pl-2.5 pr-3 text-[0.8rem] font-semibold text-[var(--accent-fg)] transition-all duration-200 hover:-translate-y-px focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg)]"
      style={{
        background:
          'linear-gradient(135deg, color-mix(in oklab, var(--accent) 88%, white) 0%, var(--accent) 45%, color-mix(in oklab, var(--accent) 82%, black) 100%)',
        boxShadow: '0 2px 12px -3px color-mix(in oklab, var(--accent) 65%, transparent)',
      }}
    >
      <Icon
        name="sparkles"
        size={15}
        strokeWidth={2}
        className="transition-transform duration-300 group-hover:rotate-12 group-hover:scale-110"
      />
      <span className="hidden md:inline">{label}</span>
      {/* 라이브 도트 */}
      <span className="absolute -right-0.5 -top-0.5 flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white/70" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-white ring-2 ring-[var(--bg)]" />
      </span>
    </button>
  );
}

/**
 * 컨텍스트 스코프 셀렉트 — 네이티브 화살표를 숨기고 일관된 chevron을 붙인다.
 * 보더 pill 내부에 divide-x로 구분되어 하나의 그룹으로 보인다.
 */
function ScopeSelect({
  value,
  options,
  onChange,
}: {
  value: string;
  options: string[];
  onChange: (v: string) => void;
}) {
  return (
    <div className="relative flex h-full items-center">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-full cursor-pointer appearance-none bg-transparent pl-2.5 pr-7 text-[0.82rem] font-medium text-[var(--fg)] transition-colors hover:bg-[var(--surface-2)] focus:outline-none"
      >
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
      <Icon
        name="chevron-down"
        size={14}
        className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[var(--fg-subtle)]"
      />
    </div>
  );
}
