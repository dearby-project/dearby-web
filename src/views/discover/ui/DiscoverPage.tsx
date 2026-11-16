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
  discoverLines,
  discoverRow,
  FeedRow,
  fieldsOf,
  inField,
  nowMinute,
  organizationsOf,
  prefetchActivity,
  searchLines,
  useDiscoverActivities,
  type DiscoverLine,
} from '@/entities/activity';
import {
  OrganizationRow,
  useOrganizationSearch,
} from '@/entities/organization';
import type { OrganizationSummary } from '@/entities/program';
import { useSession } from '@/entities/session';
import {
  closeQueue,
  MatchQueueModal,
  openQueue,
  QUEUE_COVERS,
  QUEUE_TOTAL,
  QueueEntry,
  useMatchQueue,
} from '@/features/match-queue';
import { startNavigation, useDebounced, useNow } from '@/shared/lib';
import {
  EmptyState,
  emptyText,
  INBOX_ICON,
  LoadError,
  LoadingRegion,
  Section,
} from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';
import {
  setDiscoverQuery,
  toggleDiscoverField,
  useDiscover,
} from '../model/store';

/** 묶음마다 처음 보여 주는 줄 수. 더 있으면 "모두 보기"로 그 자리에서 편다 */
const PREVIEW = 5;

/**
 * 발견(/discover, 계약 "발견", 흐름은 docs/flows/discover.md): 공개된 활동과 조직을 둘러본다. 로그인하지 않아도 열린다.
 * 위에서 아래로 검색 → 맞춤 대기열 카드(로그인한 회원만) → 분야로 찾기 → 곧 모집해요(시작이 가까운 순) → 조직. 지금 모집 중인 활동의 목록은 홈에 있다.
 * 보여 줄 것이 없는 묶음은 그리지 않는다. 한 줄은 프로그램(계약의 시리즈) 하나이고 대표 회차를 보여 준다(entities/activity의 lib/discover.ts).
 * 행 · 묶음 제목 · 빈 묶음 · 불러오지 못했을 때는 홈과 같은 부품이다. 줄을 누르면 대표 회차의 활동 화면으로 간다.
 * 서버에 발견 전용 목록 · 검색이 없어 모집 목록 둘(GET /v1/activities, 100개까지)을 받아 화면에서 묶고 거른다. "열리면 알림"은 서버에 없어 두지 않았다
 */
export function DiscoverPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const status = useSession((state) => state.status);
  const seen = useMatchQueue((state) => state.seen);
  const query = useDiscover((state) => state.query);
  const fieldId = useDiscover((state) => state.fieldId);
  const open = useDiscoverActivities('OPEN');
  const upcoming = useDiscoverActivities('UPCOMING');
  const nowMin = nowMinute(useNow(60_000));

  // 발견이 내려가면(다른 화면으로 감) 대기열을 닫힌 값으로 돌린다(홈과 같다)
  useEffect(() => closeQueue, []);

  const select = (row: Activity) => {
    prefetchActivity(queryClient, row.id);
    const href = `/activities/${row.id}`;
    startNavigation(href);
    router.push(href);
  };

  const loading = open.isPending || upcoming.isPending;
  const failed = !loading && (!open.data || !upcoming.data);
  const lines = discoverLines(open.data ?? [], upcoming.data ?? []);
  const searching = query.trim() !== '';

  return (
    <AppShell active="discover" title="발견">
      <div className="pt-2">
        <SearchField value={query} onChange={setDiscoverQuery} />
      </div>
      <div className="mt-5">
        {searching ? (
          <SearchResults
            query={query}
            lines={lines}
            loading={loading}
            nowMin={nowMin}
            onSelect={select}
          />
        ) : (
          <>
            {status === 'signedIn' && (
              <div className="mb-4">
                <QueueEntry
                  status={status}
                  covers={QUEUE_COVERS}
                  seen={seen}
                  total={QUEUE_TOTAL}
                  onOpen={openQueue}
                  onLogin={() => {}}
                />
              </div>
            )}
            <LoadingRegion loading={loading}>
              {loading ? (
                <Section id="discover-upcoming" title="곧 모집해요">
                  <RowList>
                    <ActivityRowSkeleton />
                    <ActivityRowSkeleton />
                    <ActivityRowSkeleton />
                  </RowList>
                </Section>
              ) : failed ? (
                <LoadError
                  center
                  message="활동을 불러오지 못했어요"
                  onRetry={() => {
                    void open.refetch();
                    void upcoming.refetch();
                  }}
                />
              ) : (
                <Browse
                  lines={lines}
                  fieldId={fieldId}
                  nowMin={nowMin}
                  onSelect={select}
                />
              )}
            </LoadingRegion>
          </>
        )}
      </div>
      <MatchQueueModal />
    </AppShell>
  );
}

