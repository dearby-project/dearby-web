'use client';

import Link from 'next/link';
import {
  Card,
  CardTitle,
  ItemGroup,
  ListRow,
  Text,
} from '@dearby/design-system';
import {
  useRelatingActivities,
  type ActivityRecord,
  type ActivitySummary,
} from '@/entities/activity';
import { startNavigation } from '@/shared/lib';

const NOT_HOST = '회원이 연 활동';

function Row({
  activity,
  subtitle,
}: {
  activity: ActivitySummary;
  subtitle: string;
}) {
  const href = `/activities/${activity.id}`;
  return (
    <ListRow asChild title={activity.name} subtitle={subtitle}>
      <Link href={href} onNavigate={() => startNavigation(href)} />
    </ListRow>
  );
}

/**
 * 활동 상세의 관련 활동(계약 02 "관련 활동"): 이 활동이 고른 회차 · 시리즈("관련 활동")와 이 활동(또는 이 시리즈)을 고른 활동들("이 활동과 이어진 활동").
 * 같은 호스트가 아니면 줄에 "회원이 연 활동", 카드 아래 ""회원이 연 활동"은 이 활동의 호스트가 운영하지 않아요"를 적는다. 둘 다 없으면 그리지 않는다
 */
export function RelatedCard({ activity }: { activity: ActivityRecord }) {
  const relating = useRelatingActivities(activity.id);
  const related = activity.related ?? null;
  const others = relating.data ?? [];
  if (!related && others.length === 0) return null;
  return (
    <Card className="mt-4">
      <CardTitle>관련 활동</CardTitle>
      <div className="flex flex-col gap-3">
        {related && (
          <ItemGroup aria-label="이 활동이 고른 활동">
            {related.activity ? (
              <Row
                activity={related.activity}
                subtitle={[
                  related.kind === 'SERIES'
                    ? `${related.series.name} 시리즈`
                    : related.series.name,
                  !related.sameHost && NOT_HOST,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              />
            ) : (
              <ListRow
                title={`${related.series.name} 시리즈`}
                subtitle="아직 열린 회차가 없어요"
              />
            )}
          </ItemGroup>
        )}
        {others.length > 0 && (
          <>
            <Text as="p" variant="caption" tone="muted">
              이 활동과 이어진 활동
            </Text>
            <ItemGroup aria-label="이 활동과 이어진 활동">
              {others.map((item) => (
                <Row
                  key={item.activity.id}
                  activity={item.activity}
                  subtitle={[
                    item.activity.program.name,
                    !item.sameHost && NOT_HOST,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                />
              ))}
            </ItemGroup>
          </>
        )}
        {(related ? !related.sameHost : false) ||
        others.some((item) => !item.sameHost) ? (
          <Text as="p" variant="caption" tone="muted">
            &quot;회원이 연 활동&quot;은 이 활동의 호스트가 운영하지 않아요
          </Text>
        ) : null}
      </div>
    </Card>
  );
}
