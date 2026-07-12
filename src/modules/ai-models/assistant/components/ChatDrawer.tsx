/**
 * ============================================================================
 * 파일: src/modules/ai-models/assistant/components/ChatDrawer.tsx
 * 목적: AI 비서 대화형 우측 드로어 (1차 — 이 페이지 자체 내장)
 * 설명: 현재 화면 컨텍스트 chip과 컨텍스트 포함 토글, 자연어 입력창, 추천 질문
 *       버튼, 메시지 목록을 제공한다. 답변에는 근거·출처·모델버전·확신도 badge와
 *       제안 액션·화면 이동 버튼이 붙는다. 부작용이 있는 액션 전에는 실행 확인
 *       카드(요청/AI 해석/대상/영향 범위/변경 사항/승인 필요/실행·취소)가 표시되고,
 *       실행 시 토스트로 알린다. 화면 이동 버튼은 navStore.navigate()를 호출한다.
 *       ※ 전역 쉘 통합(어디서나 열기)은 2차이며 여기서는 페이지 내장으로 시연한다.
 * 주요 export: ChatDrawer
 * ============================================================================
 */
import { useState } from 'react';
import { Drawer } from '@/shared/ui/Drawer';
import { Icon } from '@/shared/ui/Icon';
import { Toggle } from '@/shared/ui/Toggle';
import { cn } from '@/shared/utils/cn';
import { useNavStore } from '@/core/router/navStore';
import { getModule } from '@/core/registry/modules';
import { useAssistantStore, type ChatMessage } from '../store';
import { CHAT_SUGGESTIONS, type ChatConfirm } from '../mock';
import { TierPill } from './bits';

function Badges({ m }: { m: ChatMessage }) {
  const b = m.badges;
  if (!b) return null;
  return (
    <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[0.7rem] text-[var(--fg-subtle)]">
      {b.source ? <span className="inline-flex items-center gap-1 rounded-md bg-[var(--surface)] px-1.5 py-0.5"><Icon name="scroll-text" size={11} />출처 {b.source}</span> : null}
      {b.model ? <span className="inline-flex items-center gap-1 rounded-md bg-[var(--surface)] px-1.5 py-0.5"><Icon name="brain-circuit" size={11} />{b.model}</span> : null}
      {typeof b.confidence === 'number' ? <span className="tnum inline-flex items-center gap-1 rounded-md bg-[var(--surface)] px-1.5 py-0.5"><Icon name="gauge" size={11} />확신도 {b.confidence}%</span> : null}
      {b.evidence ? <span className="inline-flex items-center gap-1 rounded-md bg-[var(--surface)] px-1.5 py-0.5"><Icon name="eye" size={11} />{b.evidence}</span> : null}
    </div>
  );
}

function ConfirmCard({ c, onExecute }: { c: ChatConfirm; onExecute: () => void }) {
  const [done, setDone] = useState(false);
  return (
    <div className="mt-2 rounded-xl border border-[var(--amber)]/40 bg-[var(--amber-soft)] p-3">
      <div className="mb-2 flex items-center gap-1.5 text-[0.8rem] font-semibold text-[var(--amber)]">
        <Icon name="shield-alert" size={14} />실행 확인 필요
      </div>
      <dl className="grid gap-1 text-[0.78rem]">
        {[['요청 내용', c.request], ['AI 해석', c.interpret], ['대상', c.target], ['영향 범위', c.impact], ['변경 사항', c.changes]].map(([k, v]) => (
          <div key={k} className="flex gap-2">
            <dt className="w-16 shrink-0 text-[var(--fg-subtle)]">{k}</dt>
            <dd className="break-keep">{v}</dd>
          </div>
        ))}
        <div className="mt-0.5 flex items-center gap-2">
          <dt className="w-16 shrink-0 text-[var(--fg-subtle)]">승인</dt>
          <dd className="flex items-center gap-1.5"><TierPill tier={c.tier} />{c.approvalNeeded ? <span className="text-[0.74rem] font-medium text-[var(--amber)]">승인 필요</span> : null}</dd>
        </div>
      </dl>
      {done ? (
        <div className="mt-2.5 flex items-center gap-1.5 text-[0.78rem] font-medium text-[var(--green)]"><Icon name="check-circle" size={14} />{c.approvalNeeded ? '승인 요청을 전송했습니다.' : '실행되었습니다.'}</div>
      ) : (
        <div className="mt-2.5 flex gap-2">
          <button onClick={() => { setDone(true); onExecute(); }} className="rounded-lg px-3 py-1.5 text-[0.78rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}>
            {c.approvalNeeded ? '승인 요청' : '실행'}
          </button>
          <button onClick={() => setDone(true)} className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-[0.78rem] font-medium hover:bg-[var(--surface-2)]">취소</button>
          <button className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-[0.78rem] font-medium hover:bg-[var(--surface-2)]">수정</button>
        </div>
      )}
    </div>
  );
}

