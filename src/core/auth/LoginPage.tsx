/**
 * ============================================================================
 * 파일: src/core/auth/LoginPage.tsx
 * 목적: 로그인 화면 (SaaS 스타일 · 브랜드 히어로 + 폼 분할)
 * 설명: 좌측 브랜드 히어로(그라디언트·제품명·핵심 가치)와 우측 로그인 폼으로 구성한다.
 *       좁은 화면에서는 폼만 표시된다. 로그인한 계정의 계층에 따라 이후 노출 메뉴가
 *       달라진다. 데모 안내에는 고객 관리자 계정만 표시한다(플랫폼 계정은 미노출).
 *       ※ 데모 인증(로컬 저장) — 실제 배포 시 백엔드 인증으로 대체.
 * 주요 export: LoginPage
 * ============================================================================
 */
import { useState } from 'react';
import { Icon } from '@/shared/ui/Icon';
import { useSessionStore } from './sessionStore';
import { useAccountStore } from './accountStore';

const FEATURES = [
  { icon: 'scan-search', title: '실시간 AI Vision 관제', desc: '카메라·센서 이벤트를 한 화면에서' },
  { icon: 'activity', title: '예지 보전 · 안전', desc: '이상 징후를 미리 감지하고 대응' },
  { icon: 'workflow', title: '조치 · 자동화', desc: '작업 지시부터 단계별 보고까지' },
];

export function LoginPage({ branding }: { branding?: { appName: string; logoText: string; brandColor?: string } }) {
  const login = useSessionStore((s) => s.login);
  const error = useSessionStore((s) => s.error);
  const accounts = useAccountStore((s) => s.accounts);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);

  const brand = branding ?? { appName: 'ZiewCore Factory AI', logoText: 'ZC', brandColor: '#009db6' };
  const accent = brand.brandColor ?? 'var(--accent)';
  const submit = (e: React.FormEvent) => { e.preventDefault(); login(username, password); };

  // 로그인 화면에는 고객 관리자 계정만 안내한다. (플랫폼 계정은 노출하지 않음)
  const customer = accounts.find((a) => a.tier === 'customer' && a.role === '관리자');

  const inputWrap = 'flex h-11 items-center gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 transition-colors focus-within:border-[var(--border-strong)]';

  return (
    <div className="grid min-h-screen bg-[var(--bg)] lg:grid-cols-[1.05fr_1fr]">
      {/* ── 좌측 브랜드 히어로 (lg 이상) ── */}
      <div className="relative hidden flex-col justify-between overflow-hidden p-12 text-white lg:flex"
        style={{ background: `linear-gradient(150deg, ${accent} 0%, color-mix(in oklab, ${accent} 72%, #0a1622) 100%)` }}>
        {/* 장식: 은은한 글로우 + 도트 그리드 */}
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full" style={{ background: 'radial-gradient(closest-side, rgba(255,255,255,0.18), transparent)' }} />
        <div className="pointer-events-none absolute inset-0 opacity-[0.12]" style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,0.9) 1px, transparent 1px)', backgroundSize: '22px 22px' }} />

        <div className="relative flex items-center gap-2.5">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-white/15 text-[0.95rem] font-bold backdrop-blur">{brand.logoText}</span>
          <span className="text-[1.05rem] font-semibold tracking-tight">{brand.appName}</span>
        </div>

        <div className="relative">
          <h1 className="text-[2.1rem] font-semibold leading-tight tracking-tight">스마트 팩토리 AI 관제<br />하나의 콘솔에서 모든 관리를</h1>
          <div className="mt-8 grid gap-4">
            {FEATURES.map((f) => (
              <div key={f.title} className="flex items-start gap-3">
                <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white/15 backdrop-blur"><Icon name={f.icon} size={17} /></span>
                <div>
                  <div className="text-[0.92rem] font-semibold">{f.title}</div>
                  <div className="text-[0.82rem] text-white/70">{f.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative text-[0.74rem] text-white/60">© {'2026'} Ziewise · Factory AI Console</div>
      </div>

      {/* ── 우측 로그인 폼 ── */}
      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-[380px]">
          {/* 모바일 로고 */}
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <span className="grid h-10 w-10 place-items-center rounded-xl text-[0.9rem] font-bold text-white" style={{ background: accent }}>{brand.logoText}</span>
            <span className="text-[1rem] font-semibold tracking-tight">{brand.appName}</span>
          </div>

          <div className="mb-6">
            <h2 className="text-[1.5rem] font-semibold tracking-tight">로그인</h2>
            <p className="mt-1 text-[0.86rem] text-[var(--fg-muted)]">계정으로 콘솔에 접속하세요.</p>
          </div>

          <form onSubmit={submit} className="grid gap-4">
            <label className="grid gap-1.5">
              <span className="text-[0.8rem] font-medium text-[var(--fg-muted)]">아이디</span>
              <div className={inputWrap}>
                <Icon name="user" size={16} className="text-[var(--fg-subtle)]" />
                <input value={username} onChange={(e) => setUsername(e.target.value)} autoFocus placeholder="아이디" className="auth-input w-full bg-transparent text-[0.9rem] outline-none placeholder:text-[var(--fg-subtle)]" />
              </div>
            </label>

            <label className="grid gap-1.5">
              <span className="text-[0.8rem] font-medium text-[var(--fg-muted)]">비밀번호</span>
              <div className={inputWrap}>
                <Icon name="lock" size={16} className="text-[var(--fg-subtle)]" />
                <input value={password} onChange={(e) => setPassword(e.target.value)} type={showPw ? 'text' : 'password'} placeholder="비밀번호" className="auth-input w-full bg-transparent text-[0.9rem] outline-none placeholder:text-[var(--fg-subtle)]" />
                <button type="button" onClick={() => setShowPw((v) => !v)} className="text-[var(--fg-subtle)] hover:text-[var(--fg)]"><Icon name={showPw ? 'eye-off' : 'eye'} size={16} /></button>
              </div>
            </label>

            {error ? <p className="flex items-center gap-1.5 text-[0.8rem] text-[var(--red)]"><Icon name="alert-circle" size={14} />{error}</p> : null}

            <button type="submit" className="mt-1 h-11 rounded-xl text-[0.92rem] font-semibold text-white shadow-[var(--shadow-sm)] transition-transform hover:-translate-y-px" style={{ background: accent }}>로그인</button>
          </form>

          {/* 데모 계정 안내 (고객 관리자만) */}
          <div className="mt-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5 text-[0.76rem] text-[var(--fg-muted)]">
            <div className="mb-1.5 flex items-center gap-1.5 font-semibold text-[var(--fg)]"><Icon name="info" size={13} />데모 계정</div>
            {customer ? (
              <button onClick={() => { setUsername(customer.username); setPassword(customer.password); }} className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-[var(--surface-2)]">
                <span>고객 관리자</span>
                <span className="tnum font-medium text-[var(--fg)]">{customer.username} / {customer.password}</span>
              </button>
            ) : null}
            <p className="mt-1.5 px-2 text-[0.7rem] text-[var(--fg-subtle)] break-keep">클릭하면 자동 입력됩니다. 데모 인증(로컬 저장)이며 실제 배포 시 백엔드 인증으로 대체됩니다.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
