/**
 * ============================================================================
 * 파일: src/modules/ai-models/assistant/components/ToolConfig.tsx
 * 목적: AI 비서 업무 도구 연결 설정 카드
 * 설명: 조회·화면·작성·실행·금지 5개 분류로 도구를 묶어 각 도구의 사용 여부를
 *       토글한다. 금지 도구(DCS·PLC 제어·밸브 개폐·설비 시작정지·모델 무승인 배포·
 *       롤백·격리·출하 보류·방송·권한 변경·감사 로그 삭제)는 항상 잠겨 있어 켤 수
 *       없다. 미연결 도구는 연결 상태를 함께 표시한다. 사용 도구 수는 KPI
 *       "연결된 업무 도구"와 연동된다.
 * 주요 export: ToolConfig
 * ============================================================================
 */
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { Icon } from '@/shared/ui/Icon';
import { StatusPill } from '@/shared/ui/StatusPill';
import { Toggle } from '@/shared/ui/Toggle';
import { useAssistantStore } from '../store';
import { TOOL_CATEGORY, type ToolCategory, type Tool } from '../mock';
import { HeadTitle } from './bits';

const ORDER: ToolCategory[] = ['조회', '화면', '작성', '실행', '금지'];

function ToolItem({ t, onToggle }: { t: Tool; onToggle: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5">
      <div className="min-w-0">
        <div className="flex items-center gap-1.5 text-[0.84rem] font-medium break-keep">
          {t.name}
          {t.locked ? <Icon name="lock" size={12} className="text-[var(--fg-subtle)]" /> : null}
          {!t.connected && !t.locked ? <StatusPill tone="amber">미연결</StatusPill> : null}
        </div>
        <div className="mt-0.5 text-[0.72rem] text-[var(--fg-subtle)] break-keep">{t.desc}</div>
      </div>
      {t.locked ? (
        <StatusPill tone="red">잠김</StatusPill>
      ) : (
        <Toggle checked={t.enabled} label={t.name} onChange={onToggle} />
      )}
    </div>
  );
}

export function ToolConfig() {
  const tools = useAssistantStore((s) => s.data.tools);
  const toggleTool = useAssistantStore((s) => s.toggleTool);

  return (
    <Card className="flex flex-col">
      <CardHeader
        title={<HeadTitle icon="wrench">도구 연결</HeadTitle>}
        actions={<span className="tnum rounded-md bg-[var(--surface-2)] px-1.5 py-0.5 text-[0.74rem] font-semibold text-[var(--fg-muted)]">사용 {tools.filter((t) => t.enabled).length} / 전체 {tools.length}</span>}
      />
      <CardBody className="grid gap-4">
        {ORDER.map((cat) => {
          const list = tools.filter((t) => t.category === cat);
          const meta = TOOL_CATEGORY[cat];
          return (
            <div key={cat}>
              <div className="mb-2 flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[0.74rem] font-semibold" style={{ background: `var(--${meta.tone}-soft)`, color: `var(--${meta.tone})` }}>
                  <Icon name={meta.icon} size={13} />{meta.label}
                </span>
                <span className="text-[0.72rem] text-[var(--fg-subtle)] break-keep">{meta.desc}</span>
              </div>
              <div className="grid gap-1.5 sm:grid-cols-2">
                {list.map((t) => <ToolItem key={t.id} t={t} onToggle={() => toggleTool(t.id)} />)}
              </div>
            </div>
          );
        })}
      </CardBody>
    </Card>
  );
}
