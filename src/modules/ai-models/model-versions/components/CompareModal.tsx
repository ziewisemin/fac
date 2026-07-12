/**
 * ============================================================================
 * 파일: src/modules/ai-models/model-versions/components/CompareModal.tsx
 * 목적: 모델 버전 비교 모달
 * 설명: 같은 모델의 두 버전을 선택해 유형별 지표를 나란히 비교한다. 검증 값과 현장
 *       운영 값을 각각 보여주고, 두 버전의 차이를 +/- 색상(높을수록 좋은 지표는 개선=
 *       녹색)으로 표기한다. 버전 스냅샷(model.versions)을 단일 원본으로 사용한다.
 * 주요 export: CompareModal
 * ============================================================================
 */
import { useEffect, useState } from 'react';
import { Modal } from '@/shared/ui/Modal';
import { useModelStore } from '../store';
import { fmtMetric, type Model, type VersionSnap } from '../mock';
import { diffText } from './bits';

function snap(m: Model, ver: number): VersionSnap | undefined {
  return m.versions.find((v) => v.version === ver);
}

export function CompareModal() {
  const id = useModelStore((s) => s.compareModelId);
  const models = useModelStore((s) => s.data.models);
  const close = useModelStore((s) => s.closeCompare);

  const m = models.find((x) => x.id === id);
  const vers = m ? m.versions.map((v) => v.version) : [];
  const [a, setA] = useState(0);
  const [b, setB] = useState(0);

  useEffect(() => {
    if (m && m.versions.length) {
      setA(m.versions[0].version);
      setB(m.versions[1]?.version ?? m.versions[0].version);
    }
  }, [id]);

  if (!id || !m) return null;

  const sa = snap(m, a);
  const sb = snap(m, b);
  const input = 'h-9 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 text-[0.82rem] font-medium focus:outline-none';

  return (
    <Modal open onClose={close} title={`버전 비교 · ${m.label}`} widthClass="w-[720px]">
      <div className="mb-3 flex flex-wrap items-center gap-2 text-[0.82rem]">
        <span className="text-[var(--fg-muted)]">기준</span>
        <select value={a} onChange={(e) => setA(parseInt(e.target.value, 10))} className={input}>
          {vers.map((v) => <option key={v} value={v}>v{v}</option>)}
        </select>
        <span className="text-[var(--fg-muted)]">대상</span>
        <select value={b} onChange={(e) => setB(parseInt(e.target.value, 10))} className={input}>
          {vers.map((v) => <option key={v} value={v}>v{v}</option>)}
        </select>
      </div>

      {sa && sb ? (
        <div className="overflow-x-auto">
          <table className="w-full text-[0.82rem]">
            <thead>
              <tr className="border-b border-[var(--border)] text-[0.72rem] text-[var(--fg-subtle)]">
                <th className="px-2 py-2 text-left font-medium">지표</th>
                <th className="px-2 py-2 text-right font-medium">v{a} 검증</th>
                <th className="px-2 py-2 text-right font-medium">v{b} 검증</th>
                <th className="px-2 py-2 text-right font-medium">검증 차이</th>
                <th className="px-2 py-2 text-right font-medium">v{a} 현장</th>
                <th className="px-2 py-2 text-right font-medium">v{b} 현장</th>
                <th className="px-2 py-2 text-right font-medium">현장 차이</th>
              </tr>
            </thead>
            <tbody>
              {sa.metrics.map((ma, i) => {
                const mb = sb.metrics[i];
                const valDiff = Math.round((mb.val - ma.val) * Math.pow(10, ma.digits)) / Math.pow(10, ma.digits);
                const fieldDiff = Math.round((mb.field - ma.field) * Math.pow(10, ma.digits)) / Math.pow(10, ma.digits);
                return (
                  <tr key={ma.name} className="border-b border-[var(--border)] last:border-0">
                    <td className="px-2 py-2 font-medium">{ma.name}</td>
                    <td className="tnum px-2 py-2 text-right">{fmtMetric(ma.val, ma)}</td>
                    <td className="tnum px-2 py-2 text-right font-medium">{fmtMetric(mb.val, mb)}</td>
                    <td className="px-2 py-2 text-right">{diffText(valDiff, ma.suffix, ma.digits, ma.up)}</td>
                    <td className="tnum px-2 py-2 text-right">{fmtMetric(ma.field, ma)}</td>
                    <td className="tnum px-2 py-2 text-right font-medium">{fmtMetric(mb.field, mb)}</td>
                    <td className="px-2 py-2 text-right">{diffText(fieldDiff, ma.suffix, ma.digits, ma.up)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="py-8 text-center text-[0.86rem] text-[var(--fg-muted)]">비교할 버전 스냅샷이 없습니다.</div>
      )}
      <p className="mt-2 text-[0.72rem] text-[var(--fg-subtle)]">차이 색상: 높을수록 좋은 지표는 개선 시 녹색, 낮을수록 좋은 지표(오탐률·MAE 등)는 감소 시 녹색으로 표기합니다.</p>
    </Modal>
  );
}
