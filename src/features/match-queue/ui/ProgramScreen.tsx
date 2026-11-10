import {
  ActivityRow,
  Card,
  CardTitle,
  ProgramDetail,
  RowList,
  type Activity,
} from '@dearby/design-system';
import {
  ACTIVITIES,
  MY_ACTIVITIES,
  NOW,
  programDetailOf,
  type QueueProgram,
} from '@/entities/activity';

/**
 * 대기열 카드의 프로그램 화면(시안 ㉒-F의 오른쪽 칸, 폰은 카드를 눌러 연다): 디자인 시스템 ProgramDetail을 다시 조립한다.
 * 팔로우는 행동 줄과 겹쳐 숨기므로(시안 2026-11-04) 로고와 팔로우가 한 묶음인 Identity는 빼고 머리와 모집 중 활동만 둔다.
 * 모집 중 카드는 ProgramDetail.Open과 같은 조립(Card · CardTitle · RowList · ActivityRow)인데, 행을 누르면 onSelectActivity를 부르게 직접 놓는다
 * (Open은 행의 onSelect를 받지 않아 눌러도 아무 일이 없다)
 */
export function ProgramScreen({
  program,
  onSelectActivity,
}: {
  program: QueueProgram;
  onSelectActivity: (row: Activity) => void;
}) {
  const detail = programDetailOf(program, ACTIVITIES, MY_ACTIVITIES, NOW);
  return (
    <ProgramDetail p={detail}>
      <div>
        <ProgramDetail.Banner />
        <ProgramDetail.Title />
        <ProgramDetail.Host />
        <ProgramDetail.Kind />
        <ProgramDetail.Tags />
        <ProgramDetail.Counts />
      </div>
      {detail.open.length > 0 && (
        <Card>
          <CardTitle>모집 중</CardTitle>
          <RowList>
            {detail.open.map((row) => (
              <ActivityRow key={row.id} a={row} onSelect={onSelectActivity} />
            ))}
          </RowList>
        </Card>
      )}
    </ProgramDetail>
  );
}
