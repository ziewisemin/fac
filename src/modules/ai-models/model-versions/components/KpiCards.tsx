/**
 * ============================================================================
 * 파일: src/modules/ai-models/model-versions/components/KpiCards.tsx
 * 목적: 모델 버전 관리 핵심 현황 카드 6종
 * 설명: ①운영 모델 ②검증 대기 ③승인 대기 ④배포 진행 ⑤성능 저하(드리프트)
 *       ⑥최근 롤백. 전부 클릭 가능하며 클릭 시 동일 술어로 필터링된 모델 목록
 *       모달(KpiModal)을 연다. 값은 store.data.kpi(단일 진실원본 파생)에서만 읽어
 *       카드 숫자 = 목록 개수가 항상 일치하게 한다.
 * 주요 export: KpiCards
 * ============================================================================
 */
import type { ReactNode } from 'react';
import { Card } from '@/shared/ui/Card';
import { Icon } from '@/shared/ui/Icon';
import { useModelStore } from '../store';
import type { KpiKey } from '../mock';

function KpiCard({ icon, tone, title, titleHint, value, unit, valueTone, children, onClick }: {
  icon: string; tone: string; title: string; titleHint?: string; value: string; unit?: string; valueTone?: string; children: ReactNode; onClick: () => void;
}) {
  return (
    <Card onClick={onClick} className="flex cursor-pointer flex-col p-4 transition-colors hover:border-[var(--border-strong)]">
      <div className="flex items-center gap-2">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg" style={{ background: `var(--${tone}-soft)`, color: `var(--${tone})` }}>
          <Icon name={icon} size={16} strokeWidth={2} />
        </span>
        <span className="text-[0.8rem] font-medium text-[var(--fg-muted)] break-keep" title={titleHint}>{title}</span>
      </div>
      <div className="mt-3 flex items-baseline justify-center gap-1">
        <span className="tnum text-[1.6rem] font-semibold leading-none tracking-tight" style={valueTone ? { color: `var(--${valueTone})` } : undefined}>{value}</span>
        {unit ? <span className="text-[0.82rem] font-medium text-[var(--fg-muted)]">{unit}</span> : null}
      </div>
      <div className="mt-2 text-center text-[0.74rem] text-[var(--fg-muted)]">{children}</div>
    </Card>
  );
}

function Sub({ label, value, tone }: { label: string; value: string | number; tone: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: `var(--${tone})` }} />
      {label} <span className="tnum font-semibold text-[var(--fg)]">{value}</span>
    </span>
  );
}

export function KpiCards() {
  const kpi = useModelStore((s) => s.data.kpi);
  const models = useModelStore((s) => s.data.models);
  const setKpi = useModelStore((s) => s.setKpiFilter);
  const open = (k: KpiKey) => setKpi(k);

  const total = models.length;
  const deployedIssue = models.filter((m) => m.deployState === 'deployed' && m.drift >= 5).length;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      {/* ① 운영 모델 */}
      <KpiCard icon="rocket" tone="green" title="운영 모델" titleHint="현재 추론 서버에 배포되어 운영 중인 모델" value={`${kpi.operating}`} unit="개" onClick={() => open('operating')}>
        <span className="flex flex-wrap justify-center gap-x-3 gap-y-0.5">
          <Sub label="전체 모델" value={total} tone="neutral" />
        </span>
      </KpiCard>

      {/* ② 검증 대기 */}
      <KpiCard icon="flask-conical" tone="violet" title="검증 대기" titleHint="자동·현장 검증이 진행 중이거나 대기 중인 모델" value={`${kpi.validationPending}`} unit="개" valueTone={kpi.validationPending > 0 ? 'violet' : undefined} onClick={() => open('validationPending')}>
        <span className="flex flex-wrap justify-center gap-x-3 gap-y-0.5">
          <span className="text-[var(--fg-subtle)]">자동·현장 검증 진행</span>
        </span>
      </KpiCard>

      {/* ③ 승인 대기 */}
      <KpiCard icon="shield-check" tone="amber" title="승인 대기" titleHint="검증을 마치고 배포 승인을 기다리는 모델" value={`${kpi.approvalPending}`} unit="개" valueTone={kpi.approvalPending > 0 ? 'amber' : undefined} onClick={() => open('approvalPending')}>
        <span className="flex flex-wrap justify-center gap-x-3 gap-y-0.5">
          <span className="text-[var(--fg-subtle)]">승인·반려 검토 필요</span>
        </span>
      </KpiCard>

      {/* ④ 배포 진행 */}
      <KpiCard icon="git-branch" tone="blue" title="배포 진행" titleHint="배포 대기·배포 중인 모델" value={`${kpi.deploying}`} unit="개" valueTone={kpi.deploying > 0 ? 'blue' : undefined} onClick={() => open('deploying')}>
        <span className="flex flex-wrap justify-center gap-x-3 gap-y-0.5">
          <span className="text-[var(--fg-subtle)]">배포 대기 · 배포 중</span>
        </span>
      </KpiCard>

      {/* ⑤ 성능 저하 (드리프트) */}
      <KpiCard icon="trending-down" tone="red" title="성능 저하 모델" titleHint="운영 중 드리프트(입력 분포 변화)로 성능이 기준 이상 저하된 모델" value={`${kpi.drift}`} unit="개" valueTone={kpi.drift > 0 ? 'red' : undefined} onClick={() => open('drift')}>
        <span className="flex flex-wrap justify-center gap-x-3 gap-y-0.5">
          <Sub label="드리프트 5% 이상" value={deployedIssue} tone="red" />
        </span>
      </KpiCard>

      {/* ⑥ 최근 롤백 */}
      <KpiCard icon="rotate-ccw" tone="amber" title="최근 롤백" titleHint="배포 후 이전 버전으로 롤백된 모델" value={`${kpi.rollback}`} unit="개" valueTone={kpi.rollback > 0 ? 'red' : undefined} onClick={() => open('rollback')}>
        <span className="flex flex-wrap justify-center gap-x-3 gap-y-0.5">
          <span className="text-[var(--fg-subtle)]">이전 버전 복원 이력</span>
        </span>
      </KpiCard>
    </div>
  );
}
