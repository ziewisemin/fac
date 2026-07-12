/**
 * ============================================================================
 * 파일: src/modules/system-admin/pages/BrandingPage.tsx
 * 목적: 브랜딩 / 화이트라벨 (시스템 관리자)
 * 설명: 앱 이름·로고 텍스트를 편집하면 config 캐시가 갱신되어 좌측 상단 로고에
 *       라이브로 반영된다. (실서비스에서는 백엔드에 저장 → config 재수신)
 * 주요 export: BrandingPage (default)
 * ============================================================================
 */
import { useQueryClient } from '@tanstack/react-query';
import { useConfig } from '@/core/config/useConfig';
import type { AppConfig } from '@/core/config/types';
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';

export default function BrandingPage() {
  const { data: config } = useConfig();
  const qc = useQueryClient();
  const branding = config?.branding;

  /** config 캐시의 branding을 부분 갱신한다. (사이드바 로고에 즉시 반영) */
  function update(patch: Partial<AppConfig['branding']>) {
    qc.setQueryData<AppConfig>(['config'], (old) =>
      old ? { ...old, branding: { ...old.branding, ...patch } } : old,
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_320px]">
      {/* 편집 폼 */}
      <Card>
        <CardHeader title="브랜딩 설정" />
        <CardBody className="grid max-w-md gap-4">
          <Field label="앱 이름">
            <input
              value={branding?.appName ?? ''}
              onChange={(e) => update({ appName: e.target.value })}
              className="h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[0.88rem] focus:border-[var(--accent)] focus:outline-none"
            />
          </Field>
          <Field label="로고 텍스트 (마크)">
            <input
              value={branding?.logoText ?? ''}
              maxLength={3}
              onChange={(e) => update({ logoText: e.target.value })}
              className="h-10 w-28 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[0.88rem] focus:border-[var(--accent)] focus:outline-none"
            />
          </Field>
          <Field label="브랜드 색 (참고)">
            <input
              type="color"
              value={branding?.brandColor ?? '#059669'}
              onChange={(e) => update({ brandColor: e.target.value })}
              className="h-10 w-16 cursor-pointer rounded-lg border border-[var(--border)] bg-[var(--surface)]"
            />
          </Field>
          <p className="text-[0.76rem] text-[var(--fg-subtle)]">
            앱 이름·로고 텍스트는 좌측 상단에 즉시 반영됩니다.
          </p>
        </CardBody>
      </Card>

      {/* 미리보기 */}
      <Card>
        <CardHeader title="미리보기" />
        <CardBody>
          <div className="flex items-center gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--sidebar)] p-4">
            <span
              className="grid h-8 w-8 place-items-center rounded-lg text-[0.78rem] font-bold text-[var(--accent-fg)]"
              style={{ background: 'linear-gradient(135deg, var(--accent-hover), var(--accent))' }}
            >
              {branding?.logoText ?? 'ZC'}
            </span>
            <span className="text-[0.95rem] font-semibold tracking-tight">
              {branding?.appName ?? 'App'}
            </span>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}

/** 라벨 + 입력 래퍼 */
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="grid gap-1.5">
      <span className="text-[0.78rem] font-medium text-[var(--fg-muted)]">{label}</span>
      {children}
    </label>
  );
}
