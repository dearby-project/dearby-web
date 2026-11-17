'use client';

import Link from 'next/link';
import {
  Button,
  ListGroup,
  ListRow,
  Text,
  Thumbnail,
  toast,
  type Thumb,
} from '@dearby/design-system';
import {
  useMyFollows,
  useUnfollow,
  type FollowKind,
  type MyFollows,
} from '@/entities/follow';
import {
  DEFAULT_COLOR,
  thumbOf,
  type OrganizationSummary,
} from '@/entities/program';
import { errorMessage } from '@/shared/api';
import { rescueFocusSoon, startNavigation } from '@/shared/lib';
import { LoadError, LoadingRegion } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';
import { FollowsSkeleton } from './skeletons';

/** 줄 하나: 썸네일 · 이름이 줄 전체를 덮는 링크, 오른쪽 끝에 따로 누르는 "팔로잉"(누르면 묻지 않고 팔로우 취소) */
function FollowRow({
  kind,
  id,
  name,
  sub,
  thumb,
  href,
}: {
  kind: FollowKind;
  id: string;
  name: string;
  sub?: string;
  thumb: Thumb;
  href: string;
}) {
  const unfollow = useUnfollow();
  return (
    <ListRow
      asChild
      media={<Thumbnail thumb={thumb} size="sm" />}
      title={name}
      subtitle={sub}
      action={
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={unfollow.isPending}
          aria-label={`${name} 팔로우 취소`}
          onClick={() =>
            unfollow.mutate(
              { kind, id },
              {
                onSuccess: () => {
                  toast(`${name} 팔로우를 취소했어요`, { id: 'follow' });
                  // 그 줄이 빠져 누른 버튼이 사라진다
                  rescueFocusSoon();
                },
                onError: (error) =>
                  toast.error(
                    errorMessage(
                      error,
                      '취소하지 못했어요. 다시 시도해 주세요',
                    ),
                  ),
              },
            )
          }
        >
          팔로잉
        </Button>
      }
    >
      <Link href={href} onNavigate={() => startNavigation(href)} />
    </ListRow>
  );
}

const organizationThumb = (o: OrganizationSummary): Thumb => ({
  logo: o.logoUrl ?? o.autoIconUrl ?? undefined,
  color: o.brandColor ?? DEFAULT_COLOR,
  letter: o.initial,
});

function Groups({ follows }: { follows: MyFollows }) {
  const { organizations, programs } = follows;
  if (organizations.length === 0 && programs.length === 0)
    return (
      <Text
        as="p"
        variant="body"
        tone="muted"
        className="px-1 py-6 text-center"
      >
        팔로우한 곳이 없어요. 조직이나 시리즈 페이지에서 팔로우하면 새 모집이
        시작될 때 알려 드려요
      </Text>
    );
  return (
    <>
      {organizations.length > 0 && (
        <ListGroup title="조직">
          {organizations.map(({ organization }) => (
            <FollowRow
              key={organization.id}
              kind="organization"
              id={organization.id}
              name={organization.name}
              thumb={organizationThumb(organization)}
              href={`/organizations/${organization.id}`}
            />
          ))}
        </ListGroup>
      )}
      {programs.length > 0 && (
        <ListGroup title="시리즈">
          {programs.map(({ program }) => (
            <FollowRow
              key={program.id}
              kind="program"
              id={program.id}
              name={program.name}
              sub={program.host?.name}
              thumb={thumbOf(program)}
              href={`/programs/${program.id}`}
            />
          ))}
        </ListGroup>
      )}
    </>
  );
}

/**
 * 팔로우한 곳(/settings/follows, GET /v1/follows/me, 로그인해야 열린다, docs/flows/follow.md): 조직과 시리즈 두 묶음, 각각 팔로우한 최근 순.
 * 줄을 누르면 그 페이지, 줄 오른쪽 "팔로잉"을 누르면 묻지 않고 바로 팔로우를 취소한다(DELETE). 둘 다 없으면 안내 한 줄
 */
export function FollowsPage() {
  const follows = useMyFollows();
  return (
    <AppShell active="profile" title="팔로우한 곳">
      <LoadingRegion loading={!follows.data && !follows.isError}>
        {follows.isError && !follows.data ? (
          <LoadError
            message="팔로우한 곳을 불러오지 못했어요"
            onRetry={() => void follows.refetch()}
          />
        ) : !follows.data ? (
          <FollowsSkeleton />
        ) : (
          <div className="flex flex-col pt-2">
            <Groups follows={follows.data} />
          </div>
        )}
      </LoadingRegion>
    </AppShell>
  );
}
