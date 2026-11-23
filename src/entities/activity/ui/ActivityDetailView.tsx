'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import {
  ActionTiles,
  ActivityDetail,
  Avatar,
  Card,
  CardTitle,
  DetailHeader,
  HostLine,
  Icon,
  ItemGroup,
  ListRow,
  ScheduleCard,
  Svg,
  Text,
  Timeline,
} from '@dearby/design-system';
import { PlaceMapCard } from '@/entities/place';
import { hostOf, KindText, OpenedBadge, ProgramLink } from '@/entities/program';
import { startNavigation, useNow } from '@/shared/lib';
import { chooseText, groupsChanging } from '../lib/choices';
import { detailOf, scheduleGroupsOf } from '../lib/detail';
import { nowMinute } from '../lib/moment';
import {
  placeGroupsOf,
  placeName,
  type PlaceGroup,
} from '../lib/schedule-place';
import type { ActivityRecord, Schedule } from '../model/activity';
import { PlaceSheet } from './PlaceSheet';
import { trackIconOf } from './track-icons';

/** 상세 안의 작은 카드 */
function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card className="mt-4">
      <CardTitle>{title}</CardTitle>
      {children}
    </Card>
  );
}

/** 값 줄: 이름 + 값(시안 .ir) */
function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Text as="p" variant="body" className="py-1.5">
      <Text as="b" variant="body" weight="semibold" className="mr-2">
        {label}
      </Text>
      {children}
    </Text>
  );
}

/** 개설자 행(시안 ㉙-d): 사진(없으면 첫 글자) · 이름 · @핸들. 핸들이 있으면 그 사람의 공개 프로필로 간다 */
function OpenerRow({
  name,
  handle,
  imageUrl,
  initial,
}: {
  name: string;
  handle: string | null;
  imageUrl: string | null;
  initial: string;
}) {
  const media = (
    <Avatar size="sm" src={imageUrl ?? undefined} fallback={initial} />
  );
  const subtitle = handle ? `@${handle}` : undefined;
  if (!handle)
    return (
      <ItemGroup>
        <ListRow media={media} title={name} />
      </ItemGroup>
    );
  const href = `/users/${handle}`;
  return (
    <ItemGroup>
      <ListRow
        asChild
        media={media}
        title={name}
        subtitle={subtitle}
        trailing={<Icon name="chevronRight" className="size-4" />}
      >
        <Link href={href} onNavigate={() => startNavigation(href)} />
      </ListRow>
    </ItemGroup>
  );
}

/** 구분 묶음이 바꾸는 칸이면 값 대신 어떤 묶음을 골라야 보이는지 안내하고, 아니면 값을 그린다(표시 규칙) */
function Pending({ names }: { names: string[] }) {
  return (
    <Text as="span" variant="caption" tone="muted" block>
      {chooseText(names)}
    </Text>
  );
}

