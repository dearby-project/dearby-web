'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  ActivityRowSkeleton,
  Button,
  RowList,
  Text,
} from '@dearby/design-system';
import {
  flattenDiscover,
  nowMinute,
  useDiscoverList,
} from '@/entities/activity';
import { useRegions } from '@/entities/region';
import {
  armLocation,
  ChipLink,
  conditionHref,
  DEFAULT_RADIUS,
  parseCondition,
  RADII,
  RegionLines,
  useDevicePosition,
  type RegionCondition,
} from '@/features/region-filter';
import { ApiError } from '@/shared/api';
import { cameFromApp, startNavigation, useNow } from '@/shared/lib';
import {
  EmptyState,
  emptyText,
  INBOX_ICON,
  LoadError,
  LoadingRegion,
  MoreButton,
  Section,
} from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';

const chips = 'flex flex-wrap gap-2 pt-1';

/** 조건 이름(목록 묶음 제목) */
function titleOf(condition: RegionCondition) {
  switch (condition.kind) {
    case 'near':
      return '내 주변 활동';
    case 'online':
      return '온라인 활동';
    case 'region':
      return `${condition.city ?? condition.region} 활동`;
    case 'org':
      return '주변 활동';
    default:
      return '지역으로 찾기';
  }
}

/**
 * 지역으로 찾기의 조건별 활동 목록(/discover/region, 계약 "지역으로 찾기", 흐름은 docs/flows/discover.md "지역으로 찾기").
 * 조건은 주소에 실려 뒤로 가기 · 공유가 된다(내 주변 · 온라인 · 시 · 도 가운데 하나, 시 · 도면 시 · 군 · 구, 조직 주변이면 조직 id).
 * 위에 필터 칩, 내 주변이면 반경(3 · 10 · 30km)과 줄마다 거리. 조건을 바꿔도 이력은 한 칸이라 뒤로 가면 발견으로 돌아간다.
 * 줄과 서버 조건은 발견 목록(GET /v1/discover/activities)이다. 고른 조건은 기억하지 않는다
 */
