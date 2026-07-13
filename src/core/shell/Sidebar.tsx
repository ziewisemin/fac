/**
 * ============================================================================
 * 파일: src/core/shell/Sidebar.tsx
 * 목적: 좌측 네비게이션 (Minimal Pro — 그룹 > 모듈)
 * 설명: 활성 모듈을 그룹별로 묶어 표시한다. 각 항목은 navStore.navigate로
 *       이동하며(버튼), currentId로 활성 상태를 표시한다. (react-router 미사용)
 * 주요 export: Sidebar
 * ============================================================================
 */
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ModuleDefinition } from '@/core/registry/types';
import type { Branding } from '@/core/config/types';
import { GROUPS } from '@/core/registry/groups';
import { useNavStore } from '@/core/router/navStore';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';

interface SidebarProps {
  modules: ModuleDefinition[];
  branding: Branding;
  currentId?: string;
}

const COLLAPSE_KEY = 'fac.sidebar.collapsed';
function loadCollapsed(): Set<string> {
  try { const s = localStorage.getItem(COLLAPSE_KEY); if (s) return new Set(JSON.parse(s) as string[]); } catch { /* ignore */ }
  return new Set();
}

export function Sidebar({ modules, branding, currentId }: SidebarProps) {
  const { t } = useTranslation();
  const navigate = useNavStore((s) => s.navigate);
  const [collapsed, setCollapsed] = useState<Set<string>>(loadCollapsed);

  const toggleGroup = (id: string) => setCollapsed((prev) => {
    const next = new Set(prev);
    next.has(id) ? next.delete(id) : next.add(id);
    try { localStorage.setItem(COLLAPSE_KEY, JSON.stringify([...next])); } catch { /* ignore */ }
    return next;
  });

  return (
    <aside className="flex h-full w-[240px] flex-col border-r border-[var(--border)] bg-[var(--sidebar)]">
      {/* 브랜딩 로고 — 액센트 마크 */}
      <div className="flex h-14 items-center gap-2.5 px-4">
        <span
          className="grid h-7 w-7 place-items-center rounded-lg text-[0.72rem] font-bold text-[var(--accent-fg)] shadow-[var(--shadow-sm)]"
          style={{ background: 'linear-gradient(135deg, var(--accent-hover), var(--accent))' }}
        >
          {branding.logoText}
        </span>
        <span className="truncate text-[0.9rem] font-semibold tracking-tight">
          {branding.appName}
        </span>
      </div>

      {/* 그룹별 모듈 네비게이션 */}
      <nav className="flex flex-1 flex-col gap-5 overflow-y-auto px-2.5 pb-4 pt-1">
        {GROUPS.map((group) => {
          const items = modules.filter((mod) => mod.manifest.group === group.id);
          if (items.length === 0) return null;
          const isCollapsed = collapsed.has(group.id);
          return (
            <div key={group.id} className="flex flex-col gap-0.5">
              <button
                type="button"
                onClick={() => toggleGroup(group.id)}
                className="mb-1 flex items-center justify-between rounded-md px-2.5 py-1 text-[0.68rem] font-semibold uppercase tracking-[0.07em] text-[var(--fg-subtle)] transition-colors hover:text-[var(--fg-muted)]"
              >
                <span className="truncate">{t(group.labelKey, group.fallbackLabel)}</span>
                <Icon name="chevron-down" size={13} className={cn('shrink-0 transition-transform', isCollapsed && '-rotate-90')} />
              </button>
              {!isCollapsed && items.map((mod) => {
                const active = mod.manifest.id === currentId;
                return (
                  <button
                    key={mod.manifest.id}
                    type="button"
                    onClick={() => navigate(mod.manifest.id)}
                    className={cn(
                      'group relative flex h-[36px] items-center gap-2.5 rounded-lg px-2.5 text-left text-[0.85rem] transition-colors',
                      active
                        ? 'bg-[var(--accent-soft)] font-medium text-[var(--accent)]'
                        : 'text-[var(--fg-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--fg)]',
                    )}
                  >
                    {/* 활성 좌측 액센트 바 */}
                    {active ? (
                      <span className="absolute left-0 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-full bg-[var(--accent)]" />
                    ) : null}
                    <Icon name={mod.manifest.icon} size={16} strokeWidth={1.75} />
                    <span className="truncate">
                      {t(mod.manifest.labelKey, mod.manifest.fallbackLabel)}
                    </span>
                  </button>
                );
              })}
            </div>
          );
        })}
      </nav>
    </aside>
  );
}
