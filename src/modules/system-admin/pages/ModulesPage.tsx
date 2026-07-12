/**
 * ============================================================================
 * 파일: src/modules/system-admin/pages/ModulesPage.tsx
 * 목적: 모듈 on/off (시스템 관리자)
 * 설명: 전체 모듈을 그룹별로 나열하고 토글한다. 토글 즉시 moduleToggleStore가
 *       갱신되어 좌측 네비게이션에 라이브로 반영된다. (계약/라이선스 개념 없음)
 *       ※ 자기 자신(모듈 관리)은 잠금 방지를 위해 끌 수 없다.
 * 주요 export: ModulesPage (default)
 * ============================================================================
 */
import { useTranslation } from 'react-i18next';
import { MODULE_REGISTRY } from '@/core/registry/modules';
import { GROUPS } from '@/core/registry/groups';
import { useModuleToggle } from '@/core/registry/moduleToggleStore';
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { Toggle } from '@/shared/ui/Toggle';
import { Icon } from '@/shared/ui/Icon';

export default function ModulesPage() {
  const { t } = useTranslation();
  const enabled = useModuleToggle((s) => s.enabled);
  const toggle = useModuleToggle((s) => s.toggle);

  return (
    <div className="grid gap-4">
      {GROUPS.map((group) => {
        const items = MODULE_REGISTRY.filter((m) => m.manifest.group === group.id);
        if (items.length === 0) return null;
        return (
          <Card key={group.id}>
            <CardHeader title={t(group.labelKey, group.fallbackLabel)} />
            <CardBody className="p-0">
              <ul>
                {items.map((mod) => {
                  const id = mod.manifest.id;
                  const on = enabled?.[id] ?? true;
                  const locked = id === 'modules'; // 자기 자신은 잠금
                  return (
                    <li
                      key={id}
                      className="flex items-center justify-between gap-3 border-b border-[var(--border)] px-4 py-3 last:border-0"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="grid h-8 w-8 place-items-center rounded-lg bg-[var(--surface-2)] text-[var(--fg-muted)]">
                          <Icon name={mod.manifest.icon} size={16} strokeWidth={1.75} />
                        </span>
                        <span className="text-[0.88rem] font-medium">
                          {t(mod.manifest.labelKey, mod.manifest.fallbackLabel)}
                        </span>
                      </div>
                      {locked ? (
                        <span className="text-[0.72rem] text-[var(--fg-subtle)]">잠금</span>
                      ) : (
                        <Toggle checked={on} label={id} onChange={(next) => toggle(id, next)} />
                      )}
                    </li>
                  );
                })}
              </ul>
            </CardBody>
          </Card>
        );
      })}
    </div>
  );
}