export function DiscoverRegionPage() {
  const router = useRouter();
  const params = useSearchParams();
  const condition = parseCondition((name) => params.get(name));
  const nowMin = nowMinute(useNow(60_000));
  const regions = useRegions();
  const near = condition.kind === 'near';
  const { position, request } = useDevicePosition(near);

  // 얻어 둔 위치는 "내 주변" 조건일 때만 쓴다. 이 화면은 조건을 바꿔도 같은 화면이라 위치 상태가 남는데,
  // 그 좌표를 온라인 · 시 · 도 조건의 요청에 함께 실으면 두 조건이 겹쳐 목록이 비었다(반경을 고른 뒤 다른 지역을 고르면 결과 없음)
  const ready = near && position.status === 'ready' ? position.near : null;
  const list = useDiscoverList({
    near: ready,
    nearOrganizationId: condition.kind === 'org' ? condition.id : null,
    radiusKm:
      condition.kind === 'near' || condition.kind === 'org'
        ? condition.radius
        : undefined,
    region:
      condition.kind === 'region' ? (condition.city ?? condition.region) : null,
    online: condition.kind === 'online',
    // 조직 주변 활동은 모집 중 · 모집 예정만(계약 "조직 페이지"). 나머지 조건은 지난 시리즈까지 보인다
    openOnly: condition.kind === 'org',
    enabled:
      condition.kind !== 'none' &&
      (condition.kind !== 'near' || ready !== null),
  });
  const lines = flattenDiscover(list.data);
  // 모르는 시 · 도 · 모양이 틀린 조건은 서버가 400으로 돌려준다: 오류로 막지 않고 조건을 다시 고르게 한다
  const badCondition =
    list.error instanceof ApiError && list.error.status === 400;

  const go = (href: string) => {
    startNavigation(href.split('?')[0]);
    router.push(href);
  };

  const radiusRow = (
    current: Extract<RegionCondition, { kind: 'near' | 'org' }>,
  ) => (
    <div className="mt-3">
      <Text as="p" variant="caption" tone="muted" id="region-radius">
        반경
      </Text>
      <ul role="list" aria-labelledby="region-radius" className={chips}>
        {RADII.map((value) => (
          <li key={value}>
            <ChipLink
              on={value === current.radius}
              replace
              scroll={false}
              prefetch={false}
              aria-label={`반경 ${value}킬로미터`}
              href={conditionHref({ ...current, radius: value })}
            >
              {value}km
            </ChipLink>
          </li>
        ))}
      </ul>
    </div>
  );

  const province =
    condition.kind === 'region'
      ? regions.data?.find((region) => region.code === condition.region)
      : undefined;
  const visibleRegions = (regions.data ?? []).filter(
    (region) =>
      region.programCount > 0 ||
      (condition.kind === 'region' && region.code === condition.region),
  );

  // 비었을 때 반경을 한 단계 넓히는 주소(30km면 없다)
  const widen =
    condition.kind === 'near' || condition.kind === 'org'
      ? RADII.find((value) => value > condition.radius)
      : undefined;
  const widenHref =
    widen && (condition.kind === 'near' || condition.kind === 'org')
      ? conditionHref({ ...condition, radius: widen })
      : null;

  return (
    <AppShell
      active="discover"
      title="지역으로 찾기"
      // 발견에서 왔으면 보던 자리로, 주소로 바로 열었으면 발견으로
      back={{
        onClick: () => (cameFromApp() ? router.back() : go('/discover')),
      }}
    >
      <div className="pt-2">
        {condition.kind !== 'org' && (
          <nav aria-label="지역 조건">
            <ul role="list" className={chips}>
              <li>
                <ChipLink
                  on={near}
                  replace
                  scroll={false}
                  prefetch={false}
                  href={conditionHref({ kind: 'near', radius: DEFAULT_RADIUS })}
                  onClick={() => {
                    if (!near) armLocation();
                  }}
                >
                  내 주변
                </ChipLink>
              </li>
              <li>
                <ChipLink
                  on={condition.kind === 'online'}
                  replace
                  scroll={false}
                  prefetch={false}
                  href={conditionHref({ kind: 'online' })}
                >
                  온라인
                </ChipLink>
              </li>
              {visibleRegions.map((region) => (
                <li key={region.code}>
                  <ChipLink
                    on={
                      condition.kind === 'region' &&
                      condition.region === region.code
                    }
                    replace
                    scroll={false}
                    prefetch={false}
                    href={conditionHref({
                      kind: 'region',
                      region: region.code,
                      city: null,
                    })}
                  >
                    {region.code}
                  </ChipLink>
                </li>
              ))}
            </ul>
          </nav>
        )}
        {province && province.cities.length > 0 && (
          <div className="mt-3">
            <Text as="p" variant="caption" tone="muted" id="region-cities">
              시 · 군 · 구
            </Text>
            <ul role="list" aria-labelledby="region-cities" className={chips}>
              <li>
                <ChipLink
                  on={condition.kind === 'region' && condition.city === null}
                  replace
                  scroll={false}
                  prefetch={false}
                  href={conditionHref({
                    kind: 'region',
                    region: province.code,
                    city: null,
                  })}
                >
                  전체
                </ChipLink>
              </li>
              {province.cities.map((city) => (
                <li key={city.code}>
                  <ChipLink
                    on={
                      condition.kind === 'region' &&
                      condition.city === city.code
                    }
                    replace
                    scroll={false}
                    prefetch={false}
                    href={conditionHref({
                      kind: 'region',
                      region: province.code,
                      city: city.code,
                    })}
                  >
                    {city.name}
                  </ChipLink>
                </li>
              ))}
            </ul>
          </div>
        )}
        {(condition.kind === 'near' || condition.kind === 'org') &&
          radiusRow(condition)}

        <div className="mt-5">
          {condition.kind === 'none' || badCondition ? (
            <EmptyState icon={INBOX_ICON}>
              {emptyText('찾을 지역을 골라 주세요')}
            </EmptyState>
          ) : near && ready === null ? (
            <LocationNotice status={position.status} onRequest={request} />
          ) : (
            <LoadingRegion loading={list.isPending}>
              <Section
                id="region-lines"
                title={titleOf(condition)}
                sub={
                  condition.kind === 'near' || condition.kind === 'org'
                    ? `반경 ${condition.radius}km, 가까운 순`
                    : '모집 중, 모집 예정, 지난 시리즈 순'
                }
              >
                {list.isPending ? (
                  <RowList>
                    <ActivityRowSkeleton />
                    <ActivityRowSkeleton />
                    <ActivityRowSkeleton />
                  </RowList>
                ) : list.isError && !list.data ? (
                  <LoadError
                    center
                    message="활동을 불러오지 못했어요"
                    onRetry={() => void list.refetch()}
                  />
                ) : lines.length === 0 ? (
                  <EmptyState icon={INBOX_ICON}>
                    {emptyText('이 조건에 맞는 활동이 아직 없어요')}
                    <Text as="p" variant="caption" tone="muted">
                      {condition.kind === 'org'
                        ? '반경을 넓혀 보세요'
                        : '위에서 다른 조건을 골라 보세요'}
                    </Text>
                    {widenHref && (
                      <Button asChild variant="mint">
                        <Link
                          replace
                          scroll={false}
                          prefetch={false}
                          href={widenHref}
                        >
                          반경 {widen}km로 넓히기
                        </Link>
                      </Button>
                    )}
                  </EmptyState>
                ) : (
                  <>
                    <RegionLines lines={lines} nowMin={nowMin} />
                    {list.hasNextPage && (
                      <div className="flex flex-col items-center text-center">
                        <MoreButton
                          label={`${titleOf(condition)} 더 보기`}
                          failedMessage="활동을 더 불러오지 못했어요"
                          fetching={list.isFetchingNextPage}
                          failed={list.isFetchNextPageError}
                          onMore={() => void list.fetchNextPage()}
                        />
                      </div>
                    )}
                  </>
                )}
              </Section>
            </LoadingRegion>
          )}
        </div>
      </div>
    </AppShell>
  );
}

