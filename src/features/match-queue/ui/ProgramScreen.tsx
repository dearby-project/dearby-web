import { ProgramDetail } from '@dearby/design-system';
import {
  ACTIVITIES,
  MY_ACTIVITIES,
  NOW,
  programDetailOf,
  type QueueProgram,
} from '@/entities/activity';

/**
 * 대기열 카드의 프로그램 화면(시안 ㉒-F의 오른쪽 칸, 폰은 카드를 눌러 연다): 디자인 시스템 ProgramDetail을 다시 조립한다.
 * 팔로우는 행동 줄과 겹쳐 숨기므로(시안 2026-11-04) 로고와 팔로우가 한 묶음인 Identity는 빼고 머리와 모집 중 활동만 둔다
 */
export function ProgramScreen({ program }: { program: QueueProgram }) {
  return (
    <ProgramDetail p={programDetailOf(program, ACTIVITIES, MY_ACTIVITIES, NOW)}>
      <div>
        <ProgramDetail.Banner />
        <ProgramDetail.Title />
        <ProgramDetail.Host />
        <ProgramDetail.Kind />
        <ProgramDetail.Tags />
        <ProgramDetail.Counts />
      </div>
      <ProgramDetail.Open />
    </ProgramDetail>
  );
}
