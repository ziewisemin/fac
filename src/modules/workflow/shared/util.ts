/**
 * ============================================================================
 * 파일: src/modules/workflow/shared/util.ts
 * 목적: 조치·자동화 모듈 공용 유틸 (기한·경과 시간 표기)
 * 설명: 기한은 절대 시각과 상대 시간을 함께 보여준다("오늘 18:00 · 3시간 남음").
 *       D-2처럼 단독 상대 표기만 쓰지 않는다. remainMin(잔여 분, 음수=초과)으로
 *       상대 문구와 임박/초과 여부를 파생한다.
 * 주요 export: fmtRemain, fmtDue, dueUrgency
 * ============================================================================
 */

/** 분 단위를 사람이 읽는 상대 문구로. (양수=남음, 음수=초과) */
export function fmtRemain(remainMin: number): string {
  if (remainMin === 0) return '지금';
  const over = remainMin < 0;
  const m = Math.abs(remainMin);
  const d = Math.floor(m / 1440);
  const h = Math.floor((m % 1440) / 60);
  const min = m % 60;
  let s = '';
  if (d > 0) s = `${d}일 ${h > 0 ? `${h}시간` : ''}`.trim();
  else if (h > 0) s = `${h}시간 ${min > 0 ? `${min}분` : ''}`.trim();
  else s = `${min}분`;
  return over ? `${s} 초과` : `${s} 남음`;
}

/** 기한 전체 표기: "오늘 18:00 · 3시간 남음" / 완료 시 "완료". */
export function fmtDue(dueAbs: string, remainMin: number | null, done = false): string {
  if (done) return '완료';
  if (remainMin === null) return dueAbs;
  return `${dueAbs} · ${fmtRemain(remainMin)}`;
}

/** 기한 긴급도 → 색상 톤 판단. done이면 회색, 초과=red, 4시간 이내=amber, 그 외 neutral. */
export function dueUrgency(remainMin: number | null, done = false): 'red' | 'amber' | 'neutral' | 'green' {
  if (done) return 'green';
  if (remainMin === null) return 'neutral';
  if (remainMin < 0) return 'red';
  if (remainMin <= 240) return 'amber';
  return 'neutral';
}