/**
 * 내 주변인데 아직 위치가 없을 때(계약 "내 주변"): 묻기 전 · 묻는 중 · 거절 · 얻지 못함. 오류로 막지 않고 시 · 도 칩으로 찾는 길을 안내한다.
 * 웹은 설정 화면으로 보내는 길이 없어 브라우저의 사이트 설정에서 허용하라고 알린다
 */
function LocationNotice({
  status,
  onRequest,
}: {
  status: 'idle' | 'asking' | 'ready' | 'denied' | 'failed';
  onRequest: () => void;
}) {
  if (status === 'asking')
    return (
      <div role="status" className="py-4 text-center">
        {emptyText('내 위치를 확인하고 있어요')}
      </div>
    );
  const unavailable = status === 'denied' || status === 'failed';
  return (
    <div className="flex flex-col items-center gap-2 py-4 text-center">
      <Text as="p" variant="rowTitle" role={unavailable ? 'alert' : undefined}>
        {unavailable ? '위치를 쓸 수 없어요' : '내 주변 활동을 찾아 드려요'}
      </Text>
      <Text as="p" variant="body" tone="muted">
        {status === 'denied'
          ? '브라우저의 사이트 설정에서 위치를 허용하면 내 주변 활동을 볼 수 있어요. 위의 시 · 도 칩으로도 찾을 수 있어요'
          : status === 'failed'
            ? '지금은 위치를 가져오지 못했어요. 다시 시도하거나 위의 시 · 도 칩으로 찾아 보세요'
            : '찾는 동안만 기기의 위치를 쓰고, 저장하지 않아요'}
      </Text>
      <Button type="button" variant="mint" className="mt-1" onClick={onRequest}>
        {unavailable ? '다시 시도' : '내 위치로 찾기'}
      </Button>
    </div>
  );
}
