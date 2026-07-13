/**
 * ============================================================================
 * 파일: src/modules/ai-models/assistant/components/ModelSettings.tsx
 * 목적: AI 비서 LLM·모델 설정 카드
 * 설명: 기본 모델·폴백 모델·응답 언어·응답 길이·창의성(temperature)·유지 대화 수·
 *       응답 최대 토큰을 설정한다. 창의성이 높을수록 다양성이 커지지만 사실성이
 *       낮아질 수 있으므로 운영 기본값은 낮게 둔다. (실제 연결 시 LLM 게이트웨이 파라미터로 전달)
 * 주요 export: ModelSettings
 * ============================================================================
 */
import { Card, CardHeader, CardBody } from '@/shared/ui/Card';
import { Icon } from '@/shared/ui/Icon';
import { useAssistantStore } from '../store';
import { HeadTitle } from './bits';
import type { RespLang, Verbosity } from '../mock';

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="grid gap-1">
      <span className="text-[0.76rem] font-medium text-[var(--fg-muted)]">{label}{hint ? <span className="ml-1 text-[0.68rem] font-normal text-[var(--fg-subtle)]">{hint}</span> : null}</span>
      {children}
    </label>
  );
}

function Seg<T extends string>({ value, options, onPick }: { value: T; options: T[]; onPick: (v: T) => void }) {
  return (
    <div className="flex w-full divide-x divide-[var(--border)] overflow-hidden rounded-lg border border-[var(--border)]">
      {options.map((o) => (
        <button key={o} onClick={() => onPick(o)} className={`flex-1 px-2 py-1.5 text-center text-[0.78rem] font-medium transition-colors ${value === o ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'hover:bg-[var(--surface-2)]'}`}>{o}</button>
      ))}
    </div>
  );
}

export function ModelSettings() {
  const model = useAssistantStore((s) => s.data.model);
  const setModel = useAssistantStore((s) => s.setModel);
  const sel = 'h-9 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[0.82rem] font-medium outline-none focus:border-[var(--border-strong)]';

  return (
    <Card className="flex flex-col">
      <CardHeader title={<HeadTitle icon="cpu">LLM·모델 설정</HeadTitle>} actions={<span className="tnum text-[0.72rem] text-[var(--fg-subtle)]">{model.model}</span>} />
      <CardBody className="grid gap-3.5">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="기본 모델">
            <select value={model.model} onChange={(e) => setModel({ model: e.target.value })} className={sel}>
              {model.models.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </Field>
          <Field label="폴백 모델" hint="장애 시 자동 대체">
            <select value={model.fallback} onChange={(e) => setModel({ fallback: e.target.value })} className={sel}>
              {model.models.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </Field>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="응답 언어">
            <Seg<RespLang> value={model.language} options={['한국어', 'English', '자동']} onPick={(v) => setModel({ language: v })} />
          </Field>
          <Field label="응답 길이">
            <Seg<Verbosity> value={model.verbosity} options={['간결', '보통', '상세']} onPick={(v) => setModel({ verbosity: v })} />
          </Field>
        </div>

        {/* 창의성 (temperature) */}
        <Field label="창의성 (temperature)" hint="낮을수록 일관·사실적">
          <div className="flex items-center gap-3">
            <input type="range" min={0} max={100} step={5} value={model.temperature} onChange={(e) => setModel({ temperature: Number(e.target.value) })} className="flex-1 accent-[var(--accent)]" aria-label="창의성" />
            <span className="tnum w-16 text-right text-[0.82rem] font-semibold" style={{ color: model.temperature > 60 ? 'var(--amber)' : 'var(--fg)' }}>{model.temperature}%</span>
          </div>
          {model.temperature > 60 ? <span className="flex items-center gap-1 text-[0.7rem] text-[var(--amber)]"><Icon name="alert-triangle" size={11} />운영 환경에서는 사실성을 위해 낮은 값을 권장합니다.</span> : null}
        </Field>

        {/* 다양성 (top-p) */}
        <Field label="다양성 (top-p)" hint="낮을수록 예측 가능">
          <div className="flex items-center gap-3">
            <input type="range" min={0} max={100} step={5} value={model.topP} onChange={(e) => setModel({ topP: Number(e.target.value) })} className="flex-1 accent-[var(--accent)]" aria-label="다양성" />
            <span className="tnum w-16 text-right text-[0.82rem] font-semibold">{model.topP}%</span>
          </div>
        </Field>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="유지 대화 수" hint="컨텍스트 길이">
            <div className="flex items-center gap-2">
              <button onClick={() => setModel({ contextTurns: Math.max(2, model.contextTurns - 2) })} className="grid h-8 w-8 place-items-center rounded-md border border-[var(--border)] hover:bg-[var(--surface-2)]"><Icon name="minus" size={13} /></button>
              <span className="tnum flex-1 text-center text-[0.9rem] font-semibold">{model.contextTurns}<span className="ml-0.5 text-[0.7rem] font-normal text-[var(--fg-muted)]">턴</span></span>
              <button onClick={() => setModel({ contextTurns: model.contextTurns + 2 })} className="grid h-8 w-8 place-items-center rounded-md border border-[var(--border)] hover:bg-[var(--surface-2)]"><Icon name="plus" size={13} /></button>
            </div>
          </Field>
          <Field label="응답 최대 토큰">
            <div className="flex items-center gap-2">
              <button onClick={() => setModel({ maxTokens: Math.max(200, model.maxTokens - 200) })} className="grid h-8 w-8 place-items-center rounded-md border border-[var(--border)] hover:bg-[var(--surface-2)]"><Icon name="minus" size={13} /></button>
              <span className="tnum flex-1 text-center text-[0.9rem] font-semibold">{model.maxTokens.toLocaleString('en-US')}</span>
              <button onClick={() => setModel({ maxTokens: model.maxTokens + 200 })} className="grid h-8 w-8 place-items-center rounded-md border border-[var(--border)] hover:bg-[var(--surface-2)]"><Icon name="plus" size={13} /></button>
            </div>
          </Field>
        </div>

      </CardBody>
    </Card>
  );
}
