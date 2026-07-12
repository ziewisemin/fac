/**
 * ============================================================================
 * 파일: src/modules/ai-models/assistant/components/DataAccess.tsx
 * 목적: AI 비서 데이터 접근 범위 설정 카드
 * 설명: AI 비서가 읽을 수 있는 데이터 종류(모듈별 읽기 권한·공장별·라인별·카메라별·
 *       설비별·민감 데이터·개인정보·감사 로그·보고서)를 토글로 설정한다. 민감
 *       데이터·개인정보는 기본 차단이며, 접근은 항상 사용자 권한 범위 안에서만
 *       허용되고 감사 로그에 기록된다.
 * 주요 export: DataAccess
 * ============================================================================
 */
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { Icon } from '@/shared/ui/Icon';
import { useAssistantStore } from '../store';
import { ToggleRow, HeadTitle } from './bits';

export function DataAccess() {
  const dataAccess = useAssistantStore((s) => s.data.dataAccess);
  const toggleDataAccess = useAssistantStore((s) => s.toggleDataAccess);

  return (
    <Card className="flex flex-col">
      <CardHeader title={<HeadTitle icon="database">데이터 접근 범위</HeadTitle>} />
      <CardBody className="grid gap-1.5">
        <p className="mb-1 flex items-center gap-1.5 text-[0.74rem] text-[var(--fg-subtle)] break-keep">
          <Icon name="shield" size={13} />모든 접근은 사용자 권한 범위 안에서만 허용되며 감사 로그에 기록됩니다.
        </p>
        <div className="grid gap-1.5 sm:grid-cols-2">
          {dataAccess.map((c) => (
            <ToggleRow key={c.id} label={c.label} on={c.on} note={c.note} locked={c.locked} onChange={() => toggleDataAccess(c.id)} />
          ))}
        </div>
      </CardBody>
    </Card>
  );
}
