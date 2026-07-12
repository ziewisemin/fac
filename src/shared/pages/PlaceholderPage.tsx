/**
 * ============================================================================
 * 파일: src/shared/pages/PlaceholderPage.tsx
 * 목적: 아직 구현되지 않은 모듈용 임시 화면
 * 설명: 현재 라우트에 해당하는 모듈의 메타데이터(제목·지원 평면)를 읽어
 *       "준비 중" 상태를 보여준다. 모듈 레지스트리/네비/게이팅이 정상 동작함을
 *       Phase 1 단계에서 시각적으로 확인하는 용도.
 * 주요 export: PlaceholderPage (default)
 * ============================================================================
 */
import { useTranslation } from 'react-i18next';
import { getModule } from '@/core/registry/modules';
import { useNavStore } from '@/core/router/navStore';
import { Card, CardBody } from '@/shared/ui/Card';
import { Badge } from '@/shared/ui/Badge';

/** 평면 코드 → 표시 라벨 */
const PLANE_LABEL: Record<string, string> = {
  operate: '운영',
  analyze: '분석',
  configure: '구성',
};

export default function PlaceholderPage() {
  // 현재 활성 모듈 id (navStore)
  const moduleId = useNavStore((s) => s.route);
  const { t } = useTranslation();
  // 현재 라우트의 모듈 메타데이터를 레지스트리에서 조회한다.
  const mod = moduleId ? getModule(moduleId) : undefined;

  const title = mod ? t(mod.manifest.labelKey, mod.manifest.fallbackLabel) : moduleId;

  return (
    <Card>
      <CardBody className="flex min-h-[320px] flex-col items-center justify-center gap-4 text-center">
        <div className="text-[1.4rem] font-semibold tracking-tight">{title}</div>
        <p className="max-w-md text-[0.88rem] text-[var(--fg-muted)]">
          이 모듈은 다음 단계에서 구현됩니다. 레지스트리·네비게이션·라우팅·테마·다국어가
          정상 동작함을 보여주는 임시 화면입니다.
        </p>
        {/* 이 모듈이 지원하는 평면(운영/분석/구성)을 표시 */}
        {mod ? (
          <div className="flex gap-2">
            {mod.manifest.planes.map((p) => (
              <Badge key={p} tone="neutral" dot={false}>
                {PLANE_LABEL[p]}
              </Badge>
            ))}
          </div>
        ) : null}
      </CardBody>
    </Card>
  );
}
