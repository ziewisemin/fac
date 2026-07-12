/**
 * ============================================================================
 * 파일: src/modules/ai-models/assistant/components/RolePermissions.tsx
 * 목적: AI 비서 역할별 권한 매트릭스 카드 (+ 역할 CRUD)
 * 설명: 역할(일반 조회 사용자·관제자·정비/품질/안전/환경/AI 담당자·시스템 관리자)
 *       별로 읽을 수 있는 도메인, 초안 작성 가능 여부, 액션 실행 가능 여부, 승인
 *       권한, 데이터 범위(공장·라인)를 매트릭스로 보여준다. 헤더의 "역할 추가"와
 *       행 클릭(편집)으로 역할을 추가·수정·삭제할 수 있다. AI 비서는 사용자의
 *       역할 권한을 넘어서는 조회·실행을 하지 않는다.
 * 주요 export: RolePermissions
 * ============================================================================
 */
import { useState } from 'react';
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { Drawer } from '@/shared/ui/Drawer';
import { Toggle } from '@/shared/ui/Toggle';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { useAssistantStore } from '../store';
import { ROLE_DOMAINS, ROLE_PLANT_SCOPES, type Role } from '../mock';
import { HeadTitle } from './bits';

function Cap({ on }: { on: boolean }) {
  return on
    ? <Icon name="check-circle" size={16} className="text-[var(--green)]" />
    : <Icon name="minus" size={16} className="text-[var(--fg-subtle)]" />;
}

const columns: Column<Role>[] = [
  { header: '역할', className: 'text-left', cell: (r) => <span className="font-medium break-keep">{r.name}</span> },
  {
    header: '읽기 도메인', className: 'text-left min-w-[200px]', cell: (r) => (
      <div className="flex flex-wrap justify-center gap-1">
        {r.modules.length ? r.modules.map((m) => <span key={m} className="rounded-md bg-[var(--surface-2)] px-1.5 py-0.5 text-[0.72rem] font-medium text-[var(--fg-muted)]">{m}</span>) : <span className="text-[var(--fg-subtle)]">—</span>}
      </div>
    ),
  },
  { header: '초안 작성', cell: (r) => <Cap on={r.draftable} /> },
  { header: '액션 실행', cell: (r) => <Cap on={r.executable} /> },
  { header: '승인', cell: (r) => <Cap on={r.approvable} /> },
  { header: '데이터 범위', cell: (r) => <span className="whitespace-nowrap text-[0.78rem] text-[var(--fg-muted)] break-keep">{r.plants}</span> },
  { header: '', cell: () => <Icon name="chevron-right" size={15} className="text-[var(--fg-subtle)]" /> },
];

export function RolePermissions() {
  const roles = useAssistantStore((s) => s.data.roles);
  const openRoleEditor = useAssistantStore((s) => s.openRoleEditor);

  return (
    <Card className="flex flex-col">
      <CardHeader
        title={<HeadTitle icon="users">역할별 권한</HeadTitle>}
        actions={
          <button
            onClick={() => openRoleEditor('new')}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[0.78rem] font-semibold text-[var(--accent-fg)]"
            style={{ background: 'var(--accent)' }}
          >
            <Icon name="plus" size={14} />역할 추가
          </button>
        }
      />
      <CardBody className="p-0">
        <DataTable columns={columns} rows={roles} align="center" onRowClick={(r) => openRoleEditor(r.id)} />
        <p className="px-4 pb-3 pt-1 text-[0.72rem] text-[var(--fg-subtle)] break-keep">
          행을 클릭하면 권한을 편집할 수 있습니다. AI 비서는 요청자의 역할 권한을 넘어 조회·실행하지 않으며, 권한 밖 요청은 차단하고 사유를 안내합니다.
        </p>
      </CardBody>

      <RoleEditor />
    </Card>
  );
}

/** 빈 신규 역할 템플릿 */
const NEW_ROLE: Role = { id: '', name: '', modules: [], draftable: false, executable: false, approvable: false, plants: '현재 공장' };

/* ── 역할 편집 드로어 (추가·수정·삭제) ──────────────────────────────────────── */
function RoleEditor() {
  const roleEditor = useAssistantStore((s) => s.roleEditor);
  if (!roleEditor) return null;
  // roleEditor(id)가 바뀌면 폼 상태를 새로 초기화하도록 key로 remount
  return <RoleEditorForm key={roleEditor} editorId={roleEditor} />;
}

