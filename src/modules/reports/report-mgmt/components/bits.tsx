/**
 * ============================================================================
 * 파일: src/modules/reports/report-mgmt/components/bits.tsx
 * 목적: 보고서 관리 공용 배지·소품 (유형·생성/검토/배포 상태·신선도·AI 초안)
 * 설명: 생성·검토·배포 상태는 분리된 축이므로 각각 아이콘+텍스트 배지로 표기한다
 *       (색상만으로 상태를 표현하지 않는다). 잠정값·AI 초안은 별도 마커로 구분한다.
 * 주요 export: TypeBadge, GenBadge, ReviewBadge, DeployBadge, Freshness, AiDraftTag
 * ============================================================================
 */
import { Icon } from '@/shared/ui/Icon';
import { REPORT_TYPE, GEN_STATUS, REVIEW_STATUS, DEPLOY_STATUS, type Report, type SourceItem } from '../mock';

/** 아이콘+텍스트 상태 배지 (색상 단독 사용 금지 원칙) */
function Chip({ label, tone, icon, soft = true }: { label: string; tone: string; icon: string; soft?: boolean }) {
  const color = tone === 'neutral' ? 'var(--fg-muted)' : `var(--${tone})`;
  const bg = tone === 'neutral' ? 'var(--surface-2)' : `var(--${tone}-soft)`;
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[0.72rem] font-medium" style={soft ? { background: bg, color } : { color }}>
      <Icon name={icon} size={11} />{label}
    </span>
  );
}

export function TypeBadge({ type }: { type: Report['type'] }) {
  const m = REPORT_TYPE[type];
  return <Chip label={m.label} tone={m.tone} icon={m.icon} />;
}
export function GenBadge({ status }: { status: Report['gen'] }) {
  const m = GEN_STATUS[status];
  return <Chip label={m.label} tone={m.tone} icon={m.icon} />;
}
export function ReviewBadge({ status }: { status: Report['review'] }) {
  const m = REVIEW_STATUS[status];
  return <Chip label={m.label} tone={m.tone} icon={m.icon} />;
}
export function DeployBadge({ status }: { status: Report['deploy'] }) {
  const m = DEPLOY_STATUS[status];
  return <Chip label={m.label} tone={m.tone} icon={m.icon} />;
}

/** AI 초안 표시 (AI 작성 문구는 항상 초안으로 표기) */
export function AiDraftTag() {
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-[var(--violet-soft)] px-1.5 py-0.5 text-[0.68rem] font-semibold text-[var(--violet)]">
      <Icon name="sparkles" size={10} />AI 초안
    </span>
  );
}

/** 데이터 신선도 마커 (잠정값·지연·누락 강조) */
const FRESH: Record<SourceItem['freshness'], { label: string; tone: string; icon: string }> = {
  latest: { label: '최신', tone: 'green', icon: 'check-circle' },
  delay: { label: '데이터 지연', tone: 'amber', icon: 'clock' },
  partial: { label: '일부 누락', tone: 'amber', icon: 'alert-triangle' },
  provisional: { label: '잠정값', tone: 'blue', icon: 'eye' },
};
export function Freshness({ f }: { f: SourceItem['freshness'] }) {
  const m = FRESH[f];
  return <Chip label={m.label} tone={m.tone} icon={m.icon} />;
}
