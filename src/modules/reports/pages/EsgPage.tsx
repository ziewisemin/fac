/**
 * ============================================================================
 * 파일: src/modules/reports/pages/EsgPage.tsx
 * 목적: ESG·탄소 MRV 대시보드
 * 설명: CO2·전환율·처분율 등 공시 지표와 준비율을 보여준다. ※ 샘플 데이터.
 * 주요 export: EsgPage (default)
 * ============================================================================
 */
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { Stat } from '@/shared/ui/Stat';
import { SegmentBar } from '@/shared/ui/SegmentBar';

export default function EsgPage() {
  return (
    <div className="grid gap-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="CO₂ 저감" value="2,610" unit="t" tone="green" icon="leaf" caption="월간 누적" />
        <Stat label="자원 전환율" value="82.4" unit="%" tone="accent" icon="recycle" caption="목표 78%" />
        <Stat label="처분율" value="6.4" unit="%" tone="amber" icon="gauge" caption="목표 8% 이하" />
        <Stat label="공시 준비율" value="88" unit="%" tone="violet" icon="file-bar-chart" caption="MRV 검증" />
      </div>
      <Card>
        <CardHeader title="탄소 저감 기여 (이번 달)" />
        <CardBody>
          <SegmentBar
            segments={[
              { key: '자원 회수', value: 1180, tone: 'green' },
              { key: 'SRF 대체연료', value: 920, tone: 'amber' },
              { key: '공정 효율화', value: 510, tone: 'accent' },
            ]}
          />
        </CardBody>
      </Card>
    </div>
  );
}
