'use client';

import Link from 'next/link';
import { Icon, ListGroup, ListRow } from '@dearby/design-system';
import {
  cardActivitySubtitle,
  type CardActivity,
  type GuestReceivedCard,
} from '@/entities/card';
import { period } from '@/entities/project';
import { startNavigation } from '@/shared/lib';
import { metDay } from '../lib/met';

const chevron = <Icon name="chevronRight" className="size-4" />;

/**
 * 받은 명함의 항목들(회원과 게스트의 받은 명함 화면이 함께 쓴다): 실명 · 만난 날 · 만난 곳 → 참여 중인 활동 · 지난 활동 → 프로젝트.
 * 받지 못한 항목은 없는 것과 똑같이 그리지 않는다
 */
export function CardFacts({ card }: { card: GuestReceivedCard }) {
  const { profile, activity } = card;
  const activityHref = activity ? `/activities/${activity.id}` : null;
  return (
    <>
      <ListGroup className="mt-6">
        {profile.realName && (
          <ListRow title="실명" trailing={profile.realName} />
        )}
        <ListRow
          icon="calendar"
          title="만난 날"
          trailing={metDay(card.metAt)}
        />
        {activity && activityHref && (
          <ListRow
            asChild
            icon="place"
            title={activity.name}
            subtitle="만난 곳"
            trailing={chevron}
          >
            <Link
              href={activityHref}
              onNavigate={() => startNavigation(activityHref)}
            />
          </ListRow>
        )}
      </ListGroup>
      <Activities
        title="참여 중인 활동"
        items={profile.participatingActivities}
      />
      <Activities title="지난 활동" items={profile.pastActivities} />
      {profile.projects.length > 0 && (
        <ListGroup title="프로젝트">
          {profile.projects.map((project) => (
            <ListRow
              key={project.id}
              title={project.name}
              subtitle={period(project.from, project.to)}
            />
          ))}
        </ListGroup>
      )}
    </>
  );
}

/** 명함으로 받은 활동 기록 한 묶음. 줄을 누르면 그 활동 화면으로 간다. 수료면 "수료", 본인이 남긴 기록에는 "본인이 기록함". 없으면 그리지 않는다 */
function Activities({
  title,
  items,
}: {
  title: string;
  items: CardActivity[];
}) {
  if (items.length === 0) return null;
  return (
    <ListGroup title={title}>
      {items.map((item) => {
        const { activity } = item;
        const href = `/activities/${activity.id}`;
        return (
          <ListRow
            key={activity.id}
            asChild
            title={activity.name}
            subtitle={cardActivitySubtitle(item)}
            trailing={chevron}
          >
            <Link href={href} onNavigate={() => startNavigation(href)} />
          </ListRow>
        );
      })}
    </ListGroup>
  );
}
