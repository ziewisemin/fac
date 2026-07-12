/**
 * ============================================================================
 * 파일: src/modules/resource/components/AiPerfSection.tsx
 * 목적: AI 선별 성능 카드 (Vision / NIR)
 * 설명: 채널별(Vision·NIR) AI 선별 성능 지표를 두 패널로 나란히 보여준다.
 *       검출률·정밀도·Recall·오탐률·미탐률·작업자 재판정률(및 로봇 선별 성공률)을
 *       지표 격자로 표기하며, 좋은 지표는 90% 기준, 오류 지표는 5%/10% 기준으로
 *       색을 달리한다. 각 지표에는 용어 설명 툴팁을 붙이고, 성능 저하 원인 후보가
 *       있으면 안내 노트를 노출한다.
 * 주요 export: AiPerfSection
 * ============================================================================
 */
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { Icon } from '@/shared/ui/Icon';
import { useRcStore } from '../store';
import { type AiPerf } from '../mock';

/** 좋은 지표(높을수록 좋음) 톤: 90% 이상 녹색, 미만 주황 */
function goodTone(v: number): string {
  return v >= 90 ? 'green' : 'amber';
}
/** 오류 지표(낮을수록 좋음) 톤: 5% 이하 녹색, 10% 이하 주황, 초과 적색 */
function errTone(v: number): string {
  return v <= 5 ? 'green' : v <= 10 ? 'amber' : 'red';
}

/** 단일 지표 셀 */
function Metric({ label, value, tone, hint }: { label: string; value: number; tone: string; hint?: string }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2.5" title={hint}>
      <span className="text-[0.7rem] text-[var(--fg-subtle)]">{label}</span>
      <span className="tnum text-[0.98rem] font-semibold" style={{ color: `var(--${tone})` }}>
        {value}<span className="ml-0.5 text-[0.72rem] font-normal">%</span>
      </span>
    </div>
  );
}

/** 채널 패널 */
function ChannelPanel({ p }: { p: AiPerf }) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
      {/* 헤더: 라벨 + 모델 배지 + 마지막 분석 */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-[0.86rem] font-semibold text-[var(--fg)]">
            <Icon name={p.channel === 'vision' ? 'video' : 'scan-search'} size={14} className="text-[var(--fg-muted)]" />
            {p.label}
          </span>
          <span className="tnum rounded-md bg-[var(--surface-2)] px-1.5 py-0.5 text-[0.7rem] font-semibold text-[var(--fg-muted)]">{p.model}</span>
        </div>
        <span className="tnum text-[0.72rem] text-[var(--fg-subtle)]">마지막 분석 · {p.lastRun}</span>
      </div>

      {/* 지표 격자 */}
      <div className="grid grid-cols-2 gap-2">
        <Metric label="검출률" value={p.detection} tone={goodTone(p.detection)} />
        <Metric label="정밀도" value={p.precision} tone={goodTone(p.precision)} hint="정밀도: 검출한 것 중 실제로 맞은 비율" />
        <Metric label="Recall" value={p.recall} tone={goodTone(p.recall)} hint="Recall: 실제 대상 중 AI가 정확히 찾아낸 비율" />
        <Metric label="오탐률" value={p.falsePos} tone={errTone(p.falsePos)} hint="오탐률: 정상을 이상으로 잘못 판정한 비율" />
        <Metric label="미탐률" value={p.falseNeg} tone={errTone(p.falseNeg)} hint="미탐률: 실제 이상을 놓친 비율" />
        <Metric label="작업자 재판정률" value={p.reReview} tone={errTone(p.reReview)} hint="작업자 재판정률: AI 판정을 작업자가 다시 판정한 비율" />
        {p.robotSuccess !== undefined ? (
          <Metric label="로봇 선별 성공률" value={p.robotSuccess} tone={goodTone(p.robotSuccess)} />
        ) : null}
      </div>

      {/* 성능 저하 원인 후보 */}
      {p.degradeCause ? (
        <div className="flex flex-col gap-1 rounded-lg border border-[var(--amber)]/40 bg-[var(--amber-soft)] px-3 py-2 text-[0.78rem]">
          <span className="flex items-center gap-1.5 font-semibold text-[var(--amber)]">
            <Icon name="alert-triangle" size={13} className="shrink-0" />성능 저하 원인 후보: {p.degradeCause}
          </span>
          <span className="text-[0.72rem] text-[var(--fg-muted)]">후보: 카메라 오염 · 조명 변화 · 원료 구성 변화 · 데이터 부족 · 모델 드리프트</span>
        </div>
      ) : null}
    </div>
  );
}

export function AiPerfSection() {
  const aiPerf = useRcStore((s) => s.data.aiPerf);

  return (
    <Card className="flex flex-col">
      <CardHeader
        title={
          <span className="flex items-center gap-2">
            <Icon name="cpu" size={16} className="text-[var(--fg-muted)]" />
            AI 선별 성능
            <span className="tnum text-[0.78rem] font-normal text-[var(--fg-subtle)]">{aiPerf.length}개 채널</span>
          </span>
        }
      />
      <CardBody className="flex flex-col gap-3">
        {aiPerf.length === 0 ? (
          <div className="grid place-items-center py-10 text-[0.86rem] text-[var(--fg-muted)]">AI 선별 성능 데이터가 없습니다.</div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {aiPerf.map((p) => (
              <ChannelPanel key={p.channel} p={p} />
            ))}
          </div>
        )}
      </CardBody>
    </Card>
  );
}
