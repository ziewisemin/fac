/**
 * ============================================================================
 * 파일: src/modules/system-admin/pages/UsersPage.tsx
 * 목적: 계정 관리 (2계층 — 플랫폼/고객)
 * 설명:
 *   - 로그인 계정의 계층에 따라 보이는 범위가 다르다.
 *     · 플랫폼 관리자(공급사): 모든 계정(플랫폼+고객)을 보고, 플랫폼/고객 계정을
 *       생성·수정·삭제한다. "우리가 쓸 계정"과 "고객사에 전달할 계정"을 여기서 만든다.
 *     · 고객 관리자: 고객 계정만 보이며, 플랫폼 계정은 목록에 나타나지 않는다.
 *   - 비밀번호는 데모 목적상 로컬에 저장하며, 플랫폼 관리자는 표에서 확인·전달할 수
 *     있다. 실제 배포에서는 백엔드 인증(해시·발급)으로 대체한다.
 * 주요 export: UsersPage (default)
 * ============================================================================
 */
import { useState } from 'react';
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { StatusPill } from '@/shared/ui/StatusPill';
import { Modal } from '@/shared/ui/Modal';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { useSessionStore } from '@/core/auth/sessionStore';
import { useAccountStore, type Account, type Tier } from '@/core/auth/accountStore';

const CUSTOMER_ROLES = ['관리자', '관제자', '보전팀', '품질팀', '안전관리', '환경팀', '운영팀', '일반 사용자'];

function TierBadge({ tier }: { tier: Tier }) {
  return tier === 'platform'
    ? <StatusPill tone="violet">플랫폼</StatusPill>
    : <StatusPill tone="blue">고객</StatusPill>;
}

export default function UsersPage() {
  const accountId = useSessionStore((s) => s.accountId);
  const accounts = useAccountStore((s) => s.accounts);
  const removeAccount = useAccountStore((s) => s.removeAccount);
  const me = accounts.find((a) => a.id === accountId);
  const isPlatform = me?.tier === 'platform';

  const [editing, setEditing] = useState<Account | 'new' | null>(null);
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});

  // 고객 관리자에게는 플랫폼 계정을 숨긴다.
  const rows = isPlatform ? accounts : accounts.filter((a) => a.tier === 'customer');

  const columns: Column<Account>[] = [
    { header: '계정(ID)', cell: (a) => <span className="tnum font-medium">{a.username}</span> },
    { header: '이름', cell: (a) => a.name },
    ...(isPlatform ? [{ header: '계층', cell: (a: Account) => <TierBadge tier={a.tier} /> }] : []),
    { header: '역할', cell: (a) => a.role },
    { header: '접근 범위', cell: (a) => <span className="text-[var(--fg-muted)]">{a.scope}</span> },
    ...(isPlatform ? [{ header: '비밀번호', cell: (a: Account) => (
      <button onClick={(e) => { e.stopPropagation(); setRevealed((r) => ({ ...r, [a.id]: !r[a.id] })); }} className="inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 text-[0.78rem] hover:bg-[var(--surface-2)]" title="클릭하여 표시/숨김">
        <span className="tnum">{revealed[a.id] ? a.password : '••••••••'}</span>
        <Icon name={revealed[a.id] ? 'eye-off' : 'eye'} size={13} className="text-[var(--fg-subtle)]" />
      </button>
    ) }] : []),
    { header: '상태', cell: (a) => <StatusPill tone={a.status === '활성' ? 'green' : 'neutral'}>{a.status}</StatusPill> },
    { header: '', cell: (a) => (
      <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
        <button onClick={() => setEditing(a)} className="grid h-7 w-7 place-items-center rounded-md text-[var(--fg-muted)] hover:bg-[var(--surface-2)]" title="편집"><Icon name="pencil" size={13} /></button>
        {a.id !== me?.id ? <button onClick={() => removeAccount(a.id)} className="grid h-7 w-7 place-items-center rounded-md text-[var(--red)] hover:bg-[var(--surface-2)]" title="삭제"><Icon name="trash-2" size={13} /></button> : null}
      </div>
    ) },
  ];

  return (
    <div className="grid gap-4">
      {isPlatform ? (
        <div className="flex items-start gap-2.5 rounded-xl border border-[var(--violet)]/40 bg-[var(--violet-soft)] px-4 py-2.5 text-[0.82rem] break-keep">
          <Icon name="shield" size={16} className="mt-0.5 shrink-0 text-[var(--violet)]" />
          <span><span className="font-semibold text-[var(--violet)]">플랫폼 관리자</span> — 공급사 전용 화면입니다. 플랫폼 계정과 고객 계정을 만들고, 고객에게 전달할 아이디·비밀번호를 여기서 발급합니다. 플랫폼 계정은 고객 화면에 표시되지 않습니다.</span>
        </div>
      ) : null}

      <Card>
        <CardHeader
          title="계정 관리"
          actions={<button onClick={() => setEditing('new')} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[0.8rem] font-semibold text-[var(--accent-fg)]" style={{ background: 'var(--accent)' }}><Icon name="plus" size={14} />계정 추가</button>}
        />
        <CardBody className="p-1">
          <DataTable columns={columns} rows={rows} align="center" onRowClick={(a) => setEditing(a)} />
        </CardBody>
      </Card>

      {editing ? <AccountEditor account={editing === 'new' ? null : editing} canPlatform={!!isPlatform} onClose={() => setEditing(null)} /> : null}
    </div>
  );
}

