'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Button,
  Icon,
  ListGroup,
  ListRow,
  RowList,
  Text,
} from '@dearby/design-system';
import {
  isProfileMissing,
  ProfileSummary,
  useMyProfile,
} from '@/entities/profile';
import { MyCardsRow, useMyCards } from '@/entities/card';
import { isPersonal, useProfileActivities } from '@/entities/participation';
import { nowMinute } from '@/entities/activity';
import { MyActivityRow } from '@/features/my-activities';
import { AddPastActivity, PersonalRow } from '@/features/past-activity';
import { ProjectRow, useMyProjects } from '@/entities/project';
import { openCreateProfile } from '@/features/create-profile';
import { startNavigation, useNow } from '@/shared/lib';
import { LoadError, LoadingRegion } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';
import {
  ProfileContentSkeleton,
  ProjectRowsSkeleton,
  ProjectsSection,
} from './ProfileContentSkeleton';

/**
 * 내 프로필(시안 ㉗-a, 로그인해야 열린다): 프로필 머리 아래 "내 명함"으로 가는 줄 하나(계약 "QR 교환": QR 탭 오른쪽 위와 내 프로필에서 들어간다), 프로젝트 목록, 우상단 수정.
 * 그 아래 활동 이력(참여 중 · 지난 활동, 수료와 본인이 기록함), 프로젝트. 팔로우 분할 전환은 서버에 아직 없다. 프로필이 아직 없으면 처음 로그인 모달(프로필 만들기)이 뜨고,
 * 닫으면 그 자리에 다시 여는 버튼을 둔다.
 * 불러오는 동안은 프로필 머리·프로젝트 행 스켈레톤을 그린다(로그인 상태를 되찾는 동안도 같다).
 */
export function ProfilePage() {
  const { data: profile, error, refetch } = useMyProfile();
  const missing = isProfileMissing(error);
  return (
    <AppShell
      active="profile"
      title="내 프로필"
      actions={
        profile && (
          // 360보다 좁으면 "수정" 글자를 화면 읽기에만 남기고 32 동그라미 연필 버튼으로(#52, 프로젝트 화면과 같다).
          // 글자 버튼은 머리 오른쪽이 187이라 약 329부터 제목이 한 줄이고, 아이콘만이면 약 289부터라 양쪽 모두 30쯤 여유가 있다
          <Button
            asChild
            variant="outline"
            size="sm"
            icon="edit"
            className="max-[360px]:w-8 max-[360px]:px-0"
          >
            <Link
              href="/profile/edit"
              onNavigate={() => startNavigation('/profile/edit')}
            >
              <span className="max-[360px]:sr-only">수정</span>
            </Link>
          </Button>
        )
      }
    >
      <LoadingRegion loading={!profile && !error}>
        {profile ? (
          <>
            <ProfileSummary profile={profile} joinedAt={profile.joinedAt} />
            <MyCards />
            <BookmarksRow />
            <MyActivityHistory />
            <MyProjects />
          </>
        ) : missing ? (
          <div className="flex flex-col items-start gap-3 py-6">
            <Text variant="body">아직 프로필이 없어요</Text>
            <Button variant="mint" size="sm" onClick={openCreateProfile}>
              프로필 만들기
            </Button>
          </div>
        ) : error ? (
          <LoadError
            message="프로필을 불러오지 못했어요"
            onRetry={() => void refetch()}
          />
        ) : (
          <ProfileContentSkeleton />
        )}
      </LoadingRegion>
    </AppShell>
  );
}

/**
 * 내 활동 이력(GET /v1/profiles/me/activities, 시안 ㉗-a): 맨 위 "지난 활동 추가"(계약 05), "참여 중"(참여 중 · 시작 전)과 "지난 활동" 묶음마다 보조색 소제목과 홈과 같은 간결 행(상태 · 수료 · 본인이 기록함).
 * 참가자인 활동만이라(선발 중 · 찜은 없다) 둘 다 비면 묶음이 없다. 호스트의 확인을 기다리는 참여 확인 요청도 행("확인 기다리는 중")으로 나오고,
 * 목록에 없는 활동의 개인 기록은 링크 없는 행이다(누르면 고치기 · 지우기)
 */
function MyActivityHistory() {
  const router = useRouter();
  const nowMin = nowMinute(useNow(60_000));
  const { data } = useProfileActivities();
  const open = (id: string) => {
    const href = `/activities/${id}`;
    startNavigation(href);
    router.push(href);
  };
  return (
    <>
      <AddPastActivity className="mt-6" />
      {[
        { title: '참여 중', items: data?.participating ?? [] },
        { title: '지난 활동', items: data?.past ?? [] },
      ]
        .filter((group) => group.items.length > 0)
        .map((group) => (
          <section key={group.title} className="mt-6">
            <Text as="h3" variant="caption" tone="muted" className="mb-1 px-1">
              {group.title}
            </Text>
            <RowList>
              {group.items.map((mine) =>
                isPersonal(mine) ? (
                  <PersonalRow key={mine.personal.id} entry={mine} />
                ) : (
                  <MyActivityRow
                    key={mine.activityId}
                    mine={mine}
                    nowMin={nowMin}
                    live={false}
                    selected={false}
                    onSelect={open}
                  />
                ),
              )}
            </RowList>
          </section>
        ))}
    </>
  );
}

/** 찜한 활동(북마크 "찜", 맞춤 대기열 · 활동 상세 어디서 찜해도 같은 찜)을 다시 보는 줄(2026-11-17 결정) */
const BOOKMARKS_PATH = '/profile/bookmarks';
function BookmarksRow() {
  return (
    <ListGroup className="mt-3">
      <ListRow
        asChild
        icon="bookmark"
        title="찜한 활동"
        trailing={<Icon name="chevronRight" className="size-4" />}
      >
        <Link
          href={BOOKMARKS_PATH}
          onNavigate={() => startNavigation(BOOKMARKS_PATH)}
        />
      </ListRow>
    </ListGroup>
  );
}

/** 내 명함(명함 관리)으로 가는 줄. 장수는 받은 뒤에 붙는다 */
function MyCards() {
  const { data: cards } = useMyCards();
  return <MyCardsRow count={cards?.length} className="mt-6" />;
}

/** 내 프로젝트(만든 순서). 행을 누르면 상세로 가고, 추가는 프로필 수정에서 한다 */
function MyProjects() {
  const { data: projects, error, refetch } = useMyProjects();
  return (
    <ProjectsSection>
      <LoadingRegion loading={!projects && !error}>
        {projects ? (
          projects.length > 0 ? (
            <RowList inset={0}>
              {projects.map((project) => (
                <ProjectRow key={project.id} project={project} />
              ))}
            </RowList>
          ) : (
            <Text variant="body" tone="muted" className="mt-2">
              아직 프로젝트가 없어요
            </Text>
          )
        ) : error ? (
          <LoadError
            message="프로젝트를 불러오지 못했어요"
            onRetry={() => void refetch()}
          />
        ) : (
          <ProjectRowsSkeleton />
        )}
      </LoadingRegion>
    </ProjectsSection>
  );
}
