/**
 * ============================================================================
 * 파일: src/modules/ai-models/assistant/components/ApprovalPolicy.tsx
 * 목적: AI 비서 승인 정책 카드
 * 설명: 승인이 필요한 액션별 승인자 역할·승인 단계를 편집하고, 승인 유효시간(±),
 *       승인 후 재확인·실패 시 자동 취소·2단계(고위험) 승인·긴급 승인 경로를
 *       토글로 설정한다. 승인 대상 액션 목록은 액션 정책(관리자 승인 후)에서
 *       파생되어 정합을 유지하며, 여기서는 각 액션의 승인자·단계·유효시간을 바꾼다.
 * 주요 export: ApprovalPolicy
 * ============================================================================
 */
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { useAssistantStore } from '../store';
import { APPROVER_ROLES, APPROVAL_LEVELS, type ApprovalLevel } from '../mock';
import { ToggleRow, SubHead, HeadTitle } from './bits';

const SEL = 'h-8 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 text-[0.78rem] font-medium outline-none focus:border-[var(--border-strong)]';

/** 승인자 역할 선택 (현재 값이 옵션에 없어도 유지) */
function ApproverSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const opts = APPROVER_ROLES.includes(value) ? APPROVER_ROLES : [value, ...APPROVER_ROLES];
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className={cn(SEL, 'w-full')}>
      {opts.map((r) => <option key={r} value={r}>{r}</option>)}
    </select>
  );
}

/** 승인 단계 세그먼트 컨트롤 (1단계 / 2단계 / 사용 안함) */
function LevelSeg({ value, onPick }: { value: ApprovalLevel; onPick: (v: ApprovalLevel) => void }) {
  return (
    <div className="inline-flex overflow-hidden rounded-lg border border-[var(--border)]">
      {APPROVAL_LEVELS.map((lv) => {
        const active = value === lv;
        return (
          <button
            key={lv}
            onClick={() => onPick(lv)}
            className={cn(
              'whitespace-nowrap px-2.5 py-1.5 text-[0.76rem] font-medium transition-colors',
              active
                ? lv === '2단계'
                  ? 'bg-[var(--amber)] text-white'
                  : lv === '사용 안함'
                    ? 'bg-[var(--fg-muted)] text-[var(--bg)]'
                    : 'bg-[var(--accent)] text-[var(--accent-fg)]'
                : 'text-[var(--fg-muted)] hover:bg-[var(--surface-2)]',
            )}
          >
            {lv}
          </button>
        );
      })}
    </div>
  );
}

export function ApprovalPolicy() {
  const approval = useAssistantStore((s) => s.data.approval);
  const toggleApproval = useAssistantStore((s) => s.toggleApproval);
  const setApprovalValid = useAssistantStore((s) => s.setApprovalValid);
  const setApprover = useAssistantStore((s) => s.setApprover);

  return (
    <Card className="flex flex-col">
      <CardHeader title={<HeadTitle icon="shield-check">승인 정책</HeadTitle>} />
      <CardBody className="grid gap-4 lg:grid-cols-2">
        {/* 왼쪽: 액션별 승인자 · 단계 (편집) */}
        <div>
          <SubHead icon="users">액션별 승인자 · 단계</SubHead>
          <div className="grid gap-1.5">
            {approval.approvers.map((a) => {
              const noApproval = a.level === '사용 안함';
              return (
              <div key={a.actionId} className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-[0.84rem] font-medium break-keep">{a.action}</div>
                  <span className="tnum shrink-0 text-[0.68rem] text-[var(--fg-subtle)]">{a.actionId}</span>
                </div>
                <div className="mt-2 flex flex-wrap items-end gap-2">
                  {/* 승인자 (단계에 따라) */}
                  {noApproval ? (
                    <label className="grid min-w-[140px] flex-1 gap-1">
                      <span className="text-[0.68rem] font-medium text-[var(--fg-subtle)]">승인자</span>
                      <div className={cn(SEL, 'flex w-full items-center text-[var(--fg-subtle)]')}>승인 없이 진행</div>
                    </label>
                  ) : a.level === '2단계' ? (
                    <>
                      <label className="grid min-w-[130px] flex-1 gap-1">
                        <span className="text-[0.68rem] font-medium text-[var(--fg-subtle)]">1차 승인자</span>
                        <ApproverSelect value={a.approverRole} onChange={(v) => setApprover(a.actionId, { approverRole: v })} />
                      </label>
                      <label className="grid min-w-[130px] flex-1 gap-1">
                        <span className="text-[0.68rem] font-medium text-[var(--fg-subtle)]">2차 승인자</span>
                        <ApproverSelect value={a.approverRole2 ?? '관리자'} onChange={(v) => setApprover(a.actionId, { approverRole2: v })} />
                      </label>
                    </>
                  ) : (
                    <label className="grid min-w-[140px] flex-1 gap-1">
                      <span className="text-[0.68rem] font-medium text-[var(--fg-subtle)]">승인자</span>
                      <ApproverSelect value={a.approverRole} onChange={(v) => setApprover(a.actionId, { approverRole: v })} />
                    </label>
                  )}
                  {/* 승인 단계 */}
                  <div className="grid gap-1">
                    <span className="text-[0.68rem] font-medium text-[var(--fg-subtle)]">승인 단계</span>
                    <LevelSeg value={a.level} onPick={(lv) => setApprover(a.actionId, { level: lv, ...(lv === '2단계' && !a.approverRole2 ? { approverRole2: '관리자' } : {}) })} />
                  </div>
                </div>
              </div>
              );
            })}
          </div>
        </div>

        {/* 오른쪽: 승인 유효시간(위) + 승인 옵션(아래) */}
        <div className="grid content-start gap-4">
          {/* 승인 유효시간 (± 조정) */}
          <div>
            <SubHead icon="clock">승인 유효시간</SubHead>
            <div className="flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5">
              <button
                onClick={() => setApprovalValid(approval.validMinutes - 5)}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-md border border-[var(--border)] hover:bg-[var(--surface-2)]"
                aria-label="유효시간 감소"
              >
                <Icon name="minus" size={14} />
              </button>
              <div className="flex flex-1 items-baseline justify-center gap-1">
                <span className="tnum text-[1.15rem] font-semibold">{approval.validMinutes}</span>
                <span className="text-[0.8rem] text-[var(--fg-muted)]">분 이내 미승인 시 자동 만료</span>
              </div>
              <button
                onClick={() => setApprovalValid(approval.validMinutes + 5)}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-md border border-[var(--border)] hover:bg-[var(--surface-2)]"
                aria-label="유효시간 증가"
              >
                <Icon name="plus" size={14} />
              </button>
            </div>
          </div>

          {/* 승인 옵션 */}
          <div>
            <SubHead icon="sliders-horizontal">승인 옵션</SubHead>
            <div className="grid gap-1.5 sm:grid-cols-2">
              <ToggleRow label="승인 후 재확인" on={approval.reconfirm} note="실행 직전 승인 재확인" onChange={() => toggleApproval('reconfirm')} />
              <ToggleRow label="실패 시 자동 취소" on={approval.autoCancelOnFail} note="실행 실패 시 요청 취소" onChange={() => toggleApproval('autoCancelOnFail')} />
              <ToggleRow label="2단계 승인(고위험)" on={approval.twoStep} note="영향 범위 큰 액션은 2인 승인" onChange={() => toggleApproval('twoStep')} />
              <ToggleRow label="긴급 승인 경로" on={approval.emergency} note="안전 긴급 시 단축 승인" onChange={() => toggleApproval('emergency')} />
            </div>
          </div>
        </div>
      </CardBody>
    </Card>
  );
}
