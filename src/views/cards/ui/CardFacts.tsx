'use client';

import Link from 'next/link';
import { Icon, ListGroup, ListRow } from '@dearby/design-system';
import { cardActivityItem, type GuestReceivedCard } from '@/entities/card';
import { ActivityHistory } from '@/entities/participation';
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
      <ActivityHistory
        groups={[
          {
            title: '참여 중인 활동',
            items: profile.participatingActivities.map(cardActivityItem),
          },
          {
            title: '지난 활동',
            items: profile.pastActivities.map(cardActivityItem),
          },
        ]}
        onNavigate={startNavigation}
      />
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