function Bubble({ m }: { m: ChatMessage }) {
  const navigate = useNavStore((s) => s.navigate);
  const notify = useAssistantStore((s) => s.notify);
  const closeChat = useAssistantStore((s) => s.closeChat);

  if (m.role === 'user') {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-[var(--accent)] px-3 py-2 text-[0.84rem] text-[var(--accent-fg)] break-keep">{m.text}</div>
      </div>
    );
  }

  return (
    <div className="flex gap-2">
      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]"><Icon name="bot" size={15} /></span>
      <div className="min-w-0 max-w-[88%]">
        <div className="rounded-2xl rounded-tl-sm border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[0.84rem] break-keep">{m.text}</div>
        <Badges m={m} />
        {m.actions?.length ? (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {m.actions.map((a) => (
              <button key={a.label} onClick={() => notify(`'${a.label}' 초안을 작성했습니다.`)} className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-[0.76rem] font-medium hover:bg-[var(--surface-2)] break-keep">
                <Icon name={a.icon} size={13} />{a.label}
              </button>
            ))}
          </div>
        ) : null}
        {m.confirm ? <ConfirmCard c={m.confirm} onExecute={() => notify(m.confirm!.approvalNeeded ? '승인 요청을 전송했습니다.' : '실행되었습니다.')} /> : null}
        {m.navs?.length ? (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {m.navs.map((n) => (
              <button key={n.label} onClick={() => { closeChat(); navigate(n.module); }} className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-soft)] px-2.5 py-1.5 text-[0.76rem] font-medium text-[var(--accent)] hover:opacity-90 break-keep">
                <Icon name="arrow-right" size={13} />{n.label}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function ChatDrawer() {
  const open = useAssistantStore((s) => s.chatOpen);
  const close = useAssistantStore((s) => s.closeChat);
  const messages = useAssistantStore((s) => s.messages);
  const includeContext = useAssistantStore((s) => s.chatIncludeContext);
  const toggleContext = useAssistantStore((s) => s.toggleChatContext);
  const sendChat = useAssistantStore((s) => s.sendChat);
  const clearChat = useAssistantStore((s) => s.clearChat);
  const route = useNavStore((s) => s.route);
  const [input, setInput] = useState('');

  if (!open) return null;

  // 현재 화면 라벨 — 전역 드로어이므로 어느 모듈에서 열었는지 반영한다.
  const screenName = getModule(route)?.manifest.fallbackLabel ?? '대시보드';

  const send = (text: string) => { sendChat(text); setInput(''); };

  return (
    <Drawer
      open onClose={close} widthClass="w-[440px]"
      title={<span className="flex items-center gap-2"><Icon name="bot" size={17} className="text-[var(--accent)]" />AI 비서</span>}
      subtitle="자연어로 조회·이동·작성·(승인 기반) 실행"
      footer={
        <div className="flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && send(input)}
            placeholder="무엇이든 물어보세요"
            className="min-w-0 flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[0.84rem] outline-none focus:border-[var(--border-strong)]"
          />
          <button onClick={() => send(input)} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }} aria-label="전송">
            <Icon name="send" size={15} />
          </button>
        </div>
      }
    >
      <div className="grid gap-3">
        {/* 컨텍스트 chip + 토글 */}
        <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2">
          <span className="flex items-center gap-1.5 text-[0.78rem] font-medium break-keep">
            <Icon name="monitor-play" size={13} className="text-[var(--fg-muted)]" />현재 화면: {screenName}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="text-[0.72rem] text-[var(--fg-muted)]">컨텍스트 포함</span>
            <Toggle checked={includeContext} label="컨텍스트 포함" onChange={toggleContext} />
          </span>
        </div>

        {/* 추천 질문 */}
        <div className="flex flex-wrap gap-1.5">
          {CHAT_SUGGESTIONS.map((q) => (
            <button key={q} onClick={() => send(q)} className="rounded-full border border-[var(--border)] px-2.5 py-1 text-[0.74rem] font-medium text-[var(--fg-muted)] hover:bg-[var(--surface-2)] break-keep">
              {q}
            </button>
          ))}
        </div>

        {/* 메시지 목록 */}
        <div className="grid gap-3">
          {messages.map((m) => <Bubble key={m.id} m={m} />)}
        </div>

        <button onClick={clearChat} className={cn('mt-1 inline-flex items-center gap-1 self-start text-[0.72rem] text-[var(--fg-subtle)] hover:text-[var(--fg-muted)]')}>
          <Icon name="rotate-ccw" size={12} />대화 초기화
        </button>
      </div>
    </Drawer>
  );
}
