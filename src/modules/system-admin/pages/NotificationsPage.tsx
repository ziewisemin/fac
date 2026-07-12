/**
 * ============================================================================
 * 파일: src/modules/system-admin/pages/NotificationsPage.tsx
 * 목적: 알림 채널·템플릿 (메일/SMS/모바일)
 * 설명: 알림 정책(조건·수신자·채널) 목록을 카드로 보여준다. ※ 샘플 데이터.
 * 주요 export: NotificationsPage (default)
 * ============================================================================
 */
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';

interface Policy {
  name: string;
  condition: string;
  recipients: string;
  channels: string;
}
const POLICIES: Policy[] = [
  { name: '고위험 즉시 알림', condition: 'High 이벤트 생성 즉시', recipients: '공정장·안전관리자·야간 당직', channels: '메일 + SMS + 모바일' },
  { name: '예지보전 D-30', condition: 'RUL 30일 이하', recipients: '보전팀·자재 담당', channels: '메일 + 작업지시' },
  { name: '출하 보류 알림', condition: '라벨/OCR/포장 NG', recipients: '품질팀·물류 담당', channels: '메일 + MES 이벤트' },
  { name: '월간 KPI 리포트', condition: '매월 1일 08:00', recipients: '임원·공장장·ESG 담당', channels: '메일 PDF + Excel' },
];

export default function NotificationsPage() {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {POLICIES.map((p) => (
        <Card key={p.name}>
          <CardHeader title={p.name} />
          <CardBody className="grid gap-2 text-[0.84rem]">
            <div className="text-[var(--fg-muted)]">{p.condition}</div>
            <div className="mt-1 grid gap-1 text-[0.8rem]">
              <div>
                <span className="text-[var(--fg-subtle)]">수신: </span>
                {p.recipients}
              </div>
              <div>
                <span className="text-[var(--fg-subtle)]">채널: </span>
                <span style={{ color: 'var(--accent)' }} className="font-medium">
                  {p.channels}
                </span>
              </div>
            </div>
          </CardBody>
        </Card>
      ))}
    </div>
  );
}
