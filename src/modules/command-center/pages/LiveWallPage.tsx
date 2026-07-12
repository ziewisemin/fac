/**
 * ============================================================================
 * 파일: src/modules/command-center/pages/LiveWallPage.tsx
 * 목적: 라이브 관제 월 (실시간 카메라 그리드)
 * 설명: 카메라 타일 그리드. 실제 영상 스트림은 추후 연동하며, 현재는 감지
 *       오버레이 목업이다. 타일은 공용 CameraTile 컴포넌트를 사용한다.
 * 주요 export: LiveWallPage (default)
 * ============================================================================
 */
import { useEvents } from '../api';
import { CameraTile } from '../components/CameraTile';

export default function LiveWallPage() {
  const { data: events } = useEvents();
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {(events ?? []).map((ev) => (
        <CameraTile key={ev.id} ev={ev} />
      ))}
    </div>
  );
}
