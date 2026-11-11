import Link from 'next/link';
import { Icon, Text } from '@dearby/design-system';
import { startNavigation } from '@/shared/lib';

// 조직 줄(entities/organization의 OrganizationLine)과 같은 줄 모양
const LINE =
  'mt-1.5 flex min-h-8 max-w-full items-center gap-2 rounded-md text-body [&>svg]:size-[15px] [&>svg]:shrink-0 [&>svg]:text-muted-foreground';

/** 사용자가 연 프로그램의 여는 사람 줄: 핸들이 있으면 그 사람의 공개 프로필로 간다 */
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
      </p>
    );
  const href = `/users/${handle}`;
  return (
    <Link href={href} onNavigate={() => startNavigation(href)} className={LINE}>
      <Icon name="profile" />
      {text}
      <Icon name="chevronRight" />
    </Link>
  );
}
