'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import {
  ActivityRowSkeleton,
  Button,
  Icon,
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  RowList,
  Text,
  Toggle,
  type Activity,
} from '@dearby/design-system';
import {
  bundlesOf,
  dayKeyAt,
  discoverLineRow,
  discoverRow,
  FeedRow,
  flattenDiscover,
  nowMinute,
  prefetchActivity,
  useActivitySearch,
  useDiscoverList,
  type ActivitySummary,
  type DiscoverItem,
} from '@/entities/activity';
import {
  OrganizationRow,
  useDiscoverOrganizations,
  useOrganizationSearch,
} from '@/entities/organization';
import {
  ProgramListRow,
  useProgramSearch,
  useRecruitingFields,
} from '@/entities/program';
import { useSession } from '@/entities/session';
import { openLogin } from '@/features/auth';
import {
  closeQueue,
  MatchQueueModal,
  QueueEntry,
} from '@/features/match-queue';
import {
  armLocation,
  ChipLink,
  conditionHref,
  DEFAULT_RADIUS,
  REGION_PATH,
} from '@/features/region-filter';
import { SeriesFollowButton } from '@/features/follow';
import { RecruitmentAlertButton } from '@/features/recruitment-alert';
import { useRegions } from '@/entities/region';
import { startNavigation, useDebounced, useNow } from '@/shared/lib';
import {
  EmptyState,
  emptyText,
  INBOX_ICON,
  LoadError,
  LoadingRegion,
  Section,
} from '@/shared/ui';
import { AppShell, focusScreenTitle } from '@/widgets/app-shell';
import {
  ALL_FIELDS,
  setDiscoverQuery,
  toggleDiscoverField,
  useDiscover,
} from '../model/store';

/** 묶음마다 처음 보여 주는 줄 수. 더 있으면 "모두 보기"로 그 자리에서 펴고, 그 뒤는 "더 보기"로 다음 쪽을 이어 받는다 */
const PREVIEW = 5;

/**
 * 발견(/discover, 계약 "발견", 흐름은 docs/flows/discover.md): 공개된 활동과 조직을 둘러본다. 로그인하지 않아도 열린다.
 * 위에서 아래로 검색 → 맞춤 대기열 카드(로그인한 회원만) → 분야로 찾기 → 곧 모집해요(시작이 가까운 순, 줄마다 "열리면 알림") → 조직("활동 n개").
 * 지금 모집 중인 활동의 목록은 홈에 있다. 보여 줄 것이 없는 묶음은 그리지 않는다.
 * 한 줄은 프로그램(계약의 시리즈) 하나이고 대표 회차를 보여 준다: 서버의 발견 API(dearby-server docs/api/discover.md)가 묶어 준다.
 * 행 · 묶음 제목 · 빈 묶음 · 불러오지 못했을 때는 홈과 같은 부품이다. 줄을 누르면 대표 회차의 활동 화면으로 간다.
 * 발견 API가 아직 없는 서버에서는(404) 그 묶음을 그리지 않는다
 */
