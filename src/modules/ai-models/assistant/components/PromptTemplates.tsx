/**
 * ============================================================================
 * 파일: src/modules/ai-models/assistant/components/PromptTemplates.tsx
 * 목적: AI 비서 프롬프트 템플릿 목록 + 편집 모달 (관리자·AI 담당자 전용)
 * 설명: 시스템 기본 지침·도메인별 지침·원인 분석·작업 지시서·보고서 요약·안전 응답·
 *       환경 기준·예지 보전 템플릿을 목록으로 보여준다. 편집은 관리자·AI 담당자만
 *       가능하며(잠금 표시), 편집 모달은 열리되 저장은 권한 게이팅된다. 여기서는
 *       현재 사용자 역할을 'AI 담당자'로 가정해 저장을 허용한다.
 * 주요 export: PromptTemplates, PromptTemplateModal
 * ============================================================================
 */
import { useState, useEffect } from 'react';
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { Modal } from '@/shared/ui/Modal';
import { Icon } from '@/shared/ui/Icon';
import { StatusPill } from '@/shared/ui/StatusPill';
import { useAssistantStore } from '../store';
import { HeadTitle } from './bits';

/** 현재 사용자 역할 (Mock) — 관리자·AI 담당자만 템플릿 저장 가능 */
const CURRENT_ROLE = 'AI 담당자';
const CAN_EDIT = CURRENT_ROLE === 'AI 담당자' || (CURRENT_ROLE as string) === '관리자';

export function PromptTemplates() {
  const templates = useAssistantStore((s) => s.data.promptTemplates);
  const openTemplate = useAssistantStore((s) => s.openTemplate);

  return (
    <Card className="flex flex-col">
      <CardHeader
        title={<HeadTitle icon="scroll-text">프롬프트 템플릿</HeadTitle>}
        actions={
          <span className="flex items-center gap-1 text-[0.72rem] font-medium text-[var(--fg-subtle)]">
            <Icon name="lock" size={12} />관리자·AI 담당자만 변경
          </span>
        }
      />
      <CardBody className="grid gap-1.5">
        {templates.map((t) => (
          <button
            key={t.id}
            onClick={() => openTemplate(t.id)}
            className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-left transition-colors hover:bg-[var(--surface-2)]"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[0.86rem] font-medium break-keep">
                {t.name}
                <StatusPill tone={t.editableBy === '관리자' ? 'violet' : 'blue'}>{t.editableBy}</StatusPill>
              </div>
              <div className="mt-0.5 line-clamp-1 text-[0.74rem] text-[var(--fg-subtle)] break-keep">{t.content}</div>
            </div>
            <div className="flex shrink-0 items-center gap-2 text-[0.72rem] text-[var(--fg-subtle)]">
              <span className="tnum">{t.updated}</span>
              <Icon name="pencil" size={14} className="text-[var(--fg-muted)]" />
            </div>
          </button>
        ))}
      </CardBody>
    </Card>
  );
}

export function PromptTemplateModal() {
  const id = useAssistantStore((s) => s.templateModalId);
  const templates = useAssistantStore((s) => s.data.promptTemplates);
  const close = useAssistantStore((s) => s.closeTemplate);
  const save = useAssistantStore((s) => s.saveTemplate);
  const [text, setText] = useState('');

  const t = templates.find((x) => x.id === id);
  useEffect(() => { if (t) setText(t.content); }, [t?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!t) return null;

  return (
    <Modal
      open onClose={close} widthClass="w-[620px]"
      title={<span className="flex items-center gap-2"><Icon name="scroll-text" size={16} className="text-[var(--fg-muted)]" />{t.name} 지침 편집</span>}
      footer={
        <>
          <button onClick={close} className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-[0.84rem] font-medium hover:bg-[var(--surface-2)]">취소</button>
          <button
            onClick={() => save(t.id, text)}
            disabled={!CAN_EDIT}
            className="rounded-lg px-3.5 py-2 text-[0.84rem] font-semibold text-[var(--accent-fg)] disabled:opacity-40"
            style={{ background: 'var(--accent)' }}
          >
            저장
          </button>
        </>
      }
    >
      <div className="grid gap-3">
        <div className="flex items-center gap-2 rounded-lg bg-[var(--surface-2)] px-3 py-2 text-[0.78rem] text-[var(--fg-muted)] break-keep">
          <Icon name={CAN_EDIT ? 'shield-check' : 'lock'} size={14} className={CAN_EDIT ? 'text-[var(--green)]' : 'text-[var(--red)]'} />
          {CAN_EDIT
            ? `현재 역할(${CURRENT_ROLE})은 이 템플릿을 변경할 수 있습니다. 적용 범위: ${t.scope}`
            : '변경 권한이 없습니다. 관리자·AI 담당자만 저장할 수 있습니다.'}
        </div>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          readOnly={!CAN_EDIT}
          rows={7}
          className="w-full resize-none rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-[0.84rem] leading-relaxed outline-none focus:border-[var(--border-strong)]"
        />
        <p className="text-[0.72rem] text-[var(--fg-subtle)] break-keep">
          변경 시 근거·출처·확신도 제시, 추정/사실·원인 후보/확정 구분 등 안전 정책은 항상 유지됩니다. 저장 이력은 감사 로그에 기록됩니다.
        </p>
      </div>
    </Modal>
  );
}
