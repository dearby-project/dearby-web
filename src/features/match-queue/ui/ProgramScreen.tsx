'use client';

import {
  ActivityRow,
  Card,
  CardTitle,
  ProgramDetail,
  RowList,
  Skeleton,
  type Activity,
  type ProgramDetailData,
} from '@dearby/design-system';
import {
  discoverRow,
  flattenActivities,
  useProgramActivities,
} from '@/entities/activity';
import { hostOf, KindText, thumbOf, type Program } from '@/entities/program';
import { LoadError } from '@/shared/ui';

/**
 * 대기열 카드의 프로그램 화면(시안 ㉒-F의 오른쪽 칸, 폰은 카드를 눌러 연다): 디자인 시스템 ProgramDetail을 다시 조립한다.
 * 머리는 카드에 실린 프로그램(서버 대기열의 program), "모집 중"은 그 프로그램의 활동(GET /v1/activities?programId=) 가운데 모집 중인 것이다.
 * 팔로우는 행동 줄과 겹쳐 숨기므로(시안 2026-11-04) 로고와 팔로우가 한 묶음인 Identity는 빼고, 종류는 디자인 시스템에 없는 종류도 그리게 KindText로 둔다.
 * 모집 중 카드는 ProgramDetail.Open과 같은 조립인데, 행을 누르면 onSelectActivity를 부르게 직접 놓는다(Open은 행의 onSelect를 받지 않는다)
 */
export function ProgramScreen({
  program,
  nowMin,
  onSelectActivity,
}: {
  program: Program;
  nowMin: number;
  onSelectActivity: (row: Activity) => void;
}) {
  const activities = useProgramActivities(program.id);
  const open = flattenActivities(activities.data)
    .filter((a) => a.recruitmentStatus === 'OPEN')
    .map((a) => discoverRow(a, nowMin));
  const { open: openCount, upcoming, closed } = program.activityCounts;
  const detail: ProgramDetailData = {
    id: program.id,
    kind: program.kind as ProgramDetailData['kind'],
    thumb: thumbOf(program),
    host: hostOf(program),
    count: openCount + upcoming + closed,
    title: program.name,
    desc: program.description ?? '',
    cover: program.cover?.url,
    chips: program.tags.map((tag) => tag.name),
    counts: [openCount, upcoming, closed],
    open: [],
    past: [],
  };
  return (
    <ProgramDetail p={detail}>
      <div>
        <ProgramDetail.Banner />
        <ProgramDetail.Title />
        <ProgramDetail.Host />
        <div className="mt-1.5 flex">
          <KindText kind={program.kind} />
        </div>
        {detail.chips.length > 0 && <ProgramDetail.Tags />}
        <ProgramDetail.Counts />
      </div>
      {activities.isPending ? (
        <Skeleton className="h-40 rounded-xl" />
      ) : activities.isError ? (
        <LoadError
          message="모집 중인 활동을 불러오지 못했어요"
          onRetry={() => activities.refetch()}
        />
      ) : (
        open.length > 0 && (
          <Card>
            <CardTitle>모집 중</CardTitle>
            <RowList>
              {open.map((row) => (
                <ActivityRow key={row.id} a={row} onSelect={onSelectActivity} />
              ))}
            </RowList>
          </Card>
        )
      )}
    </ProgramDetail>
  );
}
