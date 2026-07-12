/**
 * ============================================================================
 * 파일: src/modules/workflow/pages/WorkflowBuilderPage.tsx
 * 목적: 워크플로우 빌더 (자동화 룰)
 * 설명: 트리거 → 조건 → 액션 → 승인 흐름의 자동화 룰 목록. ※ 샘플 데이터.
 * 주요 export: WorkflowBuilderPage (default)
 * ============================================================================
 */
import { useState } from 'react';
import { Card } from '@/shared/ui/Card';
import { Toggle } from '@/shared/ui/Toggle';
import { Icon } from '@/shared/ui/Icon';

interface Flow {
  name: string;
  trigger: string;
  action: string;
  on: boolean;
}
const INITIAL: Flow[] = [
  { name: '고위험 즉시 대응', trigger: 'High 이벤트 생성', action: '메일·SMS 발송 + 관제 큐 등록', on: true },
  { name: '예지보전 D-30', trigger: 'RUL ≤ 30일', action: '작업지시 초안 + 자재 예약', on: true },
  { name: '출하 보류', trigger: 'OCR/라벨 NG', action: 'MES 이벤트 + 품질팀 알림', on: true },
  { name: '오탐 3회 검토', trigger: '동일 오탐 3회', action: '라벨 큐 + AI 운영자 알림', on: false },
];

export default function WorkflowBuilderPage() {
  const [flows, setFlows] = useState(INITIAL);

  return (
    <div className="grid gap-4">
      {flows.map((f, i) => (
        <Card key={f.name} className="p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[0.92rem] font-semibold">{f.name}</div>
              {/* 트리거 → 액션 흐름 */}
              <div className="mt-2 flex flex-wrap items-center gap-2 text-[0.8rem]">
                <span className="rounded-md bg-[var(--surface-2)] px-2 py-1 text-[var(--fg-muted)]">
                  {f.trigger}
                </span>
                <Icon name="chevron-down" size={14} className="-rotate-90 text-[var(--fg-subtle)]" />
                <span
                  className="rounded-md px-2 py-1 font-medium"
                  style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
                >
                  {f.action}
                </span>
              </div>
            </div>
            <Toggle
              checked={f.on}
              label={f.name}
              onChange={(next) => setFlows((prev) => prev.map((x, xi) => (xi === i ? { ...x, on: next } : x)))}
            />
          </div>
        </Card>
      ))}
    </div>
  );
}
