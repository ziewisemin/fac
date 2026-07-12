/**
 * ============================================================================
 * 파일: src/modules/ai-models/assistant/components/ContextScope.tsx
 * 목적: AI 비서 컨텍스트 범위 설정 카드
 * 설명: AI 비서가 답변·작성에 참조할 범위를 설정한다. ①현재 화면 컨텍스트(현재
 *       메뉴·선택 이벤트·설비·카메라·필터·시간 범위) ②추가 참조 범위(최근 30분
 *       동일 구역·24시간 관련 이벤트·Health·RUL·영상·TAG·작업 지시·정비 이력·보고서·
 *       모델 버전·오탐 이력) ③사용자 선택 범위(radio). 범위가 넓을수록 정확도는
 *       오르지만 조회 비용·권한 노출이 커지므로 명시적으로 선택하게 한다.
 * 주요 export: ContextScope
 * ============================================================================
 */
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { useAssistantStore } from '../store';
import { USER_SCOPES } from '../mock';
import { ToggleRow, SubHead, HeadTitle } from './bits';

export function ContextScope() {
  const context = useAssistantStore((s) => s.data.context);
  const toggleContext = useAssistantStore((s) => s.toggleContext);
  const setUserScope = useAssistantStore((s) => s.setUserScope);

  return (
    <Card className="flex flex-col">
      <CardHeader title={<HeadTitle icon="scan-search">컨텍스트 범위</HeadTitle>} />
      <CardBody className="grid gap-4">
        <div>
          <SubHead icon="monitor-play">현재 화면 컨텍스트</SubHead>
          <div className="grid gap-1.5 sm:grid-cols-2">
            {context.current.map((c) => (
              <ToggleRow key={c.id} label={c.label} on={c.on} note={c.note} locked={c.locked} onChange={() => toggleContext('current', c.id)} />
            ))}
          </div>
        </div>

        <div>
          <SubHead icon="layers">추가 참조 범위</SubHead>
          <div className="grid gap-1.5 sm:grid-cols-2">
            {context.reference.map((c) => (
              <ToggleRow key={c.id} label={c.label} on={c.on} note={c.note} locked={c.locked} onChange={() => toggleContext('reference', c.id)} />
            ))}
          </div>
        </div>

        <div>
          <SubHead icon="target">사용자 선택 범위</SubHead>
          <div className="flex flex-wrap gap-1.5">
            {USER_SCOPES.map((s) => {
              const active = context.userScope === s;
              return (
                <button
                  key={s}
                  onClick={() => setUserScope(s)}
                  className={`rounded-lg border px-3 py-2 text-[0.82rem] font-medium transition-colors ${active ? 'border-transparent text-[var(--accent-fg)]' : 'border-[var(--border)] text-[var(--fg-muted)] hover:bg-[var(--surface-2)]'}`}
                  style={active ? { background: 'var(--accent)' } : undefined}
                >
                  {s}
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-[0.72rem] text-[var(--fg-subtle)] break-keep">선택 범위는 사용자의 데이터 접근 권한 안에서만 적용됩니다. 권한 밖 데이터는 참조되지 않습니다.</p>
        </div>
      </CardBody>
    </Card>
  );
}
