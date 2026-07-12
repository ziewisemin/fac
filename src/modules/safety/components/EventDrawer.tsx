/**
 * ============================================================================
 * 파일: src/modules/safety/components/EventDrawer.tsx
 * 목적: 안전 이벤트 상세 드로어
 * 설명: 이벤트 영상(원본/AI 판정 전환) + 유형별 AI 감지 상세 + 처리 이력 타임라인
 *       + 대응 액션(확인·배정·현장 확인·방송·비상 연락·작업 지시·에스컬레이션·
 *       오탐·종료·사고 기록·메모)을 한 화면에서 제공한다.
 *       조치 모달은 드로어를 유지한 채 위에 겹쳐 열린다.
 * 주요 export: EventDrawer
 * ============================================================================
 */
import { useState } from 'react';
import { Drawer } from '@/shared/ui/Drawer';
import { Modal } from '@/shared/ui/Modal';
import { StatusPill } from '@/shared/ui/StatusPill';
import { Icon } from '@/shared/ui/Icon';
import { cn } from '@/shared/utils/cn';
import { useSafetyStore, type ModalKind } from '../store';
import { SEVERITY, EVENT_STATUS, EVENT_TYPE } from '../mock';
import { VideoFrame } from './LiveView';

function KV({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-0.5">
      <span className="text-[0.72rem] text-[var(--fg-subtle)]">{label}</span>
      <span className="text-[0.84rem] font-medium">{value}</span>
    </div>
  );
}

function Act({ label, icon, accent, disabled, onClick }: { label: string; icon: string; accent?: boolean; disabled?: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={accent ? { background: 'var(--accent)', color: 'var(--accent-fg)' } : undefined}
      className={cn('inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-[0.8rem] font-medium disabled:opacity-50', !accent && 'border border-[var(--border)] hover:bg-[var(--surface-2)]')}
    >
      <Icon name={icon} size={14} strokeWidth={2} />
      {label}
    </button>
  );
}

