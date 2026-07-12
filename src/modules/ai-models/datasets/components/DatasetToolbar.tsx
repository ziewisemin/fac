/**
 * ============================================================================
 * 파일: src/modules/ai-models/datasets/components/DatasetToolbar.tsx
 * 목적: 시스템 연결 상태 · 데이터 신선도 표시
 * 설명: 마지막 동기화 시각과 데이터셋 저장소·객체 저장소·학습 서버·GPU 상태를
 *       배지로 보여준다. 오래된 데이터를 실시간처럼 보이지 않게 하는 것이 목적이다.
 *       실시간 갱신은 시스템 전제이므로 on/off 토글을 두지 않고, 세부 필터는 각 카드
 *       헤더의 <select>에 둔다. 새로고침 버튼을 포함한다.
 * 주요 export: FreshnessBadge
 * ============================================================================
 */
import { Icon } from '@/shared/ui/Icon';
import { useDatasetStore } from '../store';

const S3 = { ok: { t: '정상', tone: 'green' }, delay: { t: '지연', tone: 'amber' }, down: { t: '오프라인', tone: 'red' } } as const;

function Pill({ tone, label, icon }: { tone: string; label: string; icon: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[0.72rem] font-semibold" style={{ background: `var(--${tone}-soft)`, color: `var(--${tone})` }}>
      <Icon name={icon} size={12} />
      {label}
    </span>
  );
}

export function FreshnessBadge() {
  const { lastSync, datasetRepo, objectStore, trainServer, gpu } = useDatasetStore((s) => s.data.freshness);
  const loading = useDatasetStore((s) => s.loading);
  const refresh = useDatasetStore((s) => s.refresh);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="tnum text-[0.78rem] text-[var(--fg-muted)]">마지막 동기화 {lastSync}</span>
      <Pill icon="database" tone={S3[datasetRepo].tone} label={`데이터셋 저장소 ${S3[datasetRepo].t}`} />
      <Pill icon="boxes" tone={S3[objectStore].tone} label={`객체 저장소 ${S3[objectStore].t}`} />
      <Pill icon="cpu" tone={S3[trainServer].tone} label={`학습 서버 ${S3[trainServer].t}`} />
      <Pill icon="gauge" tone={S3[gpu].tone} label={`GPU ${S3[gpu].t}`} />
      <button onClick={refresh} className="grid h-8 w-8 place-items-center rounded-lg border border-[var(--border)] text-[var(--fg-muted)] hover:bg-[var(--surface-2)]" aria-label="새로고침">
        <Icon name="refresh-cw" size={15} className={loading ? 'animate-spin' : ''} />
      </button>
    </div>
  );
}
