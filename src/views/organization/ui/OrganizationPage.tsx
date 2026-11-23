'use client';

import { useEffect, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ActivityRowSkeleton,
  Card,
  Button,
  CardTitle,
  RowList,
  Text,
  TextSkeleton,
} from '@dearby/design-system';
import { useRegisteredPrograms } from '@/entities/affiliation';
import {
  dayKeyAt,
  flattenDiscover,
  nowMinute,
  selectActivity,
  useDiscoverList,
} from '@/entities/activity';
import {
  OrganizationPath,
  OrganizationRow,
  useOrganizationChildren,
  useOrganizationPrograms,
  type Organization,
} from '@/entities/organization';
import {
  organizationLogoOf,
  ProgramListRow,
  type Program,
} from '@/entities/program';
import { FollowButton, FollowerCount } from '@/features/follow';
import {
  conditionHref,
  DEFAULT_RADIUS,
  RegionLines,
} from '@/features/region-filter';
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

const dedupe = <T extends { id: string }>(pages: { items: T[] }[] = []) => {
  const seen = new Set<string>();
  return pages
    .flatMap((page) => page.items)
    .filter((item) => !seen.has(item.id) && seen.add(item.id));
};

/** 목록 카드 하나(시안 ⑦의 "프로그램" · "하위 조직"). 빈 목록은 카드를 그리지 않는다(호출하는 쪽이 정한다) */
function ListCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <CardTitle>{title}</CardTitle>
      {children}
    </Card>
  );
}

function RowsSkeleton() {
  return (
    <LoadingRegion loading>
      <RowList>
        <ActivityRowSkeleton />
        <ActivityRowSkeleton />
      </RowList>
    </LoadingRegion>
  );
}

function Programs({
  list,
  today,
}: {
  list: ReturnType<typeof useOrganizationPrograms>;
  today: string;
}) {
  const programs: Program[] = dedupe(list.data?.pages);
  if (list.isPending)
    return (
      <ListCard title="프로그램">
        <RowsSkeleton />
      </ListCard>
    );
  if (list.isError && !list.data)
    return (
      <ListCard title="프로그램">
        <LoadError
          message="프로그램을 불러오지 못했어요"
          onRetry={() => void list.refetch()}
        />
      </ListCard>
    );
  if (programs.length === 0) return null;
  return (
    <ListCard title="프로그램">
      <RowList>
        {programs.map((program) => (
          <ProgramListRow key={program.id} program={program} today={today} />
        ))}
      </RowList>
      {list.hasNextPage && (
        <MoreButton
          label="프로그램 더 보기"
          failedMessage="프로그램을 더 불러오지 못했어요"
          fetching={list.isFetchingNextPage}
          failed={list.isFetchNextPageError}
          onMore={() => void list.fetchNextPage()}
        />
      )}
    </ListCard>
  );
}

/**
 * "이 조직에 등록된 활동"(계약 02 "조직 페이지", 서버 GET /v1/organizations/{id}/registered-programs, #264): 소속 회원이 이 조직과 하위 조직에
 * 등록한 공개 프로그램(등록 순). 조직이 연 프로그램과 섞지 않는다. 비면 카드가 없다
 */
function RegisteredPrograms({ id, today }: { id: string; today: string }) {
  const list = useRegisteredPrograms(id);
  const title = '이 조직에 등록된 활동';
  if (list.isPending)
    return (
      <ListCard title={title}>
        <RowsSkeleton />
      </ListCard>
    );
  if (list.isError)
    return (
      <ListCard title={title}>
        <LoadError
          message="등록된 활동을 불러오지 못했어요"
          onRetry={() => void list.refetch()}
        />
      </ListCard>
    );
  if (list.data.items.length === 0) return null;
  return (
    <ListCard title={title}>
      <Text as="p" variant="caption" tone="muted" className="-mt-1 mb-2">
        소속 회원이 연 활동이에요. 기관이 공식으로 연 것은 아니에요
      </Text>
      <RowList>
        {list.data.items.map((program) => (
          <ProgramListRow key={program.id} program={program} today={today} />
        ))}
      </RowList>
    </ListCard>
  );
}

/** "주변 활동"에 처음 보이는 줄 수. 더 있으면 "모두"로 전체 목록(반경 고르기)을 연다 */
const NEARBY_PREVIEW = 5;

/**
 * "주변 활동"(계약 02 "지역으로 찾기"의 조직 페이지): 이 조직 위치에서 반경 10km 안의 활동(모집 중, 모집 예정)을 가까운 순으로 처음 몇 개.
 * 이 조직이 여는 활동도 함께 나온다. 서버는 조직 좌표를 모르면 400 ORGANIZATION_LOCATION_UNKNOWN이라 묶음을 그리지 않고(받는 동안 · 불러오지 못했을 때 · 맞는 활동이 없을 때도 그리지 않는다),
 * "모두"는 /discover/region?org=…(반경 3 · 10 · 30km 고르기)이다
 */