/* ── 계정 편집/생성 모달 ─────────────────────────────────────────────────────── */
const EMPTY: Omit<Account, 'id'> = { username: '', password: '', name: '', tier: 'customer', role: '관리자', scope: '전체', status: '활성' };

function AccountEditor({ account, canPlatform, onClose }: { account: Account | null; canPlatform: boolean; onClose: () => void }) {
  const add = useAccountStore((s) => s.addAccount);
  const update = useAccountStore((s) => s.updateAccount);
  const [d, setD] = useState<Omit<Account, 'id'>>(account ?? EMPTY);
  const [showPw, setShowPw] = useState(false);
  const patch = (p: Partial<Account>) => setD((x) => ({ ...x, ...p }));

  const isNew = !account;
  const ok = d.username.trim().length > 0 && d.password.trim().length > 0 && d.name.trim().length > 0;
  const sel = 'h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[0.84rem] outline-none focus:border-[var(--border-strong)]';

  const save = () => {
    const roleForTier = d.tier === 'platform' ? '플랫폼 관리자' : d.role === '플랫폼 관리자' ? '관리자' : d.role;
    const payload = { ...d, role: roleForTier };
    if (isNew) add(payload); else update(account!.id, payload);
    onClose();
  };

  return (
    <Modal open onClose={onClose} widthClass="w-[460px]" title={isNew ? '계정 추가' : '계정 편집'}
      footer={<>
        <button onClick={onClose} className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-[0.84rem] font-medium hover:bg-[var(--surface-2)]">취소</button>
        <button onClick={save} disabled={!ok} className="rounded-lg px-3.5 py-2 text-[0.84rem] font-semibold text-[var(--accent-fg)] disabled:opacity-40" style={{ background: 'var(--accent)' }}>{isNew ? '생성' : '저장'}</button>
      </>}>
      <div className="grid gap-3">
        {/* 계층 (플랫폼 관리자만) */}
        {canPlatform ? (
          <div className="grid gap-1">
            <span className="text-[0.76rem] font-medium text-[var(--fg-muted)]">계층</span>
            <div className="inline-flex overflow-hidden rounded-lg border border-[var(--border)]">
              {(['customer', 'platform'] as Tier[]).map((t) => (
                <button key={t} onClick={() => patch({ tier: t })} className={cn('flex-1 px-3 py-1.5 text-[0.8rem] font-medium', d.tier === t ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'hover:bg-[var(--surface-2)]')}>
                  {t === 'platform' ? '플랫폼(공급사)' : '고객'}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <label className="grid gap-1"><span className="text-[0.76rem] font-medium text-[var(--fg-muted)]">이름</span><input value={d.name} onChange={(e) => patch({ name: e.target.value })} placeholder="사용자 이름" className={sel} /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="grid gap-1"><span className="text-[0.76rem] font-medium text-[var(--fg-muted)]">아이디</span><input value={d.username} onChange={(e) => patch({ username: e.target.value })} placeholder="로그인 ID" className={sel} /></label>
          <label className="grid gap-1"><span className="text-[0.76rem] font-medium text-[var(--fg-muted)]">비밀번호</span>
            <div className="flex h-9 items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5">
              <input value={d.password} onChange={(e) => patch({ password: e.target.value })} type={showPw ? 'text' : 'password'} placeholder="비밀번호" className="w-full bg-transparent text-[0.84rem] outline-none" />
              <button type="button" onClick={() => setShowPw((v) => !v)} className="text-[var(--fg-subtle)] hover:text-[var(--fg)]"><Icon name={showPw ? 'eye-off' : 'eye'} size={14} /></button>
            </div>
          </label>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="grid gap-1"><span className="text-[0.76rem] font-medium text-[var(--fg-muted)]">역할</span>
            {d.tier === 'platform'
              ? <input value="플랫폼 관리자" disabled className={cn(sel, 'opacity-60')} />
              : <select value={d.role} onChange={(e) => patch({ role: e.target.value })} className={sel}>{CUSTOMER_ROLES.map((r) => <option key={r}>{r}</option>)}</select>}
          </label>
          <label className="grid gap-1"><span className="text-[0.76rem] font-medium text-[var(--fg-muted)]">접근 범위</span><input value={d.scope} onChange={(e) => patch({ scope: e.target.value })} placeholder="예: 구지 3공장" className={sel} /></label>
        </div>
        <label className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2">
          <span className="text-[0.82rem] font-medium">활성 상태</span>
          <button onClick={() => patch({ status: d.status === '활성' ? '비활성' : '활성' })} className={cn('h-6 w-11 rounded-full transition-colors', d.status === '활성' ? 'bg-[var(--accent)]' : 'bg-[var(--surface-2)]')}>
            <span className={cn('block h-5 w-5 rounded-full bg-white transition-transform', d.status === '활성' ? 'translate-x-5' : 'translate-x-0.5')} />
          </button>
        </label>

        {d.tier === 'platform' ? <p className="flex items-start gap-1.5 text-[0.72rem] text-[var(--violet)] break-keep"><Icon name="shield" size={12} className="mt-0.5 shrink-0" />플랫폼 계정은 모듈 설정·브랜딩·연동에 접근하며, 고객 계정 목록에는 표시되지 않습니다.</p> : null}
        <p className="flex items-start gap-1.5 text-[0.7rem] text-[var(--fg-subtle)] break-keep"><Icon name="info" size={12} className="mt-0.5 shrink-0" />데모 인증(로컬 저장)입니다. 실제 배포 시 백엔드 인증으로 대체됩니다.</p>
      </div>
    </Modal>
  );
}
