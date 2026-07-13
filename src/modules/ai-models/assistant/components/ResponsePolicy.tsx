/**
 * ============================================================================
 * 파일: src/modules/ai-models/assistant/components/ResponsePolicy.tsx
 * 목적: AI 비서 응답 정책 카드
 * 설명: 답변에 함께 표시할 요소(근거·데이터 발생 시각·출처·관련 TAG·영상·클립·모델
 *       버전·확신도·추정/사실 구분·원인 후보/확정 구분·데이터 부족 명시·권한 부족
 *       명시·실행 전 영향 범위 설명)를 토글한다. "추정·사실 구분"과 "원인 후보·확정
 *       구분"은 안전 정책상 항상 켜져 잠긴다(끌 수 없음).
 * 주요 export: ResponsePolicy
 * ============================================================================
 */
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { Icon } from '@/shared/ui/Icon';
import { useAssistantStore } from '../store';
import { ToggleRow, HeadTitle } from './bits';

export function ResponsePolicy() {
  const responsePolicy = useAssistantStore((s) => s.data.responsePolicy);
  const toggleResponse = useAssistantStore((s) => s.toggleResponse);

  return (
    <Card className="flex flex-col">
      <CardHeader title={<HeadTitle icon="message-square">응답 정책</HeadTitle>} />
      <CardBody className="grid gap-1.5">
        <p className="mb-1 flex items-center gap-1.5 text-[0.74rem] text-[var(--fg-subtle)] break-keep">
          <Icon name="info" size={13} />AI 비서는 추정과 사실, 원인 후보와 확정 원인을 항상 구분해 답합니다.
        </p>
        <div className="grid gap-1.5 sm:grid-cols-2">
          {/* 잠긴 안전 항목(추정·사실 구분, 원인 후보·확정 구분)을 맨 아래 같은 줄에 배치 */}
          {[...responsePolicy].sort((a, b) => Number(!!a.locked) - Number(!!b.locked)).map((c) => (
            <ToggleRow key={c.id} label={c.label} on={c.on} note={c.note} locked={c.locked} onChange={() => toggleResponse(c.id)} />
          ))}
        </div>
      </CardBody>
    </Card>
  );
}