export function DiscoverPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const status = useSession((state) => state.status);
  const query = useDiscover((state) => state.query);
  const fieldId = useDiscover((state) => state.fieldId);
  const nowMin = nowMinute(useNow(60_000));
  // 검색어가 있으면 검색 중이다(계약 "검색 중인 상태"): 제목은 "검색", 머리에 뒤로 가기, 문서 제목도 "검색"
  const searching = query.trim() !== '';
  useEffect(() => {
    if (!searching) return;
    // 다른 탭에서 돌아올 때 Next가 도착한 뒤에 제목을 "발견 · Dearby"로 다시 써서 바뀐 것을 지켜보다 다시 맞춘다
    const rename = (from: string, to: string) => {
      if (!document.title.startsWith(from)) return;
      document.title = to + document.title.slice(from.length);
    };
    const apply = () => rename('발견', '검색');
    apply();
    // 제목 요소를 새로 갈아 끼우기도 해서 머리 전체를 본다
    const observer = new MutationObserver(apply);
    observer.observe(document.head, {
      childList: true,
      characterData: true,
      subtree: true,
    });
    return () => {
      observer.disconnect();
      rename('검색', '발견');
    };
  }, [searching]);

  // 발견이 내려가면(다른 화면으로 감) 대기열을 닫힌 값으로 돌린다(홈과 같다)
  useEffect(() => closeQueue, []);

  const select = (row: Activity) => {
    prefetchActivity(queryClient, row.id);
    const href = `/activities/${row.id}`;
    startNavigation(href);
    router.push(href);
  };

  return (
    <AppShell
      active="discover"
      title={searching ? '검색' : '발견'}
      // 뒤로 가기: 검색어를 비우고 발견의 처음 화면으로. 누른 단추가 사라지므로 초점은 제목으로 옮긴다
      back={
        searching
          ? {
              onClick: () => {
                setDiscoverQuery('');
                focusScreenTitle();
              },
            }
          : undefined
      }
      // 검색 캡슐: 탭 막대 바로 위에 떠 있는 유리 줄(시안 ⑬)
      floating={<SearchBar value={query} onChange={setDiscoverQuery} />}
    >
      <div className="mt-2">
        {searching ? (
          <SearchResults query={query} nowMin={nowMin} onSelect={select} />
        ) : (
          <>
            {status === 'signedIn' && (
              <div className="mb-4">
                <QueueEntry status={status} onLogin={() => {}} />
              </div>
            )}
            <Browse fieldId={fieldId} nowMin={nowMin} onSelect={select} />
          </>
        )}
      </div>
      <MatchQueueModal />
    </AppShell>
  );
}

/**
 * 탭 막대 위에 떠 있는 검색 줄(시안 ⑬): 유리 검색 캡슐(InputGroup glass, 돋보기). 활동 · 시리즈 · 조직의 이름을 찾는다.
 * 시안의 필터 원형 버튼은 계약 "발견"에 필터가 없고 서버에 거르는 값도 없어 두지 않았다
 */
function SearchBar({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <search>
      <InputGroup variant="glass">
        <InputGroupAddon>
          <Icon name="search" />
        </InputGroupAddon>
        <InputGroupInput
          type="text"
          inputMode="search"
          enterKeyHint="search"
          aria-label="활동, 조직 검색"
          placeholder="활동, 조직 검색"
          value={value}
          maxLength={100}
          autoComplete="off"
          onChange={(event) => onChange(event.target.value)}
        />
        {value !== '' && (
          <InputGroupAddon align="inline-end">
            <Button
              type="button"
              variant="plain"
              size="icon-sm"
              icon="close"
              aria-label="검색어 지우기"
              onClick={() => onChange('')}
            />
          </InputGroupAddon>
        )}
      </InputGroup>
    </search>
  );
}

/**
 * 둘러보기: 분야로 찾기 → 곧 모집해요 → 조직.
 * 분야 칩은 맨 앞의 "전체"와, 그 분야로 거른 목록이 비지 않는 분야다(GET /v1/fields?recruiting=true, 지난 시리즈만 있는 분야 포함). "전체"는 분야 없이 모든 시리즈(GET /v1/discover/activities). 고르면 "곧 모집해요" 자리에
 * 그 분야의 줄(모집 중, 모집 예정, 이어서 지난 시리즈: GET /v1/discover/activities?fieldId=)을 보여 주고 조직도 그 분야 것만 남긴다
 */
