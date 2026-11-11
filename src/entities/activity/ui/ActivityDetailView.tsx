'use client';

import type { ReactNode } from 'react';
import {
  ActivityDetail,
  Card,
  CardTitle,
  DetailHeader,
  HostLine,
  ScheduleCard,
  Svg,
  Text,
  Timeline,
} from '@dearby/design-system';
import { hostOf, KindText, ProgramLink } from '@/entities/program';
import { useNow } from '@/shared/lib';
import { chooseText, groupsChanging } from '../lib/choices';
import { detailOf, scheduleGroupsOf } from '../lib/detail';
import { nowMinute } from '../lib/moment';
import type { ActivityRecord } from '../model/activity';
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

/** 구분 묶음이 바꾸는 칸이면 값 대신 어떤 묶음을 골라야 보이는지 안내하고, 아니면 값을 그린다(표시 규칙) */
function Pending({ names }: { names: string[] }) {
  return (
    <Text as="span" variant="caption" tone="muted" block>
      {chooseText(names)}
    </Text>
  );
}

/**
 * 활동 상세 본문(시안 ③ · ④). 디자인 시스템 ActivityDetail의 부품을 다시 조립한다:
 * 머리의 구분 고르기(Picker)는 하드코딩된 목록이고 행동 타일(내 활동에 추가 · 캘린더 구독)은 아직 동작하지 않아 쓰지 않고,
 * 종류 라벨은 디자인 시스템 목록에 없는 종류에서 멈추지 않게 KindText로 그린다.
 * 서버가 준 것만 그린다: 소개 글은 서버에 아직 없다. 구분은 이름만 나열하고 고르지 않으며(#108),
 * 항목이 덮어쓰는 칸은 값 대신 "〈묶음〉을 선택하면 볼 수 있어요" 안내다(고르기 전의 표시 규칙).
 */
export function ActivityDetailView({ activity }: { activity: ActivityRecord }) {
  const nowMin = nowMinute(useNow(60_000));
  const d = detailOf(activity, nowMin);
  const { groups, note } = scheduleGroupsOf(activity, nowMin);
  const eligibilityPending = groupsChanging(activity, 'eligibility');
  const feePending = groupsChanging(activity, 'fee');
  const benefitsPending = groupsChanging(activity, 'benefits');
  const placePending = groupsChanging(activity, 'place');
  const { place, officialUrl, trackGroups } = activity;
  const placeDetail =
    place && (place.name ?? place.address) ? place : undefined;
  return (
    <ActivityDetail d={d}>
      <ActivityDetail.Cover />
      <DetailHeader d={d}>
        <DetailHeader.Body>
          <KindText kind={activity.program.kind} className="mb-1" />
          <ProgramLink program={activity.program} />
          <DetailHeader.Title />
        </DetailHeader.Body>
        <DetailHeader.Badges />
      </DetailHeader>
      <ActivityDetail.Metas />
      {(groups.length > 0 || note) && (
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
          </ScheduleCard>
        </div>
      )}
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
      {(placeDetail || placePending.length > 0) && (
        <Section title="장소">
          {placePending.length > 0 ? (
            <Pending names={placePending} />
          ) : (
            placeDetail && (
              <>
                {placeDetail.name && (
                  <Text as="p" variant="innerTitle">
                    {placeDetail.name}
                  </Text>
                )}
                {placeDetail.address && (
                  <Text as="p" variant="caption" tone="muted">
                    {placeDetail.address}
                  </Text>
                )}
              </>
            )
          )}
        </Section>
      )}
      {(activity.fee ||
        feePending.length > 0 ||
        activity.benefits.length > 0 ||
        benefitsPending.length > 0) && (
        <Section title="소개">
          {(activity.fee || feePending.length > 0) && (
            <Row label="참여비">
              {feePending.length > 0 ? (
                <Pending names={feePending} />
              ) : (
                activity.fee
              )}
            </Row>
          )}
          {(activity.benefits.length > 0 || benefitsPending.length > 0) && (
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
              className="font-semibold text-primary"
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
