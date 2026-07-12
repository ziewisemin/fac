/**
 * ============================================================================
 * 파일: src/modules/ai-models/assistant/components/TestConsole.tsx
 * 목적: AI 비서 테스트 콘솔 카드
 * 설명: 사용자 역할·현재 화면·Mock 이벤트·자연어 명령을 입력해 AI 비서 응답을
 *       결정적으로 시뮬레이션한다. 결과는 사용된 도구·참조 데이터·구조화된 응답
 *       (현재 확인된 사실 / AI 판단 / 근거 / 추가 확인 필요 / 권장 조치)·실행 예정
 *       액션(등급·승인 필요)·권한 차단 결과·응답 시간·오류로 나뉜다. AI 비서는
 *       원인 후보를 확정 원인으로 단정하지 않는다. LLM 끊김·권한 부족 시나리오도
 *       반영한다.
 * 주요 export: TestConsole
 * ============================================================================
 */
import { useState } from 'react';
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { Icon } from '@/shared/ui/Icon';
import { StatusPill } from '@/shared/ui/StatusPill';
import { useAssistantStore } from '../store';
import { TEST_COMMANDS, type TestResult } from '../mock';
import { TierPill, HeadTitle } from './bits';

const SCREENS = ['예지보전', '품질검사', '안전 관리', '환경 관리', '자원순환', '이벤트 인박스', '작업지시 관리', '모델 버전 관리'];
const EVENTS = ['(선택 없음)', 'EVT-5102 · PVC 기준 초과', 'EVT-5090 · 밸브 개도율 편차', 'EVT-4881 · 배터리 감지', 'EVT-4720 · 로봇 미선별 증가'];

interface RunState { result: TestResult; blocked?: string; error?: string }

function Sel({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (v: string) => void }) {
  return (
    <label className="grid gap-1">
      <span className="text-[0.74rem] font-medium text-[var(--fg-muted)]">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2 text-[0.82rem] outline-none focus:border-[var(--border-strong)]"
      >
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </label>
  );
}

function AnswerBlock({ icon, title, items, tone }: { icon: string; title: string; items: string[]; tone: string }) {
  if (!items.length) return null;
  return (
    <div>
      <div className="mb-1 flex items-center gap-1.5 text-[0.78rem] font-semibold" style={{ color: `var(--${tone})` }}>
        <Icon name={icon} size={13} />{title}
      </div>
      <ul className="grid gap-0.5 pl-1">
        {items.map((t, i) => <li key={i} className="flex gap-1.5 text-[0.82rem] break-keep"><span className="text-[var(--fg-subtle)]">·</span>{t}</li>)}
      </ul>
    </div>
  );
}

