/**
 * ============================================================================
 * 파일: src/modules/environment/components/KpiCards.tsx
 * 목적: 환경 관리 핵심 현황 카드 6종
 * 설명: ①기준 초과 ②기준 근접 ③분진 농도 ④SOx 농도 ⑤방지시설 상태
 *       ⑥데이터 수집 상태. 전부 클릭 가능하며 숫자·보조 정보는 가운데 정렬.
 *       ①②⑤⑥은 목록 모달(KpiModal), ③④는 대표 측정값이라 해당 항목의 배출
 *       추세 모달로 연결한다. 값 파생은 store.data.kpi(단일 진실원본 파생)에서만.
 * 주요 export: KpiCards
 * ============================================================================
 */
import type { ReactNode } from 'react';
import { Card } from '@/shared/ui/Card';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { useEnvStore } from '../store';

function KpiCard({ icon, tone, title, titleHint, value, unit, valueTone, children, onClick }: {
  icon: string; tone: string; title: string; titleHint?: string; value: string; unit?: string; valueTone?: string; children: ReactNode; onClick?: () => void;
}) {
  return (
    <Card onClick={onClick} className={cn('flex flex-col p-4 transition-colors', onClick && 'cursor-pointer hover:border-[var(--border-strong)]')}>
      <div className="flex items-center gap-2">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg" style={{ background: `var(--${tone}-soft)`, color: `var(--${tone})` }}>
          <Icon name={icon} size={16} strokeWidth={2} />
        </span>
        <span className="text-[0.8rem] font-medium text-[var(--fg-muted)]" title={titleHint}>{title}</span>
      </div>
      <div className="mt-3 flex items-baseline justify-center gap-1">
        <span className="tnum text-[1.7rem] font-semibold leading-none tracking-tight" style={valueTone ? { color: `var(--${valueTone})` } : undefined}>{value}</span>
        {unit ? <span className="text-[0.85rem] font-medium text-[var(--fg-muted)]">{unit}</span> : null}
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

/** 기준 대비 비율 색: 정상<70 / 근접70~90 / 주의90~100 / 초과≥100 */
function ratioTone(r: number): string {
  return r >= 100 ? 'red' : r >= 90 ? 'amber' : r >= 70 ? 'amber' : 'green';
}

export function KpiCards() {
  const kpi = useEnvStore((s) => s.data.kpi);
  const setKpi = useEnvStore((s) => s.setKpiFilter);
  const openTrend = useEnvStore((s) => s.openTrend);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      {/* ① 기준 초과 */}
      <KpiCard icon="siren" tone="red" title="기준 초과" value={`${kpi.exceed.total}`} unit="건" valueTone={kpi.exceed.total > 0 ? 'red' : undefined} onClick={() => setKpi('exceed')}>
        <span className="flex flex-wrap justify-center gap-x-3 gap-y-0.5">
          <Sub label="법적" value={kpi.exceed.legal} tone="red" />
          <Sub label="사내" value={kpi.exceed.inhouse} tone="amber" />
        </span>
      </KpiCard>

      {/* ② 기준 근접 */}
      <KpiCard icon="alert-triangle" tone="amber" title="기준 근접" titleHint="기준 대비 70~100% (초과 이전 사전관리 대상)" value={`${kpi.near.total}`} unit="건" valueTone={kpi.near.total > 0 ? 'amber' : undefined} onClick={() => setKpi('near')}>
        <span className="flex flex-wrap justify-center gap-x-3 gap-y-0.5">
          <Sub label="SOx" value={kpi.near.sox} tone="red" />
          <Sub label="차압" value={kpi.near.dp} tone="blue" />
          <Sub label="기타" value={kpi.near.etc} tone="neutral" />
        </span>
      </KpiCard>

      {/* ③ 분진 농도 (대표 측정값 → 추세 연결) */}
      <KpiCard icon="wind" tone="amber" title="분진 농도" titleHint="TSP: 총먼지. 대표 측정값(기준 대비 최고)" value={`${kpi.dust.value}`} unit={kpi.dust.unit} valueTone={ratioTone(kpi.dust.ratio)} onClick={() => openTrend('dust')}>
        <span className="flex flex-wrap justify-center gap-x-3 gap-y-0.5">
          <Sub label="기준 대비" value={`${kpi.dust.ratio}%`} tone={ratioTone(kpi.dust.ratio)} />
          <span className="text-[var(--fg-subtle)]">{kpi.dust.point}</span>
        </span>
      </KpiCard>

      {/* ④ SOx 농도 (대표 측정값 → 추세 연결) */}
      <KpiCard icon="flame" tone="red" title="SOx 농도" titleHint="SOx: 황산화물. 대표 측정값(기준 대비 최고)" value={`${kpi.sox.value}`} unit={kpi.sox.unit} valueTone={ratioTone(kpi.sox.ratio)} onClick={() => openTrend('sox')}>
        <span className="flex flex-wrap justify-center gap-x-3 gap-y-0.5">
          <Sub label="기준 대비" value={`${kpi.sox.ratio}%`} tone={ratioTone(kpi.sox.ratio)} />
          <span className="text-[var(--fg-subtle)]">{kpi.sox.point}</span>
        </span>
      </KpiCard>

      {/* ⑤ 방지시설 상태 */}
      <KpiCard icon="wind" tone="blue" title="방지시설 상태" titleHint="대기오염 방지시설: 집진기·스크러버·탈황·탈질·활성탄·백필터·배기팬" value={`${kpi.facility.total}`} unit="대" onClick={() => setKpi('facility')}>
        <span className="flex flex-wrap justify-center gap-x-3 gap-y-0.5">
          <Sub label="정상" value={kpi.facility.ok} tone="green" />
          <Sub label="점검 권고" value={kpi.facility.warn} tone="amber" />
        </span>
      </KpiCard>

      {/* ⑥ 데이터 수집 상태 */}
      <KpiCard icon="database" tone="violet" title="데이터 수집" titleHint="환경 센서 데이터 수신 상태 (TMS·CEMS 포함)" value={`${kpi.sensor.total}`} unit="개" onClick={() => setKpi('sensor')}>
        <span className="flex flex-wrap justify-center gap-x-3 gap-y-0.5">
          <Sub label="정상" value={kpi.sensor.ok} tone="green" />
          <Sub label="지연" value={kpi.sensor.delay} tone="amber" />
          <Sub label="이상" value={kpi.sensor.bad} tone="red" />
        </span>
      </KpiCard>
    </div>
  );
}
