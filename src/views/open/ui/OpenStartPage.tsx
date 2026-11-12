'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ActivityRowSkeleton,
  Card,
  CardTitle,
  Icon,
  ItemGroup,
  ListRow,
  RowList,
} from '@dearby/design-system';
import { dayKeyAt, nowMinute } from '@/entities/activity';
import { ProgramListRow, useMyPrograms } from '@/entities/program';
import { cameFromApp, startNavigation, useNow } from '@/shared/lib';
import { LoadError, LoadingRegion } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';

/** 개설 시작의 두 목록(시안 ㉙-b). 보조 줄은 그 목록의 종류 예시다 */
const STARTS = [
  {
    href: '/open/program',
    icon: 'books',
    title: '프로그램',
    subtitle: '스터디 · 동아리 · 해커톤',
  },
  {
    href: '/open/program?mode=EVENT',
    icon: 'calendar',
    title: '이벤트',
    subtitle: '밋업 · 워크숍 · 강연',
  },
] as const;

/** 내가 운영하는 프로그램. 링크를 받은 사람만 보는 프로그램은 발견에 나오지 않아 다시 찾아갈 곳이 여기다. 없으면 묶음을 그리지 않는다 */
function MyPrograms() {
  const { data: programs, error, refetch } = useMyPrograms();
  const today = dayKeyAt(nowMinute(useNow(60_000)));
  if (error)
    return (
      <LoadError
        message="내 프로그램을 불러오지 못했어요"
        onRetry={() => void refetch()}
      />
    );
  if (!programs)
    return (
      <LoadingRegion loading>
        <Card>
          <CardTitle>내 프로그램</CardTitle>
          <RowList>
            <ActivityRowSkeleton />
          </RowList>
        </Card>
      </LoadingRegion>
    );
  if (programs.length === 0) return null;
  return (
    <Card>
      <CardTitle>내 프로그램</CardTitle>
      <RowList>
        {programs.map((program) => (
          <ProgramListRow key={program.id} program={program} today={today} />
        ))}
      </RowList>
    </Card>
  );
}

/**
 * 개설 시작(시안 ㉙-b, /open, 로그인해야 열린다): 무엇을 열지(프로그램 · 이벤트) 고르면 그 만들기 폼으로 간다.
 * 시안은 발견의 + 시트지만 발견 화면이 아직 없어 홈의 떠 있는 "활동 만들기"가 여는 화면으로 둔다. 아래는 내가 운영하는 프로그램
 */
export function OpenStartPage() {
  const router = useRouter();
  return (
    <AppShell
      title="활동 만들기"
      back={{
        onClick: () => {
          if (cameFromApp()) return router.back();
          startNavigation('/');
          router.push('/');
        },
      }}
    >
      <div className="flex flex-col gap-7 pt-2">
        <ItemGroup>
          {STARTS.map(({ href, icon, title, subtitle }) => (
            <ListRow
              key={href}
              asChild
              icon={icon}
              title={title}
              subtitle={subtitle}
              trailing={<Icon name="chevronRight" className="size-4" />}
            >
              <Link href={href} onNavigate={() => startNavigation(href)} />
            </ListRow>
          ))}
        </ItemGroup>
        <MyPrograms />
      </div>
    </AppShell>
  );
}
