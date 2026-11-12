'use client';

import { useRouter } from 'next/navigation';
import {
  ActivityRowSkeleton,
  Card,
  CardTitle,
  RowList,
} from '@dearby/design-system';
import { dayKeyAt, nowMinute } from '@/entities/activity';
import { ProgramListRow, useMyPrograms } from '@/entities/program';
import { cameFromApp, startNavigation, useNow } from '@/shared/lib';
import { LoadError, LoadingRegion } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';
import { EventArt, ProgramArt } from './OpenStartArt';
import { OpenStartCard } from './OpenStartCard';

/** 개설 시작의 두 카드. 해커톤은 지금 프로그램 쪽 예시에 둔다 */
const STARTS = [
  {
    href: '/open/program',
    title: '프로그램',
    description: '몇 주에서 몇 달, 같은 사람들과 꾸준히 함께해요',
    examples: '스터디 · 동아리 · 부트캠프 · 해커톤',
    art: <ProgramArt />,
  },
  {
    href: '/open/program?mode=EVENT',
    title: '이벤트',
    description: '하루나 며칠, 정해진 날에 모여요',
    examples: '컨퍼런스 · 밋업 · 워크숍 · 강연',
    art: <EventArt />,
  },
];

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
        <div className="mx-auto flex w-full max-w-md flex-col gap-4">
          {STARTS.map((start) => (
            <OpenStartCard key={start.href} {...start} />
          ))}
        </div>
        <MyPrograms />
      </div>
    </AppShell>
  );
}
