/**
 * ============================================================================
 * 파일: src/modules/ai-models/assistant/components/ActionPolicy.tsx
 * 목적: AI 비서 허용 액션 분류 카드
 * 설명: 액션을 4개 승인 등급(자동 실행·사용자 확인 후·관리자 승인 후·실행 금지)으로
 *       묶어 색으로 구분하고 각 액션의 허용 여부를 토글한다. 실행 금지 등급은
 *       토글할 수 없다. 허용 액션 수·승인 필요 액션 수는 KPI와 연동된다. 부작용이
 *       클수록 상위 등급(확인·승인)으로 배치하는 것이 원칙이다.
 * 주요 export: ActionPolicy
 * ============================================================================
 */
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { Icon } from '@/shared/ui/Icon';
import { StatusPill } from '@/shared/ui/StatusPill';
import { Toggle } from '@/shared/ui/Toggle';
import { useAssistantStore } from '../store';
import { ACTION_TIER, type ActionTier } from '../mock';
import { HeadTitle } from './bits';

const ORDER: ActionTier[] = ['자동 실행', '사용자 확인 후', '관리자 승인 후', '실행 금지'];

export function ActionPolicy() {
  const actions = useAssistantStore((s) => s.data.actions);
  const toggleAction = useAssistantStore((s) => s.toggleAction);

  return (
    <Card className="flex flex-col">
      <CardHeader
        title={<HeadTitle icon="list-checks">허용 액션 분류</HeadTitle>}
        actions={<span className="tnum rounded-md bg-[var(--surface-2)] px-1.5 py-0.5 text-[0.74rem] font-semibold text-[var(--fg-muted)]">허용 {actions.filter((a) => a.allowed).length} / 전체 {actions.length}</span>}
      />
      <CardBody className="grid gap-3">
        {ORDER.map((tier) => {
          const list = actions.filter((a) => a.tier === tier);
          const meta = ACTION_TIER[tier];
          const forbidden = tier === '실행 금지';
          return (
            <div key={tier} className="rounded-xl border border-[var(--border)] p-3" style={{ borderColor: `color-mix(in srgb, var(--${meta.tone}) 30%, var(--border))` }}>
              <div className="mb-2 flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[0.74rem] font-semibold" style={{ background: `var(--${meta.tone}-soft)`, color: `var(--${meta.tone})` }}>
                  <Icon name={meta.icon} size={13} />{meta.label}
                </span>
                <span className="text-[0.72rem] text-[var(--fg-subtle)] break-keep">{meta.desc}</span>
              </div>
              <div className="grid gap-1.5 sm:grid-cols-2">
                {list.map((a) => (
                  <div key={a.id} className="flex items-center justify-between gap-3 rounded-lg bg-[var(--surface-2)] px-3 py-2">
                    <div className="min-w-0">
                      <div className="text-[0.84rem] font-medium break-keep">{a.name}</div>
                      <div className="mt-0.5 text-[0.72rem] text-[var(--fg-subtle)] break-keep">{a.desc}</div>
                    </div>
                    {forbidden ? (
                      <StatusPill tone="red">금지</StatusPill>
                    ) : (
                      <Toggle checked={a.allowed} label={a.name} onChange={() => toggleAction(a.id)} />
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </CardBody>
    </Card>
  );
}