function Browse({
  fieldId,
  nowMin,
  onSelect,
}: {
  fieldId: string | null;
  nowMin: number;
  onSelect: (row: Activity) => void;
}) {
  const fields = useRecruitingFields();
  // 고른 분야가 더는 없으면(그 분야의 줄이 없어짐) 고르지 않은 것으로 본다. 분야를 받는 동안은 고른 것으로 두지 않는다
  const field = fields.data?.find((item) => item.id === fieldId) ?? null;
  // "전체": 분야 없이 모든 시리즈(모집 중, 모집 예정, 지난 시리즈). 조직은 아무것도 고르지 않았을 때와 같다
  const all = fieldId === ALL_FIELDS;
  const list = useDiscoverList(
    field ? { fieldId: field.id } : all ? {} : { status: 'UPCOMING' },
  );
  const organizations = useDiscoverOrganizations(field?.id ?? null);
  const lines = flattenDiscover(list.data);
  const found = organizations.data?.pages.flatMap((page) => page.items) ?? [];
  const settled =
    !fields.isPending && !list.isPending && !organizations.isPending;
  const nothing =
    settled &&
    !list.isError &&
    !organizations.isError &&
    (fields.data ?? []).length === 0 &&
    lines.length === 0 &&
    found.length === 0;

  if (nothing)
    return (
      <EmptyState icon={INBOX_ICON}>
        {emptyText('아직 모집 예정인 활동이 없어요')}
      </EmptyState>
    );
  return (
    <>
      {fields.data && fields.data.length > 0 && (
        <Section id="discover-fields" title="분야로 찾기">
          <ul role="list" className="flex flex-wrap gap-2 pt-1">
            <li>
              <Toggle
                pressed={all}
                onPressedChange={() => toggleDiscoverField(ALL_FIELDS)}
              >
                전체
              </Toggle>
            </li>
            {fields.data.map((item) => (
              <li key={item.id}>
                <Toggle
                  pressed={item.id === field?.id}
                  onPressedChange={() => toggleDiscoverField(item.id)}
                >
                  {item.name}
                </Toggle>
              </li>
            ))}
          </ul>
        </Section>
      )}
      <RegionChips />
      {/* 묶음 사이 간격(Section의 mt-4)은 감싼 영역 안에서 첫 요소라 먹지 않아 영역에 준다 */}
      <LoadingRegion loading={list.isPending} className="mt-4 first:mt-0">
        <LineSection
          // 분야를 바꾸면 펼친 것을 접고 처음 몇 개부터 다시 보여 준다
          key={field?.id ?? (all ? 'all' : 'upcoming')}
          id="discover-lines"
          title={
            field ? `${field.name} 활동` : all ? '전체 활동' : '곧 모집해요'
          }
          sub={
            field || all
              ? '모집 중, 모집 예정, 지난 시리즈 순'
              : '시작이 가까운 순'
          }
          lines={lines}
          loading={list.isPending}
          error={list.isError && !list.data}
          // 분야를 골랐는데 줄이 없으면 묶음을 지우지 않고 한 줄로 알린다(칩을 누른 결과가 보이게)
          empty={field || all ? '보여 드릴 활동이 아직 없어요' : undefined}
          more={
            list.hasNextPage
              ? {
                  busy: list.isFetchingNextPage,
                  failed: list.isFetchNextPageError,
                  fetch: () => void list.fetchNextPage(),
                }
              : undefined
          }
          onRetry={() => void list.refetch()}
          nowMin={nowMin}
          onSelect={onSelect}
        />
      </LoadingRegion>
      {found.length > 0 && (
        <Section id="discover-organizations" title="조직">
          <Preview
            key={field?.id ?? 'orgs'}
            items={found}
            label="조직"
            more={
              organizations.hasNextPage
                ? {
                    busy: organizations.isFetchingNextPage,
                    failed: organizations.isFetchNextPageError,
                    fetch: () => void organizations.fetchNextPage(),
                  }
                : undefined
            }
          >
            {(items) => (
              <RowList>
                {items.map((organization) => (
                  <OrganizationRow
                    key={organization.id}
                    organization={organization}
                    sub={`활동 ${organization.activityCount}개`}
                  />
                ))}
              </RowList>
            )}
          </Preview>
        </Section>
      )}
    </>
  );
}

/**
 * 지역으로 찾기(계약 "지역으로 찾기"): 칩 "내 주변", "온라인", 이어서 목록에 줄이 있는 시 · 도(GET /v1/regions).
 * 칩은 조건별 목록 화면(/discover/region)으로 가는 링크다. "내 주변"은 누를 때 위치를 묻는다(목록 화면에서)
 */
function RegionChips() {
  const regions = useRegions();
  const provinces = (regions.data ?? []).filter(
    (region) => region.programCount > 0,
  );
  return (
    <Section id="discover-regions" title="지역으로 찾기">
      <ul role="list" className="flex flex-wrap gap-2 pt-1">
        <li>
          <ChipLink
            href={conditionHref({ kind: 'near', radius: DEFAULT_RADIUS })}
            prefetch={false}
            onClick={() => {
              armLocation();
              startNavigation(REGION_PATH);
            }}
          >
            내 주변
          </ChipLink>
        </li>
        <li>
          <ChipLink
            href={conditionHref({ kind: 'online' })}
            prefetch={false}
            onClick={() => startNavigation(REGION_PATH)}
          >
            온라인
          </ChipLink>
        </li>
        {provinces.map((region) => (
          <li key={region.code}>
            <ChipLink
              href={conditionHref({
                kind: 'region',
                region: region.code,
                city: null,
              })}
              prefetch={false}
              onClick={() => startNavigation(REGION_PATH)}
            >
              {region.code}
            </ChipLink>
          </li>
        ))}
      </ul>
    </Section>
  );
}

