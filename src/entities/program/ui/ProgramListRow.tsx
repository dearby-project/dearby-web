'use client';

import Link from 'next/link';
import {
  Badge,
  HostLine,
  Item,
  ItemContent,
  ItemMedia,
  MetaLine,
  Text,
  Thumbnail,
} from '@dearby/design-system';
import { startNavigation } from '@/shared/lib';
import { hostLogoOf, thumbOf } from '../lib/look';
import type { Program } from '../model/types';
import { KindText } from './KindText';

/** "2026년 10월". 날짜는 서울 달력 날짜(`yyyy-MM-dd`) */
const monthOf = (date: string) => {
  const [year, month] = date.split('-').map(Number);
  return `${year}년 ${month}월`;
};

/**
 * 조직 화면의 프로그램 행(시안 ⑦): 종류 라벨과 64 썸네일, 조직 줄, 이름, "최근 활동 2026년 10월" 줄.
 * 모집 중인 활동이 있으면 조직 줄과 같은 첫 줄 오른쪽에 개수 배지를 둔다(조직 줄은 배지 왼쪽까지 말줄임).
 * 최근 활동 날짜가 오늘(서울) 이후면 "최근"이 맞지 않아 "활동 예정"으로 쓴다. 누르면 프로그램 화면
 */
export function ProgramListRow({
  program,
  today,
}: {
  program: Program;
  /** 오늘의 서울 날짜 `yyyy-MM-dd` */
  today: string;
}) {
  const href = `/programs/${program.id}`;
  const { open } = program.activityCounts;
  const latest = program.latestActivityDate;
  return (
    <Item
      asChild
      size="row"
      // 썸네일과 글 열은 세로 가운데로 맞춘다(2026-11-17 사용자 결정, 디자인 시스템 행과 같다)
      className="-mx-3 w-[calc(100%+24px)] items-center px-3 pressable"
    >
      <Link href={href} onNavigate={() => startNavigation(href)}>
        <ItemMedia variant="stack">
          <KindText kind={program.kind} />
          <Thumbnail thumb={thumbOf(program)} />
        </ItemMedia>
        <ItemContent>
          <div className="flex items-center gap-2">
            {program.host ? (
              <HostLine
                logo={hostLogoOf(program)}
                initial={program.host.initial}
                text={program.host.name}
                className="flex-1"
              />
            ) : (
              <span className="flex-1" />
            )}
            {open > 0 && (
              <Badge variant="mint" size="sm">
                모집 중 {open}
              </Badge>
            )}
          </div>
          <Text variant="rowTitle" lines={2} className="mt-[3px]">
            {program.name}
          </Text>
          {latest && (
            <div className="mt-1">
              <MetaLine
                icon="calendar"
                label={latest > today ? '활동 예정' : '최근 활동'}
                value={monthOf(latest)}
              />
            </div>
          )}
        </ItemContent>
      </Link>
    </Item>
  );
}
