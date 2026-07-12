/**
 * ============================================================================
 * 파일: src/modules/quality/components/LiveView.tsx
 * 목적: 실시간 검사 화면 (선택 스테이션 크게 + 뷰 전환 + 최근 썸네일)
 * 설명: 스테이션을 선택해 원본/AI 판정/정상 기준 화면을 전환한다. 카메라 오프라인
 *       시 해당 영역만 경고를 표시한다. 하단에 최근 검사 썸네일을 노출한다.
 *       (Mock: 그라데이션 이미지 + AI 감지 박스)
 * 주요 export: LiveView
 * ============================================================================
 */
import { useState } from 'react';
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { useQualityStore } from '../store';
import { DefectImage, type ImageView } from './DefectImage';
import { SEVERITY } from '../mock';

const VIEWS: { id: ImageView; label: string }[] = [
  { id: 'original', label: '원본' },
  { id: 'ai', label: 'AI 판정' },
  { id: 'ref', label: '정상 기준' },
];

export function LiveView() {
  const stations = useQualityStore((s) => s.data.stations);
  const defects = useQualityStore((s) => s.data.defects);
  const liveId = useQualityStore((s) => s.liveStationId);
  const setLive = useQualityStore((s) => s.setLiveStation);
  const openDefect = useQualityStore((s) => s.openDefect);
  const [view, setView] = useState<ImageView>('ai');

  const station = stations.find((s) => s.id === liveId) ?? stations[0];
  const stationDefect = defects.find((d) => d.station === station?.name);
  const offline = station?.cameraStatus === 'offline';

  return (
    <Card>
      <CardHeader
        title="실시간 검사 화면"
        actions={
          <div className="inline-flex rounded-lg bg-[var(--surface-2)] p-0.5">
            {VIEWS.map((v) => (
              <button
                key={v.id}
                onClick={() => setView(v.id)}
                className={cn(
                  'rounded-md px-2 py-0.5 text-[0.74rem] font-medium',
                  view === v.id ? 'bg-[var(--surface)] text-[var(--fg)] shadow-[var(--shadow-sm)]' : 'text-[var(--fg-muted)]',
                )}
              >
                {v.label}
              </button>
            ))}
          </div>
        }
      />
      <CardBody className="grid gap-3">
        {/* 스테이션 선택 칩 */}
        <div className="flex flex-wrap gap-1.5">
          {stations.map((s) => (
            <button
              key={s.id}
              onClick={() => setLive(s.id)}
              className={cn(
                'rounded-lg px-2.5 py-1 text-[0.76rem] font-medium transition-colors',
                s.id === liveId ? 'bg-[var(--accent-soft)] text-[var(--accent)]' : 'text-[var(--fg-muted)] hover:bg-[var(--surface-2)]',
              )}
            >
              {s.name}
            </button>
          ))}
        </div>

        {/* 메인 화면 */}
        {offline ? (
          <div className="grid aspect-video place-items-center gap-1.5 rounded-xl border border-[var(--red)]/40 bg-[var(--red-soft)] text-center">
            <Icon name="wifi-off" size={24} className="text-[var(--red)]" />
            <span className="text-[0.86rem] font-semibold text-[var(--red)]">카메라 오프라인</span>
            <span className="text-[0.74rem] text-[var(--fg-muted)]">마지막 프레임 {station?.lastInspect}</span>
          </div>
        ) : (
          <DefectImage defect={stationDefect} view={view} camera={`${station?.product ?? ''} · ${station?.name ?? ''}`} />
        )}

        {/* 최근 검사 썸네일 */}
        <div>
          <div className="mb-1.5 text-[0.76rem] font-medium text-[var(--fg-muted)]">최근 검사</div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {defects.slice(0, 8).map((d) => (
              <button
                key={d.id}
                onClick={() => openDefect(d.id)}
                className="relative h-12 w-16 shrink-0 overflow-hidden rounded-md border border-[var(--border)]"
                style={{ background: `linear-gradient(135deg, var(--${SEVERITY[d.severity].tone}-soft), var(--surface))` }}
                title={`${d.type} · ${d.time}`}
              >
                <span className="absolute bottom-0.5 left-0.5 rounded bg-black/45 px-1 text-[0.56rem] font-medium text-white">{d.time}</span>
              </button>
            ))}
          </div>
        </div>
      </CardBody>
    </Card>
  );
}
