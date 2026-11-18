'use client';

import {
  Empty,
  EmptyHeader,
  EmptyTitle,
  Segmented,
  Skeleton,
  Text,
  Toggle,
  ViewSwitch,
} from '@dearby/design-system';
import type { ActivityRecord } from '@/entities/activity';
import { pageLabel } from '@/entities/timetable';
import { LoadError, LoadingRegion, NativeSelect } from '@/shared/ui';
import { useTimetableFlow } from '../model/timetable-flow';
import { ItemSheet } from './ItemSheet';
import { TimetableGrid } from './TimetableGrid';
import { MineTimeline, TimetableList } from './TimetableList';

const LAYOUT_ITEMS = [
  { value: 'grid', icon: 'viewGrid', label: '격자로 보기' },
  { value: 'list', icon: 'viewList', label: '목록으로 보기' },
] as const;

/** 시간표 화면의 자리 */
export function TimetableSkeleton() {
  return (
    <div className="flex flex-col gap-4 pt-2">
      <Skeleton className="h-10 w-full rounded-full" />
      <Skeleton className="h-[72px] w-full rounded-xl" />
      <Skeleton className="h-[72px] w-full rounded-xl" />
      <Skeleton className="h-[72px] w-full rounded-xl" />
    </div>
  );
}

/**
 * 활동의 시간표(계약 02 "활동의 시간표"): 위에 "내 일정 | 전체"(확정된 참가자만), 그 아래 장 고르기(여러 날 · 여러 일정이면) ·
 * "격자 | 목록"(트랙이 있을 때) · 태그 거르기, 본문은 고른 보기. 칸을 누르면 상세 시트
 */
export function TimetableScreen({ activity }: { activity: ActivityRecord }) {
  const flow = useTimetableFlow(activity);
  return (
    <LoadingRegion loading={flow.loading}>
      {flow.failed ? (
        <LoadError message="시간표를 불러오지 못했어요" onRetry={flow.retry} />
      ) : flow.loading ? (
        <TimetableSkeleton />
      ) : !flow.has ? (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>아직 시간표가 없어요</EmptyTitle>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="flex flex-col gap-4 pt-2">
          {flow.participant && (
            <Segmented
              label="시간표 보기"
              items={['mine', 'all'] as const}
              value={flow.tab}
              onChange={flow.setTab}
              labels={{ mine: '내 일정', all: '전체' }}
            />
          )}
          {flow.tab === 'mine' ? (
            <>
              <Text as="p" variant="caption" tone="muted">
                공통 항목과 내 트랙, 내가 담은 항목만 보여요
              </Text>
              {flow.mineFailed ? (
                <LoadError
                  message="내 일정을 불러오지 못했어요"
                  onRetry={flow.retryMine}
                />
              ) : flow.mineLoading ? (
                <TimetableSkeleton />
              ) : (
                <MineTimeline flow={flow} />
              )}
            </>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                {flow.pages.length > 1 && flow.page ? (
                  <NativeSelect
                    aria-label="날짜"
                    value={flow.page.key}
                    onChange={(event) => flow.setPage(event.target.value)}
                  >
                    {flow.pages.map((page) => (
                      <option key={page.key} value={page.key}>
                        {pageLabel(page)}
                      </option>
                    ))}
                  </NativeSelect>
                ) : (
                  flow.page && (
                    <Text as="p" variant="innerTitle">
                      {pageLabel(flow.page)}
                    </Text>
                  )
                )}
                <span className="flex-1" />
                {flow.canGrid && (
                  // 같은 시간표를 격자 · 목록으로 보는 전환은 날짜 줄 오른쪽의 아이콘 단추(2026-11-17 결정)
                  <ViewSwitch
                    label="보기"
                    items={LAYOUT_ITEMS}
                    value={flow.layout}
                    onChange={flow.setLayout}
                  />
                )}
              </div>
              {flow.participant && (
                <Text
                  as="p"
                  variant="caption"
                  weight="semibold"
                  className="text-accent-foreground"
                >
                  {flow.pickedCount > 0
                    ? `${flow.pickedCount}개를 내 일정에 담았어요`
                    : '들을 항목을 더하기로 담아 보세요'}
                </Text>
              )}
              {flow.tags.length > 0 && (
                <div
                  role="group"
                  aria-label="태그로 거르기"
                  className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1"
                >
                  {flow.tags.map((tag) => (
                    <Toggle
                      key={tag}
                      variant="chip"
                      className="h-9 shrink-0 px-3 text-caption"
                      pressed={flow.tag === tag}
                      onPressedChange={(on) => flow.setTag(on ? tag : null)}
                    >
                      {tag}
                    </Toggle>
                  ))}
                </div>
              )}
              {flow.items.length === 0 ? (
                <Text
                  as="p"
                  variant="body"
                  tone="muted"
                  className="py-10 text-center"
                >
                  이 태그의 항목이 없어요
                </Text>
              ) : flow.layout === 'grid' ? (
                <TimetableGrid flow={flow} />
              ) : (
                <TimetableList flow={flow} />
              )}
            </>
          )}
          <ItemSheet flow={flow} />
        </div>
      )}
    </LoadingRegion>
  );
}