function RoleEditorForm({ editorId }: { editorId: string }) {
  const roles = useAssistantStore((s) => s.data.roles);
  const close = useAssistantStore((s) => s.closeRoleEditor);
  const saveRole = useAssistantStore((s) => s.saveRole);
  const deleteRole = useAssistantStore((s) => s.deleteRole);

  const isNew = editorId === 'new';
  const source = isNew ? NEW_ROLE : roles.find((r) => r.id === editorId) ?? NEW_ROLE;
  const [draft, setDraft] = useState<Role>(source);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const patch = (p: Partial<Role>) => setDraft((d) => ({ ...d, ...p }));
  const toggleDomain = (m: string) =>
    setDraft((d) => ({ ...d, modules: d.modules.includes(m) ? d.modules.filter((x) => x !== m) : [...d.modules, m] }));

  const nameOk = draft.name.trim().length > 0;

  const handleSave = () => {
    if (!nameOk) return;
    const toSave: Role = isNew ? { ...draft, id: `RL-${Date.now().toString(36)}` } : draft;
    saveRole(toSave);
  };

  const sel = 'h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[0.84rem] font-medium outline-none focus:border-[var(--border-strong)]';

  return (
    <Drawer
      open
      onClose={close}
      widthClass="w-[440px]"
      title={<span className="flex items-center gap-2"><Icon name="users" size={17} className="text-[var(--accent)]" />{isNew ? '역할 추가' : '역할 권한 편집'}</span>}
      subtitle={isNew ? '새 역할과 권한 범위를 정의합니다' : draft.name}
      footer={
        <div className="flex items-center justify-between gap-2">
          {/* 삭제 (기존 역할만) */}
          {!isNew ? (
            confirmDelete ? (
              <span className="flex items-center gap-1.5">
                <span className="text-[0.76rem] text-[var(--fg-muted)]">삭제할까요?</span>
                <button onClick={() => deleteRole(draft.id)} className="rounded-lg bg-[var(--red)] px-2.5 py-1.5 text-[0.78rem] font-semibold text-white">삭제</button>
                <button onClick={() => setConfirmDelete(false)} className="rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-[0.78rem] font-medium hover:bg-[var(--surface-2)]">취소</button>
              </span>
            ) : (
              <button onClick={() => setConfirmDelete(true)} className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-[0.78rem] font-medium text-[var(--red)] hover:bg-[var(--surface-2)]">
                <Icon name="trash-2" size={14} />역할 삭제
              </button>
            )
          ) : <span />}

          <span className="flex gap-2">
            <button onClick={close} className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-[0.82rem] font-medium hover:bg-[var(--surface-2)]">취소</button>
            <button
              onClick={handleSave}
              disabled={!nameOk}
              className="rounded-lg px-3.5 py-1.5 text-[0.82rem] font-semibold text-[var(--accent-fg)] disabled:cursor-not-allowed disabled:opacity-50"
              style={{ background: 'var(--accent)' }}
            >
              {isNew ? '추가' : '저장'}
            </button>
          </span>
        </div>
      }
    >
      <div className="grid gap-4">
        {/* 역할 이름 */}
        <label className="grid gap-1">
          <span className="text-[0.76rem] font-medium text-[var(--fg-muted)]">역할 이름</span>
          <input
            value={draft.name}
            onChange={(e) => patch({ name: e.target.value })}
            placeholder="예: 야간 관제자"
            className={sel}
          />
        </label>

        {/* 읽기 도메인 (다중 선택) */}
        <div className="grid gap-1.5">
          <span className="text-[0.76rem] font-medium text-[var(--fg-muted)]">읽기 도메인</span>
          <div className="flex flex-wrap gap-1.5">
            {ROLE_DOMAINS.map((m) => {
              const on = draft.modules.includes(m);
              return (
                <button
                  key={m}
                  onClick={() => toggleDomain(m)}
                  className={cn(
                    'rounded-lg border px-2.5 py-1.5 text-[0.78rem] font-medium transition-colors',
                    on ? 'border-transparent text-[var(--accent-fg)]' : 'border-[var(--border)] text-[var(--fg-muted)] hover:bg-[var(--surface-2)]',
                  )}
                  style={on ? { background: 'var(--accent)' } : undefined}
                >
                  {m}
                </button>
              );
            })}
          </div>
        </div>

        {/* 권한 토글 */}
        <div className="grid gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
          <PermRow label="초안 작성" note="보고서·작업 지시 등 초안 생성" on={draft.draftable} onChange={() => patch({ draftable: !draft.draftable })} />
          <PermRow label="액션 실행" note="확인·승인 절차를 거친 실제 실행" on={draft.executable} onChange={() => patch({ executable: !draft.executable })} />
          <PermRow label="승인 권한" note="타인 요청을 승인할 수 있음" on={draft.approvable} onChange={() => patch({ approvable: !draft.approvable })} />
        </div>

        {/* 데이터 범위 */}
        <label className="grid gap-1">
          <span className="text-[0.76rem] font-medium text-[var(--fg-muted)]">데이터 범위</span>
          <select value={draft.plants} onChange={(e) => patch({ plants: e.target.value })} className={sel}>
            {(ROLE_PLANT_SCOPES.includes(draft.plants) ? ROLE_PLANT_SCOPES : [draft.plants, ...ROLE_PLANT_SCOPES]).map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </label>

        {!nameOk ? <p className="text-[0.72rem] text-[var(--amber)]">역할 이름을 입력하세요.</p> : null}
      </div>
    </Drawer>
  );
}

function PermRow({ label, note, on, onChange }: { label: string; note: string; on: boolean; onChange: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <div className="text-[0.82rem] font-medium">{label}</div>
        <div className="text-[0.7rem] text-[var(--fg-subtle)] break-keep">{note}</div>
      </div>
      <Toggle checked={on} label={label} onChange={onChange} />
    </div>
  );
}