function NearbyActivities({ id }: { id: string }) {
  const list = useDiscoverList({
    nearOrganizationId: id,
    radiusKm: DEFAULT_RADIUS,
    size: NEARBY_PREVIEW,
    // 모집 중 · 모집 예정만(지난 시리즈는 거른다)
    openOnly: true,
  });
  const nowMin = nowMinute(useNow(60_000));
  const lines = flattenDiscover(list.data);
  if (lines.length === 0) return null;
  // totalCount는 지난 시리즈까지 세므로 쓰지 않는다(거른 줄이 쪽 크기를 채웠는데 다음 쪽이 있으면 더 있다)
  const more = list.hasNextPage;
  return (
    <ListCard title="주변 활동">
      <Text as="p" variant="caption" tone="muted" className="-mt-1 mb-2">
        이 조직에서 {DEFAULT_RADIUS}km 안, 가까운 순
      </Text>
      <RegionLines lines={lines} nowMin={nowMin} />
      {more && (
        <div className="flex flex-col items-center text-center">
          <Button asChild variant="mint" size="sm" className="mt-3">
            <Link
              href={conditionHref({
                kind: 'org',
                id,
                radius: DEFAULT_RADIUS,
              })}
              prefetch={false}
              aria-label="주변 활동 모두 보기"
            >
              모두
            </Link>
          </Button>
        </div>
      )}
    </ListCard>
  );
}

function Children({ id }: { id: string }) {
  const list = useOrganizationChildren(id);
  const children = dedupe(list.data?.pages);
  if (list.isPending)
    return (
      <ListCard title="하위 조직">
        <RowsSkeleton />
      </ListCard>
    );
  if (list.isError && !list.data)
    return (
      <ListCard title="하위 조직">
        <LoadError
          message="하위 조직을 불러오지 못했어요"
          onRetry={() => void list.refetch()}
        />
      </ListCard>
    );
  if (children.length === 0) return null;
  return (
    <ListCard title="하위 조직">
      <RowList>
        {children.map((child) => (
          <OrganizationRow key={child.id} organization={child} />
        ))}
      </RowList>
      {list.hasNextPage && (
        <MoreButton
          label="하위 조직 더 보기"
          failedMessage="하위 조직을 더 불러오지 못했어요"
          fetching={list.isFetchingNextPage}
          failed={list.isFetchNextPageError}
          onMore={() => void list.fetchNextPage()}
        />
      )}
    </ListCard>
  );
}

/**
 * 조직 화면(시안 ⑦, 흐름은 docs/flows/program.md): 머리(배너 · 로고 · 이름 · 조직 경로 · 개수 줄), 프로그램, 하위 조직.
 * 개수 줄 "n 프로그램 · n 모집 중 · n 지난 활동"은 조직 응답이 아니라 프로그램 목록 응답의 totalCount와 activityCounts다
 * (받는 동안은 스켈레톤, 목록이 실패하면 개수 줄을 그리지 않고 목록 카드가 다시 시도를 준다).
 * 로고 줄 오른쪽에 팔로우 단추, 조직 경로 아래에 "팔로워 n명"(docs/flows/follow.md)
 */
export function OrganizationPage({
  organization,
}: {
  organization: Organization;
}) {
  const router = useRouter();
  const programs = useOrganizationPrograms(organization.id);
  const today = dayKeyAt(nowMinute(useNow(60_000)));
  const first = programs.data?.pages[0];
  // 홈에서 고른 활동은 홈을 떠나면 비운다
  useEffect(() => selectActivity(null), []);
  return (
    <AppShell
      active="home"
      title="조직"
      back={{
        onClick: () => {
          if (cameFromApp()) return router.back();
          startNavigation('/');
          router.push('/');
        },
      }}
      actions={<ShareButton title={organization.name} />}
    >
      <article>
        <EntityHead
          color={organization.brandColor ?? undefined}
          logo={organizationLogoOf(organization)}
          initial={organization.initial}
          title={organization.name}
          action={
            <FollowButton
              kind="organization"
              id={organization.id}
              name={organization.name}
              initialCount={organization.followerCount ?? 0}
            />
          }
        >
          <OrganizationPath
            ancestors={organization.ancestors}
            name={organization.name}
          />
          <FollowerCount
            kind="organization"
            id={organization.id}
            initialCount={organization.followerCount ?? 0}
          />
          {first ? (
            <CountsLine
              className="mt-1.5"
              items={[
                { count: first.totalCount, label: '프로그램' },
                { count: first.activityCounts.open, label: '모집 중' },
                { count: first.activityCounts.closed, label: '지난 활동' },
              ]}
            />
          ) : (
            programs.isPending && (
              <div aria-hidden>
                <TextSkeleton variant="caption" className="mt-3 w-1/2" />
              </div>
            )
          )}
        </EntityHead>
        <div className="mt-7 flex flex-col gap-7">
          <Programs list={programs} today={today} />
          <RegisteredPrograms id={organization.id} today={today} />
          <NearbyActivities id={organization.id} />
          <Children id={organization.id} />
        </div>
      </article>
    </AppShell>
  );
}