/** 맨 위 검색 칸(직업 고르기의 검색 칸과 같은 조립: 채운 캡슐 + 돋보기). 활동 · 프로그램 · 조직의 이름을 찾는다 */
function SearchField({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <search>
      <InputGroup variant="filled">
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
 * 둘러보기: 분야로 찾기 → 곧 모집해요 → 조직. 지금 모집 중인 활동의 목록은 홈에 있어 여기에는 두지 않는다(계약 "발견").
 * 분야를 고르면 "곧 모집해요" 자리에 그 분야의 활동(모집 중 먼저, 이어서 모집 예정)을 보여 주고 조직도 그 분야 것만 남긴다
 */
function Browse({
  lines,
  fieldId,
  nowMin,
  onSelect,
}: {
  lines: DiscoverLine[];
  fieldId: string | null;
  nowMin: number;
  onSelect: (row: Activity) => void;
}) {
  const fields = fieldsOf(lines);
  // 고른 분야가 더는 없으면(그 분야의 모집이 끝남) 고르지 않은 것으로 본다
  const field = fields.find((item) => item.id === fieldId) ?? null;
  const shown = inField(lines, field?.id ?? null);
  const upcomings = lines.filter((line) => line.status === 'UPCOMING');
  const organizations = organizationsOf(shown);

  if (lines.length === 0)
    return (
      <EmptyState icon={INBOX_ICON}>
        {emptyText('아직 모집 중이거나 모집 예정인 활동이 없어요')}
      </EmptyState>
    );
  return (
    <>
      {fields.length > 0 && (
        <Section id="discover-fields" title="분야로 찾기">
          <ul role="list" className="flex flex-wrap gap-2 pt-1">
            {fields.map((item) => (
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
      {field ? (
        <LineSection
          // 분야를 바꾸면 펼친 것을 접고 처음 몇 개부터 다시 보여 준다
          key={field.id}
          id="discover-field-lines"
          title={`${field.name} 활동`}
          sub="모집 중, 모집 예정 순"
          lines={shown}
          nowMin={nowMin}
          onSelect={onSelect}
        />
      ) : (
        <LineSection
          id="discover-upcoming"
          title="곧 모집해요"
          sub="시작이 가까운 순"
          lines={upcomings}
          nowMin={nowMin}
          onSelect={onSelect}
        />
      )}
      <OrganizationSection
        key={field?.id ?? 'all'}
        organizations={organizations}
      />
    </>
  );
}

/** 처음 몇 개만 보여 주고 "모두 보기"로 그 자리에서 편다(홈 목록의 "활동 더 보기"와 같은 버튼) */
function Preview<T>({
  items,
  label,
  children,
}: {
  items: T[];
  /** 버튼 이름: "곧 모집해요 모두 보기" */
  label: string;
  children: (items: T[]) => ReactNode;
}) {
  const [all, setAll] = useState(false);
  const more = items.length - PREVIEW;
  return (
    <>
      {children(all ? items : items.slice(0, PREVIEW))}
      {!all && more > 0 && (
        <div className="flex flex-col items-center text-center">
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
        </div>
      )}
    </>
  );
}

/** 활동 줄 묶음(곧 모집해요 · 고른 분야의 활동 · 검색 결과). 줄이 없으면 그리지 않는다 */
function LineSection({
  id,
  title,
  sub,
  lines,
  nowMin,
  onSelect,
}: {
  id: string;
  title: string;
  sub?: string;
  lines: DiscoverLine[];
  nowMin: number;
  onSelect: (row: Activity) => void;
}) {
  if (lines.length === 0) return null;
  return (
    <Section id={id} title={title} sub={sub}>
      <Preview items={lines} label={title}>
        {(items) => (
          <RowList>
            {items.map((line) => (
              <FeedRow
                key={line.activity.id}
                row={discoverRow(line, nowMin)}
                bundles={bundlesOf(line.activity)}
                onSelect={onSelect}
              />
            ))}
          </RowList>
        )}
      </Preview>
    </Section>
  );
}

/** 조직 묶음: 누르면 조직 화면으로 간다(조직 화면의 하위 조직 행과 같은 부품). 없으면 그리지 않는다 */
function OrganizationSection({
  organizations,
}: {
  organizations: OrganizationSummary[];
}) {
  if (organizations.length === 0) return null;
  return (
    <Section id="discover-organizations" title="조직">
      <Preview items={organizations} label="조직">
        {(items) => (
          <RowList>
            {items.map((organization) => (
              <OrganizationRow
                key={organization.id}
                organization={organization}
              />
            ))}
          </RowList>
        )}
      </Preview>
    </Section>
  );
}

/**
 * 검색 결과: 받은 모집 목록에서 이름(활동 · 프로그램 · 여는 쪽)이 맞는 줄과, 서버의 조직 이름 검색(GET /v1/organizations?q=) 결과.
 * 조직 검색은 입력이 멈춘 뒤에 부른다. 둘 다 없으면 한 줄로 알린다
 */
function SearchResults({
  query,
  lines,
  loading,
  nowMin,
  onSelect,
}: {
  query: string;
  lines: DiscoverLine[];
  loading: boolean;
  nowMin: number;
  onSelect: (row: Activity) => void;
}) {
  const settled = useDebounced(query.trim(), 300);
  const organizations = useOrganizationSearch(settled);
  const found = searchLines(lines, query);
  const items = organizations.data?.pages.flatMap((page) => page.items) ?? [];
  const waiting =
    loading || settled !== query.trim() || organizations.isPending;
  return (
    <LoadingRegion loading={waiting}>
      <LineSection
        id="discover-found"
        title="활동"
        lines={found}
        nowMin={nowMin}
        onSelect={onSelect}
      />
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
      {found.length === 0 &&
        items.length === 0 &&
        (waiting ? (
          <RowList>
            <ActivityRowSkeleton />
            <ActivityRowSkeleton />
          </RowList>
        ) : organizations.isError ? (
          <LoadError
            center
            message="조직을 찾지 못했어요"
            onRetry={() => void organizations.refetch()}
          />
        ) : (
          <Text as="p" variant="body" tone="muted" className="py-4 text-center">
            ‘{query.trim()}’에 맞는 활동이나 조직이 없어요
          </Text>
        ))}
    </LoadingRegion>
  );
}