export function TestConsole() {
  const roles = useAssistantStore((s) => s.data.roles);
  const status = useAssistantStore((s) => s.data.status);
  const [role, setRole] = useState(roles[1]?.name ?? '관제자');
  const [screen, setScreen] = useState('예지보전');
  const [event, setEvent] = useState(EVENTS[1]);
  const [command, setCommand] = useState('');
  const [run, setRun] = useState<RunState | null>(null);

  const doRun = (cmd: string) => {
    const q = cmd.trim();
    if (!q) return;
    const match = TEST_COMMANDS.find((c) => c.q === q) ?? TEST_COMMANDS.find((c) => q.includes(c.q.slice(0, 6)) || c.q.includes(q));
    const base: TestResult = match ? match.result : {
      tools: ['이벤트 조회'],
      refData: [`현재 화면(${screen})`, event !== EVENTS[0] ? event : '컨텍스트'],
      answer: {
        facts: ['요청과 관련한 데이터를 조회했습니다.'],
        judgment: '조회 결과를 근거와 함께 요약했습니다. (추정은 사실과 구분해 표시)',
        evidence: ['현재 화면 컨텍스트'],
        needCheck: ['필요 시 현장 확인'],
        recommend: '근거를 확인한 뒤 후속 조치를 진행하세요.',
      },
      responseMs: 1100, model: 'assistant-ops v1.4', confidence: 74,
    };

    // 시나리오/역할 게이팅
    let error: string | undefined;
    let blocked: string | undefined = base.blocked;
    if (status.llm === '끊김') {
      error = 'LLM 연결이 끊겨 응답할 수 없습니다. 잠시 후 다시 시도하세요.';
    } else if (status.toolBackend === '끊김') {
      error = '백엔드 도구 연결이 끊겨 조회·실행을 수행할 수 없습니다.';
    } else if (!blocked && role === '일반 조회 사용자' && base.action && base.action.tier !== '자동 실행') {
      blocked = `권한 부족: '${role}'은 '${base.action.name}' 액션을 실행할 수 없습니다.`;
    }

    setRun({ result: base, blocked, error });
  };

  return (
    <Card className="flex flex-col">
      <CardHeader title={<HeadTitle icon="flask-conical">테스트 콘솔</HeadTitle>} actions={<span className="text-[0.72rem] text-[var(--fg-subtle)]">설정을 실제 대화 전에 검증</span>} />
      <CardBody className="grid gap-3">
        <div className="grid gap-2 sm:grid-cols-3">
          <Sel label="사용자 역할" value={role} options={roles.map((r) => r.name)} onChange={setRole} />
          <Sel label="현재 화면" value={screen} options={SCREENS} onChange={setScreen} />
          <Sel label="Mock 이벤트" value={event} options={EVENTS} onChange={setEvent} />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {TEST_COMMANDS.slice(0, 5).map((c) => (
            <button key={c.q} onClick={() => { setCommand(c.q); doRun(c.q); }} className="rounded-full border border-[var(--border)] px-2.5 py-1 text-[0.74rem] font-medium text-[var(--fg-muted)] hover:bg-[var(--surface-2)] break-keep">
              {c.q}
            </button>
          ))}
        </div>

        <div className="flex gap-2">
          <input
            value={command}
            onChange={(e) => setCommand(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && doRun(command)}
            placeholder="자연어 명령을 입력하세요 (예: 예지 보전에서 지금 가장 위험한 설비 알려줘)"
            className="min-w-0 flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[0.84rem] outline-none focus:border-[var(--border-strong)]"
          />
          <button onClick={() => doRun(command)} className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 text-[0.84rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>
            <Icon name="play" size={14} />실행
          </button>
        </div>

        {run ? (
          <div className="grid gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3.5">
            {run.error ? (
              <div className="flex items-center gap-2 rounded-lg bg-[var(--red-soft)] px-3 py-2.5 text-[0.84rem] font-medium text-[var(--red)] break-keep">
                <Icon name="alert-triangle" size={15} />{run.error}
              </div>
            ) : (
              <>
                {/* 사용된 도구 · 참조 데이터 */}
                <div className="grid gap-2 sm:grid-cols-2">
                  <div>
                    <div className="mb-1 text-[0.74rem] font-semibold text-[var(--fg-muted)]">사용된 도구</div>
                    <div className="flex flex-wrap gap-1">
                      {run.result.tools.length ? run.result.tools.map((t) => <span key={t} className="rounded-md bg-[var(--surface)] px-1.5 py-0.5 text-[0.72rem] font-medium text-[var(--fg-muted)] break-keep">{t}</span>) : <span className="text-[0.78rem] text-[var(--fg-subtle)]">없음</span>}
                    </div>
                  </div>
                  <div>
                    <div className="mb-1 text-[0.74rem] font-semibold text-[var(--fg-muted)]">참조 데이터</div>
                    <div className="flex flex-wrap gap-1">
                      {run.result.refData.map((t) => <span key={t} className="rounded-md bg-[var(--surface)] px-1.5 py-0.5 text-[0.72rem] font-medium text-[var(--fg-muted)] break-keep">{t}</span>)}
                    </div>
                  </div>
                </div>

                {/* AI 응답 (구조화) */}
                <div className="grid gap-2.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3">
                  <AnswerBlock icon="check-circle" title="현재 확인된 사실" items={run.result.answer.facts} tone="green" />
                  <div>
                    <div className="mb-1 flex items-center gap-1.5 text-[0.78rem] font-semibold text-[var(--blue)]"><Icon name="brain-circuit" size={13} />AI 판단 (추정)</div>
                    <p className="pl-1 text-[0.82rem] break-keep">{run.result.answer.judgment}</p>
                  </div>
                  <AnswerBlock icon="scroll-text" title="근거" items={run.result.answer.evidence} tone="violet" />
                  <AnswerBlock icon="search" title="추가 확인 필요" items={run.result.answer.needCheck} tone="amber" />
                  <div>
                    <div className="mb-1 flex items-center gap-1.5 text-[0.78rem] font-semibold text-[var(--accent)]"><Icon name="flag" size={13} />권장 조치</div>
                    <p className="pl-1 text-[0.82rem] break-keep">{run.result.answer.recommend}</p>
                  </div>
                </div>

                {/* 실행 예정 액션 */}
                {run.result.action ? (
                  <div className="flex flex-wrap items-center gap-2 rounded-lg bg-[var(--surface)] px-3 py-2 text-[0.8rem]">
                    <Icon name="rocket" size={14} className="text-[var(--fg-muted)]" />
                    <span className="font-medium break-keep">실행 예정: {run.result.action.name}</span>
                    <TierPill tier={run.result.action.tier} />
                    {run.result.action.tier !== '자동 실행' ? <span className="text-[0.74rem] text-[var(--amber)]">· {run.result.action.tier === '관리자 승인 후' ? '승인 필요' : '사용자 확인 필요'}</span> : null}
                  </div>
                ) : null}

                {/* 권한 차단 */}
                {run.blocked ? (
                  <div className="flex items-center gap-2 rounded-lg bg-[var(--red-soft)] px-3 py-2.5 text-[0.82rem] font-medium text-[var(--red)] break-keep">
                    <Icon name="shield-off" size={15} />{run.blocked}
                  </div>
                ) : null}

                {/* 메타 */}
                <div className="flex flex-wrap items-center gap-2 text-[0.72rem] text-[var(--fg-subtle)]">
                  <StatusPill tone="neutral">{run.result.model}</StatusPill>
                  <span className="tnum">확신도 {run.result.confidence}%</span>
                  <span className="tnum">· 응답 {run.result.responseMs}ms</span>
                  <span className="break-keep">· 원인 후보는 확정 원인이 아니며 현장 확인이 필요합니다.</span>
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-[var(--border)] py-8 text-center text-[0.82rem] text-[var(--fg-muted)]">
            역할·화면·명령을 선택하고 실행하면 AI 비서 응답을 미리 볼 수 있습니다.
          </div>
        )}
      </CardBody>
    </Card>
  );
}
