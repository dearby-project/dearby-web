import Link from 'next/link';
import { Badge, Icon, Text } from '@dearby/design-system';
import { startNavigation } from '@/shared/lib';

// 조직 줄(entities/organization의 OrganizationLine)과 같은 줄 모양
const LINE =
  'relative touch-target mt-1.5 flex min-h-8 max-w-full items-center gap-2 rounded-md text-body [&>svg]:size-[15px] [&>svg]:shrink-0 [&>svg]:text-muted-foreground';

/** 직접 개설 캡슐(시안 ㉙-a: 흰 바탕 가는 테두리, 회색 채움 금지) */
export const OpenedBadge = () => (
  <Badge
    variant="outline"
    className="shrink-0 font-normal text-muted-foreground"
  >
    직접 개설
  </Badge>
);

/** 사용자가 연 프로그램의 여는 사람 줄과 직접 개설 캡슐: 핸들이 있으면 이름이 그 사람의 공개 프로필로 간다 */
export function OpenerLine({
  name,
  handle,
}: {
  name: string;
  handle: string | null;
}) {
  const text = (
    <Text as="span" variant="body" className="min-w-0 truncate">
      {name}
    </Text>
  );
  if (!handle)
    return (
      <p className={LINE}>
        <Icon name="profile" />
        {text}
        <OpenedBadge />
      </p>
    );
  const href = `/users/${handle}`;
  return (
    <div className="flex max-w-full items-center gap-2">
      <Link
        href={href}
        onNavigate={() => startNavigation(href)}
        className={LINE}
      >
        <Icon name="profile" />
        {text}
        <Icon name="chevronRight" />
      </Link>
      <span className="mt-1.5">
        <OpenedBadge />
      </span>
    </div>
  );
}