/** 일정마다 장소가 다를 때의 장소 목록: 이름 · 그 장소의 일정 수. 한 줄이 한 단추라 "장소 이름, 일정 3개"로 읽힌다 */
function PlaceList({
  groups,
  onOpen,
  className,
}: {
  groups: PlaceGroup[];
  onOpen: (key: string) => void;
  className?: string;
}) {
  return (
    <div className={className}>
      <Text as="p" variant="caption" tone="muted">
        일정마다 장소가 달라요
      </Text>
      <ul className="mt-1">
        {groups.map((group) => {
          const name = placeName(group.place);
          const count = `일정 ${group.uses.length}개`;
          return (
            <li key={group.key}>
              <button
                type="button"
                aria-label={`${name}, ${count}`}
                onClick={() => onOpen(group.key)}
                className="touch-target flex w-full items-center gap-2 rounded-lg py-2 text-left outline-none pressable focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Icon name="place" className="size-4 shrink-0" />
                <Text
                  as="span"
                  variant="body"
                  weight="semibold"
                  className="min-w-0 flex-1 truncate"
                >
                  {name}
                </Text>
                <Text as="span" variant="caption" tone="muted">
                  {count}
                </Text>
                <Icon name="chevronRight" className="size-4 shrink-0" />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * 활동 상세 본문(시안 ③ · ④). 디자인 시스템 ActivityDetail의 부품을 다시 조립한다:
 * 머리의 구분 고르기(Picker)는 하드코딩된 목록이라 쓰지 않고, 행동 타일 줄은 동작하는 타일만 받아 놓는다(actions: 내 활동에 추가 · 열리면 알림 · 캘린더 구독).
 * 종류 라벨은 디자인 시스템 목록에 없는 종류에서 멈추지 않게 KindText로 그린다.
 * 서버가 준 것만 그린다: 소개 글은 서버에 아직 없다. 구분은 이름만 나열하고 고르지 않으며(#108),
 * 항목이 덮어쓰는 칸은 값 대신 "〈묶음〉을 선택하면 볼 수 있어요" 안내다(고르기 전의 표시 규칙).
 */
export function ActivityDetailView({
  activity,
  approved,
  actions,
  timeline,
  placeSchedules,
}: {
  activity: ActivityRecord;
  /** 승인된 참여자 수(개설자 보기에서만 안다) */
  approved?: number;
  /**
   * 행동 타일(디자인 시스템 ActionTile)들. 시안의 행동 타일 줄(내 활동에 추가 · 캘린더 구독이 놓이는 자리: 메타 줄 아래, 일정 카드 위)에
   * 두 칸 격자로 놓는다. 지금 웹에서 동작하는 것은 모집 예정 활동의 "열리면 알림"뿐이다(features/recruitment-alert). 없으면 줄을 그리지 않는다
   */
  actions?: ReactNode;
  /**
   * 일정 자리에 그릴 것(선발 과정 카드와 일정 카드, features/activity-timeline). 지금의 일정 묶음을 받아 타임라인이 없는 서버에서 그대로 그린다.
   * 없으면 지금의 일정 묶음을 그린다
   */
  timeline?: (fallback: ReactNode) => ReactNode;
  /**
   * 일정마다 장소가 다른지 가르는 일정들(타임라인의 일정, 내 구분으로 해석한 것). 없으면 활동에 적은 일정으로 가른다.
   * 장소가 둘 이상이면 장소 칸에 "일정마다 장소가 달라요"와 장소 목록을 더한다
   */
  placeSchedules?: Schedule[];
}) {
  const [openedPlace, setOpenedPlace] = useState<string | null>(null);
  const nowMin = nowMinute(useNow(60_000));
  const d = detailOf(activity, nowMin, approved);
  const { groups, note } = scheduleGroupsOf(activity, nowMin);
  const links = activity.schedules.filter((schedule) => schedule.onlineUrl);
  const eligibilityPending = groupsChanging(activity, 'eligibility');
  const feePending = groupsChanging(activity, 'fee');
  const benefitsPending = groupsChanging(activity, 'benefits');
  const placePending = groupsChanging(activity, 'place');
  const { place, officialUrl, trackGroups, program } = activity;
  // 사용자가 연 프로그램의 회차(시안 ㉙-d): 직접 개설 캡슐과 개설자 행
  const opener = program.host?.type === 'USER' ? program.host : null;
  // 소개 더하기(둘째 시안 L②-b): 프로그램에 넣은 것만, 빈 묶음은 그리지 않는다
  const more = [
    { title: '이런 분께 추천해요', lines: program.recommendedFor },
    { title: '미리 알면 좋아요', lines: program.goodToKnow },
    { title: '얻어 가는 것', lines: program.takeaways },
  ].filter((group) => group.lines.length > 0);
  const hasFee = Boolean(activity.fee) || feePending.length > 0;
  const hasBenefits =
    activity.benefits.length > 0 || benefitsPending.length > 0;
  const placeDetail =
    place && (place.name ?? place.address) ? place : undefined;
  const placeGroups = placeGroupsOf(
    placeSchedules ?? activity.schedules,
    place,
  );
  const manyPlaces = placeGroups.length > 1;
  const openedGroup = placeGroups.find((group) => group.key === openedPlace);
  // 지금의 일정 묶음(선발 과정 / 활동 일정 목록). 타임라인 카드가 없는 서버에서 되돌아갈 때도 이것을 그린다
  const scheduleBlock = (groups.length > 0 || note || links.length > 0) && (
    <div className="mt-7">
      <ScheduleCard groups={[]}>
        <ScheduleCard.Title />
        <Timeline groups={[]}>
          {groups.map((group) => (
            <Timeline.Group key={group.title} group={group}>
              {group.items.map((item) => (
                <Timeline.Item key={item.id} item={item} />
              ))}
            </Timeline.Group>
          ))}
        </Timeline>
        <ScheduleCard.Note className="mt-1">{note}</ScheduleCard.Note>
        {/* 온라인 링크(#118): 타임라인 줄은 글만 받아 카드 아래에 눌러 여는 줄로 둔다 */}
        {links.length > 0 && (
          <ul className="mt-2 flex flex-col gap-1.5">
            {links.map((schedule) => (
              <li key={schedule.id}>
                <Text as="p" variant="caption">
                  <a
                    href={schedule.onlineUrl ?? undefined}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 font-semibold text-accent-foreground"
                  >
                    <Icon name="link" className="size-4" />
                    {schedule.title} 온라인 링크
                    <span className="sr-only">, 새 창</span>
                  </a>
                </Text>
              </li>
            ))}
          </ul>
        )}
      </ScheduleCard>
    </div>
  );
  return (
    <ActivityDetail d={d}>
      <ActivityDetail.Cover />
      <DetailHeader d={d}>
        <DetailHeader.Body>
          <div className="mb-1 flex items-center gap-2">
            <KindText kind={activity.program.kind} />
            {opener && <OpenedBadge />}
          </div>
          <ProgramLink program={activity.program} />
          <DetailHeader.Title />
        </DetailHeader.Body>
        {/* 배지 줄은 "D-3 · 마감" · "12월 9일 (수) · 마감"처럼 길 수 있어 고정 너비(w-14) 대신 글자 너비를 따른다 */}
        <DetailHeader.Badges className="w-auto min-w-14" />
      </DetailHeader>
      <ActivityDetail.Metas />
      {actions && (
        // 디자인 시스템 ActivityDetail.Actions와 같은 자리 · 간격(mt-6)이고 타일은 같은 너비로 나눈다(두 칸, 셋째부터 다음 줄)
        <div className="mt-6">
          <ActionTiles>{actions}</ActionTiles>
        </div>
      )}
      {timeline ? timeline(scheduleBlock) : scheduleBlock}
      {(activity.eligibility.length > 0 || eligibilityPending.length > 0) && (
        <Section title="자격">
          {eligibilityPending.length > 0 ? (
            <Pending names={eligibilityPending} />
          ) : (
            <ul>
              {activity.eligibility.map((line) => (
                <Text as="li" variant="body" key={line} className="py-1.5">
                  {line}
                </Text>
              ))}
            </ul>
          )}
        </Section>
      )}
      {(placeDetail || manyPlaces || placePending.length > 0) && (
        <Section title="장소">
          {placePending.length > 0 ? (
            <Pending names={placePending} />
          ) : (
            (placeDetail || manyPlaces) && (
              <>
                {placeDetail?.name && (
                  <Text as="p" variant="innerTitle">
                    {placeDetail.name}
                  </Text>
                )}
                {placeDetail?.address && (
                  <Text as="p" variant="caption" tone="muted">
                    {placeDetail.address}
                  </Text>
                )}
                {placeDetail && <PlaceMapCard place={placeDetail} />}
                {manyPlaces && (
                  <PlaceList
                    groups={placeGroups}
                    onOpen={setOpenedPlace}
                    className={placeDetail ? 'mt-4' : undefined}
                  />
                )}
              </>
            )
          )}
        </Section>
      )}
      <PlaceSheet
        group={openedGroup ?? null}
        nowMin={nowMin}
        onClose={() => setOpenedPlace(null)}
      />
      {opener && (
        <Section title="개설자">
          <OpenerRow
            name={opener.name}
            handle={opener.handle}
            imageUrl={opener.logoUrl}
            initial={opener.initial}
          />
        </Section>
      )}
      {(program.description || more.length > 0 || hasFee || hasBenefits) && (
        <Section title="소개">
          {program.description && (
            <Text as="p" variant="body" className="py-1.5">
              {program.description}
            </Text>
          )}
          {more.map((group) => (
            <div key={group.title} className="py-1.5">
              <Text as="p" variant="caption" tone="muted">
                {group.title}
              </Text>
              <ul>
                {group.lines.map((line) => (
                  <Text as="li" variant="body" key={line} className="py-0.5">
                    {line}
                  </Text>
                ))}
              </ul>
            </div>
          ))}
          {hasFee && (
            <Row label="참여비">
              {feePending.length > 0 ? (
                <Pending names={feePending} />
              ) : (
                activity.fee
              )}
            </Row>
          )}
          {hasBenefits && (
            <Row label="혜택">
              {benefitsPending.length > 0 ? (
                <Pending names={benefitsPending} />
              ) : (
                activity.benefits.join(' · ')
              )}
            </Row>
          )}
        </Section>
      )}
      {trackGroups.length > 0 && (
        <Section title="구분">
          <ul className="flex flex-col gap-3">
            {trackGroups.map((group) => (
              <li key={group.id}>
                <Text
                  as="p"
                  variant="caption"
                  tone="muted"
                  className="mb-1.5 flex items-center gap-1.5 [&>svg]:size-[15px]"
                >
                  <Svg src={trackIconOf(group.icon)} />
                  {group.name}
                </Text>
                <ul aria-label={group.name} className="flex flex-wrap gap-1.5">
                  {group.tracks.map((track) => (
                    <li
                      key={track.id}
                      className="rounded-full bg-accent px-2.5 py-1.5 text-[13px] font-semibold text-mint-foreground"
                    >
                      {track.name}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </Section>
      )}
      {officialUrl && (
        <Section title="주최">
          <HostLine {...hostOf(activity.program)} />
          <Text as="p" variant="caption" className="mt-3">
            <a
              href={officialUrl}
              target="_blank"
              rel="noreferrer"
              className="relative touch-target font-semibold text-accent-foreground"
            >
              공식 안내 보기
              <span className="sr-only">, 새 창</span>
            </a>
          </Text>
        </Section>
      )}
    </ActivityDetail>
  );
}