export function EventDrawer() {
  const id = useSafetyStore((s) => s.drawerEventId);
  const events = useSafetyStore((s) => s.data.events);
  const cameras = useSafetyStore((s) => s.data.cameras);
  const visionDown = useSafetyStore((s) => s.data.visionDown);
  const broadcastDown = useSafetyStore((s) => s.data.broadcastDown);
  const close = useSafetyStore((s) => s.closeEvent);
  const openModal = useSafetyStore((s) => s.openModal);
  const openVideoModal = useSafetyStore((s) => s.openVideoModal);
  const updateEvent = useSafetyStore((s) => s.updateEvent);
  const appendHistory = useSafetyStore((s) => s.appendHistory);
  const notify = useSafetyStore((s) => s.notify);
  const [view, setView] = useState<'ai' | 'original'>('ai');

  const e = events.find((x) => x.id === id);
  if (!e) return null;
  const sev = SEVERITY[e.severity];
  const st = EVENT_STATUS[e.status];
  const type = EVENT_TYPE[e.type];
  const cam = cameras.find((c) => c.id === e.camera);
  const open = (kind: ModalKind) => openModal(kind, { eventId: e.id });

  /** 확인 처리 — 폼 없이 즉시 상태 변경 */
  const confirm = () => {
    updateEvent(e.id, { status: 'confirmed' });
    appendHistory(e.id, '관제 확인', '관제');
    notify('확인 처리되었습니다.');
  };

  return (
    <Drawer
      open onClose={close}
      title={
        <span className="flex items-center gap-2">
          <Icon name={type.icon} size={17} style={{ color: `var(--${type.tone})` }} />
          {e.detail}
          <StatusPill tone={sev.tone as never}>{sev.label}</StatusPill>
          <StatusPill tone={st.tone as never}>{st.label}</StatusPill>
        </span>
      }
      subtitle={`${e.time} 발생 · ${e.zone} · ${e.camera}`}
      footer={
        <div className="grid grid-cols-2 gap-2">
          <Act label="확인 처리" icon="check-circle" onClick={confirm} />
          <Act label="담당자 배정" icon="user" onClick={() => open('assign')} />
          <Act label="현장 확인 요청" icon="map-pin" onClick={() => open('fieldCheck')} />
          <Act label="현장 방송" icon="megaphone" disabled={broadcastDown} onClick={() => open('broadcast')} />
          <Act label="비상 연락" icon="phone" onClick={() => open('emergencyCall')} />
          <Act label="작업 지시 생성" icon="clipboard-list" accent onClick={() => open('workorder')} />
          <Act label="에스컬레이션" icon="siren" onClick={() => open('escalate')} />
          <Act label="오탐 등록" icon="brain-circuit" onClick={() => open('falsePositive')} />
          <Act label="사고·Near Miss 기록" icon="file-text" onClick={() => open('incident')} />
          <Act label="종료 처리" icon="x" onClick={() => open('close')} />
        </div>
      }
    >
      {/* 영상 (원본/AI 판정 전환) */}
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[0.82rem] font-semibold">이벤트 영상</span>
        <div className="inline-flex rounded-lg bg-[var(--surface-2)] p-0.5">
          {([['ai', 'AI 판정'], ['original', '원본']] as const).map(([vid, label]) => (
            <button key={vid} onClick={() => setView(vid)} className={cn('rounded-md px-2 py-0.5 text-[0.72rem] font-medium', view === vid ? 'bg-[var(--surface)] text-[var(--fg)] shadow-[var(--shadow-sm)]' : 'text-[var(--fg-muted)]')}>
              {label}
            </button>
          ))}
        </div>
      </div>
      {/* 클릭 시 영상 크게 보기 모달 */}
      <button onClick={() => openVideoModal(e.id)} className="group relative block w-full" aria-label="영상 크게 보기">
        <VideoFrame event={e} view={view} showBoxes showRoi aiDown={visionDown} delaySec={cam?.delaySec} />
        <span className="pointer-events-none absolute right-2 top-2 inline-flex items-center gap-1 rounded-md bg-black/55 px-1.5 py-0.5 text-[0.62rem] font-medium text-white opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100">
          <Icon name="maximize-2" size={11} />크게 보기
        </span>
      </button>
      {e.clip ? (
        <button onClick={() => notify('이벤트 전후 클립을 재생합니다. (Mock)')} className="mt-1.5 w-full rounded-lg border border-[var(--border)] px-3 py-1.5 text-[0.78rem] font-medium hover:bg-[var(--surface-2)]">
          이벤트 전후 클립 재생
        </button>
      ) : (
        <div className="mt-1.5 text-center text-[0.72rem] text-[var(--fg-subtle)]">저장된 이벤트 클립이 없습니다.</div>
      )}

      {/* 상세 정보 */}
      <div className="mt-3 grid grid-cols-2 gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
        <KV label="카메라" value={e.camera} />
        <KV label="AI 신뢰도" value={`${e.aiConfidence}%`} />
        <KV label="구역" value={e.zone} />
        <KV label="담당자" value={e.assignee ?? '미지정'} />
        {e.trackId ? <KV label="작업자 추적 ID" value={e.trackId} /> : null}
        {cam ? <KV label="마지막 프레임" value={cam.lastFrame} /> : null}
      </div>

      {/* 유형별 AI 감지 상세 */}
      <div className="mt-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
        <div className="mb-2 text-[0.82rem] font-semibold">AI 감지 상세 · {type.label}</div>
        <ul className="grid gap-1">
          {e.aiFacts.map((f, i) => (
            <li key={i} className="flex items-center justify-between rounded-md bg-[var(--surface-2)] px-2 py-1 text-[0.8rem]">
              <span className="text-[var(--fg-muted)]">{f.label}</span>
              <span className="tnum font-medium">{f.value}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* 처리 이력 타임라인 */}
      <div className="mt-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
        <div className="mb-2 text-[0.82rem] font-semibold">처리 이력</div>
        <ul className="grid gap-0.5">
          {e.history.map((h, i) => {
            const last = i === e.history.length - 1;
            return (
              <li key={i} className="flex gap-2.5">
                <div className="flex flex-col items-center">
                  <span className={cn('mt-1 h-2 w-2 shrink-0 rounded-full', last ? 'bg-[var(--accent)]' : 'bg-[var(--fg-subtle)]')} />
                  {!last ? <span className="w-px flex-1 bg-[var(--border)]" /> : null}
                </div>
                <div className="pb-2 text-[0.8rem]">
                  <span className="tnum mr-2 text-[var(--fg-subtle)]">{h.time}</span>
                  <span className={cn(last && 'font-medium')}>{h.label}</span>
                  {h.by ? <span className="ml-1.5 text-[0.72rem] text-[var(--fg-subtle)]">{h.by}</span> : null}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </Drawer>
  );
}

/* ── 이벤트 영상 크게 보기 모달 (드로어 위에 겹쳐 열림) ──────────────────── */

export function EventVideoModal() {
  const id = useSafetyStore((s) => s.videoModalId);
  const events = useSafetyStore((s) => s.data.events);
  const cameras = useSafetyStore((s) => s.data.cameras);
  const visionDown = useSafetyStore((s) => s.data.visionDown);
  const close = useSafetyStore((s) => s.closeVideoModal);
  const [view, setView] = useState<'ai' | 'original'>('ai');

  const e = events.find((x) => x.id === id);
  if (!e) return null;
  const sev = SEVERITY[e.severity];
  const type = EVENT_TYPE[e.type];
  const cam = cameras.find((c) => c.id === e.camera);

  return (
    <Modal
      open onClose={close} widthClass="w-[1100px]" bodyMaxHeight="86vh"
      title={
        <span className="flex items-center gap-2">
          <Icon name={type.icon} size={16} style={{ color: `var(--${type.tone})` }} />
          {e.detail}
          <StatusPill tone={sev.tone as never}>{sev.label}</StatusPill>
          <span className="text-[0.82rem] font-medium text-[var(--fg-muted)]">· {e.camera} · {e.zone}</span>
        </span>
      }
    >
      <div className="grid gap-3">
        <div className="flex items-center justify-between">
          <span className="tnum text-[0.78rem] text-[var(--fg-muted)]">{e.time} 발생 · AI 신뢰도 {e.aiConfidence}%{cam ? ` · 마지막 프레임 ${cam.lastFrame}` : ''}</span>
          <div className="inline-flex rounded-lg bg-[var(--surface-2)] p-0.5">
            {([['ai', 'AI 판정'], ['original', '원본']] as const).map(([vid, label]) => (
              <button key={vid} onClick={() => setView(vid)} className={cn('rounded-md px-3 py-1 text-[0.78rem] font-medium', view === vid ? 'bg-[var(--surface)] text-[var(--fg)] shadow-[var(--shadow-sm)]' : 'text-[var(--fg-muted)]')}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <VideoFrame event={e} view={view} showBoxes showRoi aiDown={visionDown} delaySec={cam?.delaySec} />
        <div className="text-[0.72rem] text-[var(--fg-subtle)]">
          {view === 'ai' ? 'AI가 감지한 영역(작업자·위험 대상)과 위험구역 ROI가 표시됩니다.' : '원본 영상입니다.'} · 실제 스트림 연결 전 목업 화면입니다.
        </div>
      </div>
    </Modal>
  );
}
