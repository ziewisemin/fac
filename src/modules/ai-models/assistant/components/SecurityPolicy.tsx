/**
 * ============================================================================
 * 파일: src/modules/ai-models/assistant/components/SecurityPolicy.tsx
 * 목적: AI 비서 보안·가드레일 정책 카드
 * 설명: 프롬프트 인젝션 방어·외부 문서 명령 무시·권한 범위 밖 조회 차단·감사 로그
 *       삭제 차단·고위험 액션 이중 확인 등 안전 정책 토글(핵심 항목은 잠금)과, 분당
 *       요청 제한·일 토큰/비용 예산·세션 타임아웃 같은 한도를 설정한다. 잠긴 가드레일은
 *       항상 켜져 있어 끌 수 없다. (실제 연결 시 게이트웨이·정책 엔진으로 전달)
 * 주요 export: SecurityPolicy
 * ============================================================================
 */
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { Icon } from '@/shared/ui/Icon';
import { useAssistantStore } from '../store';
import { ToggleRow, HeadTitle, SubHead } from './bits';

function LimitField({ label, value, unit, step = 1, min = 0, onChange }: { label: string; value: number; unit: string; step?: number; min?: number; onChange: (v: number) => void }) {
  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2.5">
      <div className="text-[0.72rem] text-[var(--fg-subtle)] break-keep">{label}</div>
      <div className="mt-1 flex items-center gap-2">
        <button onClick={() => onChange(Math.max(min, value - step))} className="grid h-7 w-7 place-items-center rounded-md border border-[var(--border)] hover:bg-[var(--surface-2)]" aria-label="감소"><Icon name="minus" size={13} /></button>
        <div className="flex-1 text-center">
          <span className="tnum text-[1rem] font-bold">{value.toLocaleString('en-US')}</span>
          <span className="ml-0.5 text-[0.7rem] text-[var(--fg-muted)]">{unit}</span>
        </div>
        <button onClick={() => onChange(value + step)} className="grid h-7 w-7 place-items-center rounded-md border border-[var(--border)] hover:bg-[var(--surface-2)]" aria-label="증가"><Icon name="plus" size={13} /></button>
      </div>
    </div>
  );
}

export function SecurityPolicy() {
  const security = useAssistantStore((s) => s.data.security);
  const toggleGuardrail = useAssistantStore((s) => s.toggleGuardrail);
  const setLimit = useAssistantStore((s) => s.setSecurityLimit);

  const lockedCount = security.guardrails.filter((g) => g.locked).length;

  return (
    <Card className="flex flex-col">
      <CardHeader
        title={<HeadTitle icon="shield">보안·가드레일 정책</HeadTitle>}
        actions={<span className="tnum text-[0.72rem] text-[var(--fg-subtle)]">필수 {lockedCount} 잠김</span>}
      />
      <CardBody className="grid gap-3">
        <p className="flex items-center gap-1.5 text-[0.74rem] text-[var(--fg-subtle)] break-keep">
          <Icon name="info" size={13} />핵심 안전 가드레일은 항상 켜져 잠깁니다. 위반 요청은 차단되고 감사 로그에 기록됩니다.
        </p>

        <div>
          <SubHead icon="shield-check">가드레일</SubHead>
          <div className="grid gap-1.5 sm:grid-cols-2">
            {security.guardrails.map((g) => (
              <ToggleRow key={g.id} label={g.label} on={g.on} note={g.note} locked={g.locked} onChange={() => toggleGuardrail(g.id)} />
            ))}
          </div>
        </div>

        <div>
          <SubHead icon="gauge">한도·예산</SubHead>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <LimitField label="분당 요청 제한" value={security.rateLimitPerMin} unit="회/분" step={5} min={5} onChange={(v) => setLimit('rateLimitPerMin', v)} />
            <LimitField label="일 토큰 예산" value={security.dailyTokenBudget} unit="K" step={100} min={100} onChange={(v) => setLimit('dailyTokenBudget', v)} />
            <LimitField label="일 비용 예산" value={security.dailyCostBudget} unit="원" step={5000} min={0} onChange={(v) => setLimit('dailyCostBudget', v)} />
            <LimitField label="세션 타임아웃" value={security.sessionTimeoutMin} unit="분" step={5} min={5} onChange={(v) => setLimit('sessionTimeoutMin', v)} />
          </div>
        </div>
      </CardBody>
    </Card>
  );
}
