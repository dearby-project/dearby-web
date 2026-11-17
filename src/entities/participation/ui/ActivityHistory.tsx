import Link from 'next/link';
import { Icon, ListGroup, ListRow } from '@dearby/design-system';

/**
 * 활동 이력의 한 줄: 활동 이름과 보조 줄("참여 중 · 수료 · 본인이 기록함"). 개인 기록(지난 활동 추가)은 활동이 없어 id가 null이고 링크 없이 그린다.
 * key는 줄을 가리는 값(활동 id, 개인 기록은 요청 id)
 */
export type HistoryItem = {
  key: string;
  id: string | null;
  name: string;
  subtitle?: string;
};

/**
 * 프로필의 활동 이력(시안 ㉗-a 활동 섹션, 계약 "본인 기록"): 묶음마다 제목과 줄, 줄을 누르면 그 활동 화면(개인 기록은 누를 수 없다). 빈 묶음은 그리지 않는다.
 * 내 프로필(GET /v1/profiles/me/activities)과 명함을 받은 사람의 프로필(participatingActivities · pastActivities)이 함께 쓴다
 */
export function ActivityHistory({
  groups,
  onNavigate,
}: {
  groups: { title: string; items: HistoryItem[] }[];
  onNavigate: (href: string) => void;
}) {
  return (
    <>
      {groups
        .filter((group) => group.items.length > 0)
        .map((group) => (
          <ListGroup key={group.title} title={group.title}>
            {group.items.map((item) => {
              if (item.id === null)
                return (
                  <ListRow
                    key={item.key}
                    title={item.name}
                    subtitle={item.subtitle}
                  />
                );
              const href = `/activities/${item.id}`;
              return (
                <ListRow
                  key={item.key}
                  asChild
                  title={item.name}
                  subtitle={item.subtitle}
                  trailing={<Icon name="chevronRight" className="size-4" />}
                >
                  <Link href={href} onNavigate={() => onNavigate(href)} />
                </ListRow>
              );
            })}
          </ListGroup>
        ))}
    </>
  );
}
