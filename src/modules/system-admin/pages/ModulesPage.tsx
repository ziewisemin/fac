/**
 * ============================================================================
 * 파일: src/modules/system-admin/pages/ModulesPage.tsx
 * 목적: 모듈 사용 설정 (플랫폼 관리자)
 * 설명: 전체 모듈을 그룹별 밀집 타일 그리드로 보여주고 클릭으로 on/off 한다.
 *       한 화면에 담기도록 카드/행 나열 대신 컴팩트 타일을 사용한다. 토글 즉시
 *       moduleToggleStore가 갱신되어 좌측 네비게이션에 라이브 반영된다.
 *       ※ 자기 자신(모듈 설정)은 잠금 방지를 위해 끌 수 없다.
 * 주요 export: ModulesPage (default)
 * ============================================================================
 */
import { useTranslation } from 'react-i18next';
import { MODULE_REGISTRY } from '@/core/registry/modules';
import { GROUPS } from '@/core/registry/groups';
import { useModuleToggle } from '@/core/registry/moduleToggleStore';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';

const LOCKED = new Set(['modules']); // 자기 자신은 잠금

export default function ModulesPage() {
  const { t } = useTranslation();
  const enabled = useModuleToggle((s) => s.enabled);
  const toggle = useModuleToggle((s) => s.toggle);

  const isOn = (id: string) => enabled?.[id] ?? true;
  const total = MODULE_REGISTRY.length;
  const active = MODULE_REGISTRY.filter((m) => isOn(m.manifest.id)).length;

  return (
    <div className="grid gap-2">
      {/* 요약 바 */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2">
        <div className="flex items-center gap-2">
          <Icon name="toggle-left" size={16} className="text-[var(--accent)]" />
          <span className="text-[0.8rem] text-[var(--fg-muted)]">타일을 클릭해 켜고 끄면 좌측 메뉴에 즉시 반영됩니다.</span>
        </div>
        <span className="tnum rounded-lg bg-[var(--surface-2)] px-2.5 py-1 text-[0.8rem] font-semibold">사용 <span className="text-[var(--accent)]">{active}</span> / {total}</span>
      </div>

      {/* 그룹별 밀집 타일 그리드 */}
      {GROUPS.map((group) => {
        const items = MODULE_REGISTRY.filter((m) => m.manifest.group === group.id);
        if (items.length === 0) return null;
        const onCount = items.filter((m) => isOn(m.manifest.id)).length;
        return (
          <section key={group.id} className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2">
            <div className="mb-1.5 flex items-center gap-2 px-0.5">
              <span className="text-[0.72rem] font-semibold uppercase tracking-[0.06em] text-[var(--fg-muted)]">{t(group.labelKey, group.fallbackLabel)}</span>
              <span className="tnum text-[0.68rem] text-[var(--fg-subtle)]">{onCount}/{items.length}</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 md:grid-cols-3 xl:grid-cols-4">
              {items.map((mod) => {
                const id = mod.manifest.id;
                const on = isOn(id);
                const locked = LOCKED.has(id);
                return (
                  <button
                    key={id}
                    type="button"
                    disabled={locked}
                    title={t(mod.manifest.labelKey, mod.manifest.fallbackLabel)}
                    onClick={() => toggle(id, !on)}
                    className={cn(
                      'flex items-center gap-2 rounded-lg bg-[var(--surface-2)] py-1.5 pl-2 pr-2.5 text-left transition-colors',
                      locked ? 'cursor-default' : 'hover:bg-[var(--surface-2)]/60',
                    )}
                  >
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-[var(--bg)] text-[var(--fg-muted)]">
                      <Icon name={mod.manifest.icon} size={14} strokeWidth={1.9} />
                    </span>
                    <span className={cn('min-w-0 flex-1 truncate text-[0.82rem] font-medium', !on && !locked && 'text-[var(--fg-muted)]')}>{t(mod.manifest.labelKey, mod.manifest.fallbackLabel)}</span>
                    {locked ? (
                      <Icon name="lock" size={14} className="shrink-0 text-[var(--fg-subtle)]" />
                    ) : (
                      <span className={cn('relative h-[18px] w-8 shrink-0 rounded-full transition-colors', on ? 'bg-[var(--accent)]' : 'bg-[var(--surface-2)]')}>
                        <span className={cn('absolute top-[2px] h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-all', on ? 'left-[16px]' : 'left-[2px]')} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