/** 다음 쪽을 이어 받기 */
type More = { busy: boolean; failed: boolean; fetch: () => void };

/**
 * 처음 몇 개만 보여 주고 "모두 보기"로 그 자리에서 편다. 편 뒤에 다음 쪽이 있으면 "더 보기"로 이어 받는다
 * (둘 다 홈 목록의 "활동 더 보기"와 같은 버튼)
 */
function Preview<T>({
  items,
  label,
  more,
  children,
}: {
  items: T[];
  /** 버튼 이름에 붙이는 묶음 이름: "곧 모집해요 모두 보기" */
  label: string;
  more?: More;
  children: (items: T[]) => ReactNode;
}) {
  const [all, setAll] = useState(false);
  const folded = !all && (items.length > PREVIEW || more !== undefined);
  return (
    <>
      {children(all ? items : items.slice(0, PREVIEW))}
      {(folded || more) && (
        <div className="flex flex-col items-center text-center">
          {all && more?.failed && (
            <Text as="p" variant="caption" tone="muted" role="alert">
              더 불러오지 못했어요
            </Text>
          )}
          {folded ? (
            <Button
              type="button"
              variant="mint"
              size="sm"
              className="mt-3"
              aria-label={`${label} 모두 보기`}
              onClick={() => setAll(true)}
            >
              모두 보기
            </Button>
          ) : (
            more && (
              <Button
                type="button"
                variant="mint"
                size="sm"
                className="mt-3"
                // disabled로 하면 누른 순간 초점을 잃는다
                aria-disabled={more.busy || undefined}
                aria-busy={more.busy || undefined}
                aria-label={`${label} 더 보기`}
                onClick={() => {
                  if (!more.busy) more.fetch();
                }}
              >
                {more.busy
                  ? '불러오는 중'
                  : more.failed
                    ? '다시 불러오기'
                    : '더 보기'}
              </Button>
            )
          )}
        </div>
      )}
    </>
  );
}

/**
 * 활동 줄 묶음(곧 모집해요 · 고른 분야의 활동). 받는 동안은 행 스켈레톤, 못 받으면 다시 시도.
 * 줄이 없으면 그리지 않는다(empty를 주면 그 한 줄을 대신 둔다). 모집 예정인 줄에는 "열리면 알림", 지난 시리즈의 줄에는 "시리즈 팔로우"가 붙는다
 */
function LineSection({
  id,
  title,
  sub,
  lines,
  loading,
  error,
  empty,
  more,
  onRetry,
  nowMin,
  onSelect,
}: {
  id: string;
  title: string;
  sub?: string;
  lines: DiscoverItem[];
  loading: boolean;
  error: boolean;
  empty?: string;
  more?: More;
  onRetry: () => void;
  nowMin: number;
  onSelect: (row: Activity) => void;
}) {
  if (loading)
    return (
      <Section id={id} title={title} sub={sub}>
        <RowList>
          <ActivityRowSkeleton />
          <ActivityRowSkeleton />
          <ActivityRowSkeleton />
        </RowList>
      </Section>
    );
  if (error)
    return (
      <Section id={id} title={title}>
        <LoadError
          center
          message="활동을 불러오지 못했어요"
          onRetry={onRetry}
        />
      </Section>
    );
  if (lines.length === 0)
    return empty ? (
      <Section id={id} title={title}>
        <Text as="p" variant="body" tone="muted" className="py-2">
          {empty}
        </Text>
      </Section>
    ) : null;
  return (
    <Section id={id} title={title} sub={sub}>
      <Preview items={lines} label={title} more={more}>
        {(items) => (
          <RowList>
            {items.map((line) => (
              <FeedRow
                key={line.id}
                row={discoverLineRow(line, nowMin)}
                bundles={bundlesOf(line)}
                onSelect={onSelect}
                action={
                  line.recruitmentStatus === 'UPCOMING' ? (
                    <RecruitmentAlertButton
                      activityId={line.id}
                      name={line.name}
                      alerted={line.recruitmentAlert}
                      onSignIn={() => openLogin()}
                    />
                  ) : line.recruitmentStatus === 'CLOSED' ? (
                    <SeriesFollowButton
                      programId={line.program.id}
                      name={line.program.name}
                    />
                  ) : null
                }
              />
            ))}
          </RowList>
        )}
      </Preview>
    </Section>
  );
}

