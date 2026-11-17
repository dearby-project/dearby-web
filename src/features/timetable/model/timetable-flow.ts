'use client';

import { useState } from 'react';
import { toast } from '@dearby/design-system';
import type { ActivityRecord } from '@/entities/activity';
import {
  pagesOf,
  useMyActivityTimetable,
  usePick,
  useTimetable,
  type TimetableItem,
} from '@/entities/timetable';
import { ApiError, errorMessage } from '@/shared/api';
import { columnsOf, trackNamesOf } from '../lib/columns';

export type TimetableTab = 'mine' | 'all';
export type TimetableLayout = 'grid' | 'list';

/** "전체"에서 보일 자리(내 일정의 "고르기"가 그 시간대로 보낸다) */
export type TimetableFocus = { pageKey: string; minute: number; seq: number };

/**
 * 활동의 시간표 화면 흐름(계약 02 "활동의 시간표", 서버 timetable.md):
 * - "전체"(누구나, 격자 · 목록)와 "내 일정"(확정된 참가자만, 한 줄 타임라인). 하나라도 담았으면 내 일정, 아니면 전체를 먼저 보인다
 * - 기본 보기는 호스트가 고른 것(view)이고 바꿔 볼 수 있다. 트랙이 없는 장은 격자가 없어 목록이다
 * - 전체 시간 · 날마다 한 장(pagesOf)이고 여럿이면 위에서 고른다. 태그가 있으면 태그로 걸러 본다
 * - 골라 담는 항목은 더하기 · 체크 단추로 담고 뺀다. 담은 항목이 다른 내 항목과 겹치면 "겹쳐요"로 알린다(막지 않는다)
 * - 내 일정의 "고르기"는 전체의 그 장 · 그 시각으로 보낸다
 */
export function useTimetableFlow(activity: ActivityRecord) {
  const timetable = useTimetable(activity.id);
  const data = timetable.data;
  const participant = data?.participant ?? false;
  const mine = useMyActivityTimetable(activity.id, { enabled: participant });
  const pick = usePick(activity.id);

  const [tabChoice, setTab] = useState<TimetableTab | null>(null);
  const [layoutChoice, setLayout] = useState<TimetableLayout | null>(null);
  const [pageChoice, setPage] = useState<string | null>(null);
  const [tag, setTag] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [focus, setFocus] = useState<TimetableFocus | null>(null);

  const tab: TimetableTab =
    tabChoice ?? (participant && (data?.pickedCount ?? 0) > 0 ? 'mine' : 'all');
  const pages = pagesOf(data?.sections ?? []);
  const page = pages.find((item) => item.key === pageChoice) ?? pages[0];
  const items = (page?.items ?? []).filter(
    (item) => !tag || item.kind === 'BREAK' || item.tags.includes(tag),
  );
  const columns = page ? columnsOf(activity, page.items) : [];
  const layout: TimetableLayout =
    columns.length === 0
      ? 'list'
      : (layoutChoice ?? (data?.view === 'GRID' ? 'grid' : 'list'));
  const all = (data?.sections ?? []).flatMap((section) => section.items);
  const titleOf = (id: string) => all.find((item) => item.id === id)?.title;

  return {
    loading: timetable.isPending,
    failed: timetable.isError && !timetable.data,
    retry: () => void timetable.refetch(),
    /** 시간표가 있는지(항목이 하나라도) */
    has: all.length > 0,
    participant,
    pickedCount: data?.pickedCount ?? 0,
    tags: data?.tags ?? [],
    tag,
    setTag,
    tab: participant ? tab : 'all',
    setTab,
    layout,
    canGrid: columns.length > 0,
    setLayout,
    pages,
    page,
    setPage: (key: string) => {
      setFocus(null);
      setPage(key);
    },
    items,
    columns,
    trackNames: trackNamesOf(activity),
    mine: mine.data,
    mineLoading: participant && mine.isPending,
    mineFailed: mine.isError && !mine.data,
    retryMine: () => void mine.refetch(),
    focus,
    /** 내 일정의 고르기: 전체의 그 장 · 그 시각으로 */
    choose: (scheduleId: string | null, day: number, minute: number) => {
      const target = pages.find(
        (item) => item.section.scheduleId === scheduleId && item.day === day,
      );
      setTab('all');
      if (target) setPage(target.key);
      setFocus({
        pageKey: target?.key ?? '',
        minute,
        seq: (focus?.seq ?? 0) + 1,
      });
    },
    opened: all.find((item) => item.id === openId),
    open: (item: TimetableItem) => setOpenId(item.id),
    close: () => setOpenId(null),
    picking: pick.isPending ? pick.variables?.itemId : undefined,
    togglePick: (item: TimetableItem) =>
      pick.mutate(
        { itemId: item.id, pick: !item.picked },
        {
          onSuccess: ({ overlapItemIds }) => {
            if (item.picked) return toast('내 일정에서 뺐어요');
            const titles = overlapItemIds.flatMap((id) => titleOf(id) ?? []);
            toast(
              titles.length > 0
                ? `담았어요 · ${titles.join(', ')}와 겹쳐요`
                : '내 일정에 담았어요',
            );
          },
          onError: (error) =>
            toast(
              error instanceof ApiError && error.code === 'NOT_PARTICIPANT'
                ? '참여가 확정된 사람만 담을 수 있어요'
                : errorMessage(error, '담지 못했어요. 다시 시도해 주세요'),
            ),
        },
      ),
  };
}

export type TimetableFlow = ReturnType<typeof useTimetableFlow>;
