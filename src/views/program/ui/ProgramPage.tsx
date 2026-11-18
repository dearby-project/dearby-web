'use client';

import { Fragment, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import {
  Badge,
  Button,
  Card,
  CardTitle,
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  Icon,
  RowList,
  Text,
  type Activity,
} from '@dearby/design-system';
import {
  bundlesOf,
  DayHeader,
  FeedRow,
  feedRow,
  flattenActivities,
  groupByDay,
  nowMinute,
  prefetchActivity,
  selectActivity,
  useProgramActivities,
  type ActivitySummary,
  type FeedStatus,
} from '@/entities/activity';
import { OrganizationLine } from '@/entities/organization';
import {
  hostLogoOf,
  KindText,
  OpenerLine,
  type Program,
} from '@/entities/program';
import { NewRoundSheet, useNewRound } from '@/features/open-activity';
import { RegistrationLine, RegistrationSheet } from '@/features/affiliation';
import { HostMenu, useHostView } from '@/features/open-program';
import { FollowButton, FollowerCount } from '@/features/follow';
import { cameFromApp, startNavigation, useNow } from '@/shared/lib';
import {
  CountsLine,
  EntityHead,
  LoadError,
  LoadingRegion,
  MoreButton,
  ShareButton,
} from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';
import { BundleSkeleton } from './skeletons';

// 묶음 순서와 이름(시안 ⑤ ⑥). 지난 활동은 서버가 모집이 끝난 활동을 모두 이 묶음에 주므로 진행 중인 기수도 든다(서버 #99에서 결정 대기)
const BUNDLES: { status: FeedStatus; title: string }[] = [
  { status: 'OPEN', title: '모집 중' },
  { status: 'UPCOMING', title: '모집 예정' },
  { status: 'CLOSED', title: '지난 활동' },
];
const COUNT_KEY = {
  OPEN: 'open',
  UPCOMING: 'upcoming',
  CLOSED: 'closed',
} as const;

/** 공식 사이트 줄: "공식 사이트 example.com". 새 창으로 열린다 */
function WebsiteLink({ url }: { url: string }) {
  let host = url;
  try {
    host = new URL(url).hostname.replace(/^www\./, '');
  } catch {
    // 주소 모양이 아니면 받은 글 그대로 보인다
  }
  return (
    <Text as="p" variant="caption" className="mt-7">
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        className="relative touch-target inline-flex items-center gap-1.5 font-semibold text-accent-foreground"
      >
        <Icon name="link" className="size-4" />
        공식 사이트
        <Text as="span" variant="caption" tone="muted" weight="regular">
          {host}
        </Text>
        <span className="sr-only">, 새 창</span>
      </a>
    </Text>
  );
}

/** 활동 묶음 카드: 제목, 날짜 소제목, 홈과 같은 행. 날짜가 없는 활동은 소제목 없이 끝에 온다 */
function Bundle({
  title,
  status,
  activities,
  nowMin,
  onSelect,
}: {
  title: string;
  status: FeedStatus;
  activities: ActivitySummary[];
  /** 지금의 서울 벽시계 분(날짜 소제목 · 일정 줄의 글자를 코어가 이 시각으로 정한다) */
  nowMin: number;
  onSelect: (row: Activity) => void;
}) {
  return (
    <Card>
      <CardTitle>{title}</CardTitle>
      {groupByDay(activities, status).map((group, index) => (
        // 쪽 사이 이동으로 같은 날짜가 떨어져 두 번 나올 수 있어 순서를 key에 더한다
        <Fragment key={`${group.day}-${index}`}>
          {group.day && <DayHeader day={group.day} nowMin={nowMin} />}
          <RowList>
            {group.items.map((activity) => (
              <FeedRow
                key={activity.id}
                row={feedRow(activity, status, nowMin)}
                bundles={bundlesOf(activity)}
                onSelect={onSelect}
              />
            ))}
          </RowList>
        </Fragment>
      ))}
    </Card>
  );
}

/**
 * 활동 세 묶음(모집 중 · 모집 예정 · 지난 활동). 서버가 모집 상태 차례로 이어 준 한 목록을 recruitmentStatus로 나누고
 * 순서는 서버가 준 대로 둔다. 빈 묶음은 그리지 않는다. 받는 동안은 개수를 아는 묶음의 자리에 스켈레톤을 둔다
 */
function Activities({ program }: { program: Program }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const list = useProgramActivities(program.id);
  const nowMin = nowMinute(useNow(60_000));
  const open = (row: Activity) => {
    const href = `/activities/${row.id}`;
    prefetchActivity(queryClient, row.id);
    startNavigation(href);
    router.push(href);
  };
  if (list.isPending)
    return (
      <LoadingRegion loading>
        <div className="flex flex-col gap-7">
          {BUNDLES.filter(
            ({ status }) => program.activityCounts[COUNT_KEY[status]] > 0,
          ).map(({ status, title }) => (
            <BundleSkeleton key={status} title={title} />
          ))}
        </div>
      </LoadingRegion>
    );
  if (list.isError && !list.data)
    return (
      <LoadError
        message="활동을 불러오지 못했어요"
        onRetry={() => void list.refetch()}
      />
    );
  const activities = flattenActivities(list.data);
  return (
    <div className="flex flex-col gap-7">
      {BUNDLES.map(({ status, title }) => {
        const items = activities.filter((a) => a.recruitmentStatus === status);
        return (
          items.length > 0 && (
            <Bundle
              key={status}
              title={title}
              status={status}
              activities={items}
              nowMin={nowMin}
              onSelect={open}
            />
          )
        );
      })}
      {list.hasNextPage && (
        <div>
          <MoreButton
            label="활동 더 보기"
            failedMessage="활동을 더 불러오지 못했어요"
            fetching={list.isFetchingNextPage}
            failed={list.isFetchNextPageError}
            onMore={() => void list.fetchNextPage()}
          />
        </div>
      )}
    </div>
  );
}

/**
 * 프로그램 화면(시안 ⑤ ⑥, 흐름은 docs/flows/program.md): 머리(배너 · 로고 · 이름 · 조직 줄 · 종류 · 분야 · 개수 줄)와 활동 세 묶음.
 * 로고 줄 오른쪽에 팔로우 단추(개설자 보기에서는 새 회차 열기가 그 자리), 분야 아래에 "팔로워 n명"(docs/flows/follow.md).
 * 개설자 보기(시안 ㉙-p2 · ㉙-b3, features/open-program의 useHostView): 그 자리에 새 회차 열기, 머리 오른쪽은 ⋯(공유 · 수정 · 지우기),
 * 활동이 하나도 없으면 빈 상태와 아래 첫 활동 만들기
 */
export function ProgramPage({ program }: { program: Program }) {
  const router = useRouter();
  const { organization, host, activityCounts: counts } = program;
  const hostView = useHostView(program.id);
  const empty = counts.open + counts.upcoming + counts.closed === 0;
  const go = (href: string) => {
    startNavigation(href);
    router.push(href);
  };
  const round = useNewRound(program.id);
  const [rounding, setRounding] = useState(false);
  // 조직에 등록(사용자가 연 프로그램만, 서버 #264)
  const [registering, setRegistering] = useState(false);
  const registrable = hostView.canEdit && organization === null;
  const nowMin = nowMinute(useNow(60_000));
  const roundHref = `/open/programs/${program.id}/activity`;
  // 활동이 없으면 고를 회차가 없어 빈 폼으로, 있으면 새 회차 열기 시트(시안 ㉙-p3)
  const openRound = () => (empty ? go(roundHref) : setRounding(true));
  // 홈에서 고른 활동은 홈을 떠나면 비운다(남기면 이 화면에서 연 활동 상세가 홈으로 되돌아가려 한다)
  useEffect(() => selectActivity(null), []);
  return (
    <AppShell
      active="home"
      title="프로그램"
      back={{
        // 홈이나 다른 화면에서 왔으면 보던 자리로, 주소로 바로 열었으면 홈으로
        onClick: () => {
          if (cameFromApp()) return router.back();
          startNavigation('/');
          router.push('/');
        },
      }}
      actions={
        hostView.canEdit || hostView.canDelete ? (
          <HostMenu
            title={program.name}
            host={hostView}
            onEdit={() => go(`/open/programs/${program.id}`)}
            onRegister={registrable ? () => setRegistering(true) : undefined}
          />
        ) : (
          <ShareButton title={program.name} />
        )
      }
      // 개설자 보기에서 활동이 없으면 첫 활동 만들기(시안 ㉙-b3)
      floating={
        hostView.canOpenRound &&
        empty && (
          <Button
            size="lg"
            block
            className="h-14 rounded-full"
            onClick={openRound}
          >
            첫 활동 만들기
          </Button>
        )
      }
    >
      <article>
        <EntityHead
          cover={program.cover?.url}
          color={program.brandColor ?? host?.brandColor ?? undefined}
          logo={program.logo?.url ?? hostLogoOf(program)}
          initial={host?.initial ?? program.name.slice(0, 1)}
          title={program.name}
          action={
            hostView.canOpenRound ? (
              <Button
                variant="mint"
                size="sm"
                icon="addCircle"
                onClick={openRound}
              >
                새 회차 열기
              </Button>
            ) : (
              <FollowButton
                kind="program"
                id={program.id}
                name={program.name}
                initialCount={program.followerCount ?? 0}
              />
            )
          }
        >
          {organization ? (
            <OrganizationLine organization={organization} />
          ) : (
            host && (
              <>
                <OpenerLine name={host.name} handle={host.handle} />
                <RegistrationLine programId={program.id} />
              </>
            )
          )}
          <KindText kind={program.kind} className="mt-1 text-caption" />
          {program.tags.length > 0 && (
            <ul aria-label="분야" className="mt-3 flex flex-wrap gap-1.5">
              {program.tags.map((tag) => (
                <li key={tag.id}>
                  <Badge variant="mint">{tag.name}</Badge>
                </li>
              ))}
            </ul>
          )}
          <FollowerCount
            kind="program"
            id={program.id}
            initialCount={program.followerCount ?? 0}
          />
          <CountsLine
            className="mt-1.5"
            items={[
              { count: counts.open, label: '모집 중' },
              { count: counts.upcoming, label: '모집 예정' },
              { count: counts.closed, label: '지난 활동' },
            ]}
          />
        </EntityHead>
        <div className="mt-7">
          {hostView.canOpenRound && empty ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Icon name="calendar" />
                </EmptyMedia>
                <EmptyTitle>아직 활동이 없어요</EmptyTitle>
              </EmptyHeader>
            </Empty>
          ) : (
            <Activities program={program} />
          )}
        </div>
        {program.websiteUrl && <WebsiteLink url={program.websiteUrl} />}
      </article>
      {registrable && (
        <RegistrationSheet
          programId={program.id}
          open={registering}
          onOpenChange={setRegistering}
        />
      )}
      {hostView.canOpenRound && (
        <NewRoundSheet
          open={rounding}
          onOpenChange={setRounding}
          round={round}
          nowMin={nowMin}
          onOpenRound={(sourceId, include) => {
            const copy = (['schedules', 'capacity'] as const).filter(
              (key) => include[key],
            );
            go(
              `${roundHref}?from=${sourceId}${copy.length ? `&with=${copy.join(',')}` : ''}`,
            );
          }}
        />
      )}
    </AppShell>
  );
}
