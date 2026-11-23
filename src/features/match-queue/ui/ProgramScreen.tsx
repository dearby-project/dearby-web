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

const PAST_MAX = 5;

const BUNDLES = [
  { status: 'OPEN', title: '모집 중' },
  { status: 'UPCOMING', title: '모집 예정' },
  { status: 'CLOSED', title: '지난 활동' },
] as const;

/**
 * 대기열 카드의 시리즈(프로그램) 화면(시안 ㉒-F의 오른쪽 칸, 폰은 카드를 눌러 연다): 디자인 시스템 ProgramDetail을 다시 조립한다.
 * 머리는 카드에 실린 시리즈(서버 대기열의 program), 아래 묶음은 그 시리즈의 활동(GET /v1/activities?programId=)을 모집 상태로 나눈 것이다.
 * 카드의 대표 활동이 모집 예정이거나 지난 기수일 수 있어(2026-11-23) 모집 중만이 아니라 모집 예정 · 지난 활동도 보인다(지난 활동은 최근 {PAST_MAX}개).
 * 팔로우는 행동 줄과 겹쳐 숨기므로(시안 2026-11-04) 로고와 팔로우가 한 묶음인 Identity는 빼고, 종류는 디자인 시스템에 없는 종류도 그리게 KindText로 둔다.
 * 묶음 카드는 ProgramDetail.Open과 같은 조립인데, 행을 누르면 onSelectActivity를 부르게 직접 놓는다(Open은 행의 onSelect를 받지 않는다)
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
  const all = flattenActivities(activities.data);
  const bundles = BUNDLES.map(({ status, title }) => ({
    title,
    rows: all
      .filter((a) => a.recruitmentStatus === status)
      .slice(0, status === 'CLOSED' ? PAST_MAX : undefined)
      .map((a) => discoverRow(a, nowMin)),
  })).filter(({ rows }) => rows.length > 0);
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
          message="활동을 불러오지 못했어요"
          onRetry={() => activities.refetch()}
        />
      ) : (
        bundles.map(({ title, rows }) => (
          <Card key={title}>
            <CardTitle>{title}</CardTitle>
            <RowList>
              {rows.map((row) => (
                <ActivityRow key={row.id} a={row} onSelect={onSelectActivity} />
              ))}
            </RowList>
          </Card>
        ))
      )}
    </ProgramDetail>
  );
}