/**
 * 검색 결과(docs/api/discover.md "검색"): 검색어 하나로 활동(GET /v1/activities?q=) · 프로그램(GET /v1/programs?q=) · 조직(GET /v1/organizations?q=)을 찾는다.
 * 입력이 멈춘 뒤에 부르고 목록마다 첫 쪽만 보여 준다(조직은 "조직 더 보기"로 이어 받는다). 모집이 끝난 활동과 모집 중인 활동이 없는 프로그램도 나온다.
 * 결과가 없는 묶음은 그리지 않고, 셋 다 없으면 한 줄로 알린다
 */
function SearchResults({
  query,
  nowMin,
  onSelect,
}: {
  query: string;
  nowMin: number;
  onSelect: (row: Activity) => void;
}) {
  const settled = useDebounced(query.trim(), 300);
  const activities = useActivitySearch(settled);
  const programs = useProgramSearch(settled);
  const organizations = useOrganizationSearch(settled);
  const today = dayKeyAt(nowMin);
  const found: ActivitySummary[] = activities.data ?? [];
  const series = programs.data ?? [];
  const items = organizations.data?.pages.flatMap((page) => page.items) ?? [];
  const waiting =
    settled !== query.trim() ||
    activities.isPending ||
    programs.isPending ||
    organizations.isPending;
  const failed =
    activities.isError || programs.isError || organizations.isError;
  const none = found.length === 0 && series.length === 0 && items.length === 0;
  return (
    <LoadingRegion loading={waiting}>
      {found.length > 0 && (
        <Section id="discover-found" title="활동">
          <RowList>
            {found.map((activity) => (
              <FeedRow
                key={activity.id}
                row={discoverRow(activity, nowMin)}
                bundles={bundlesOf(activity)}
                onSelect={onSelect}
              />
            ))}
          </RowList>
        </Section>
      )}
      {series.length > 0 && (
        <Section id="discover-found-programs" title="프로그램">
          <RowList>
            {series.map((program) => (
              <ProgramListRow
                key={program.id}
                program={program}
                today={today}
              />
            ))}
          </RowList>
        </Section>
      )}
      {items.length > 0 && (
        <Section id="discover-found-organizations" title="조직">
          <RowList>
            {items.map((organization) => (
              <OrganizationRow
                key={organization.id}
                organization={organization}
              />
            ))}
          </RowList>
          {organizations.hasNextPage && (
            <div className="flex flex-col items-center text-center">
              <Button
                type="button"
                variant="mint"
                size="sm"
                className="mt-3"
                aria-disabled={organizations.isFetchingNextPage || undefined}
                aria-busy={organizations.isFetchingNextPage || undefined}
                onClick={() => {
                  if (!organizations.isFetchingNextPage)
                    void organizations.fetchNextPage();
                }}
              >
                {organizations.isFetchingNextPage
                  ? '불러오는 중'
                  : '조직 더 보기'}
              </Button>
            </div>
          )}
        </Section>
      )}
      {none &&
        (waiting ? (
          <RowList>
            <ActivityRowSkeleton />
            <ActivityRowSkeleton />
          </RowList>
        ) : failed ? (
          <LoadError
            center
            message="검색하지 못했어요"
            onRetry={() => {
              void activities.refetch();
              void programs.refetch();
              void organizations.refetch();
            }}
          />
        ) : (
          <Text as="p" variant="body" tone="muted" className="py-4 text-center">
            ‘{query.trim()}’에 맞는 활동, 프로그램, 조직이 없어요
          </Text>
        ))}
    </LoadingRegion>
  );
}
