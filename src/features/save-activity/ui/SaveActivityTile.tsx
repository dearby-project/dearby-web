'use client';

import { useRouter } from 'next/navigation';
import {
  ActionTile,
  Icon,
  ItemGroup,
  ListRow,
  Sheet,
  Text,
} from '@dearby/design-system';
import type { ActivityRecord } from '@/entities/activity';
import { useSession } from '@/entities/session';
import { openLogin } from '@/features/auth';
import { startNavigation } from '@/shared/lib';
import { AdaptiveSheetContent, ConfirmDialog } from '@/shared/ui';
import { useSaveFlow, type SaveType } from '../model/save-flow';

const CHOICES: { type: SaveType; title: string; subtitle: string }[] = [
  { type: 'APPLIED', title: '지원함', subtitle: '신청했어요' },
  { type: 'BOOKMARKED', title: '찜', subtitle: '나중에 볼게요' },
];

/** 활동 상세 행동 타일 "내 활동에 추가"와 담기 시트(model/save-flow) */
export function SaveActivityTile({ activity }: { activity: ActivityRecord }) {
  const flow = useSaveFlow(activity);
  const choices = flow.outside
    ? CHOICES
    : CHOICES.filter((choice) => choice.type === 'BOOKMARKED');
  return (
    <>
      <ActionTile
        icon={
          flow.saveType === 'APPLIED'
            ? 'check'
            : flow.saveType === 'BOOKMARKED'
              ? 'bookmarkFill'
              : 'addCircle'
        }
        label={flow.label}
        pressed={flow.saveType !== null}
        onClick={flow.start}
      />
      <Sheet open={flow.open} onOpenChange={flow.setOpen}>
        <AdaptiveSheetContent title="내 활동에 담기">
          <div className="flex flex-col gap-3 pb-1 pt-2">
            {flow.applied ? (
              <Text as="p" variant="body" tone="muted">
                참여 신청한 활동이에요. 신청 취소는 아래 참여 막대에서 해요
              </Text>
            ) : (
              <ItemGroup
                aria-label="담는 방식"
                aria-busy={flow.busy || undefined}
              >
                {choices.map((choice) => (
                  <ListRow
                    key={choice.type}
                    icon={choice.type === 'APPLIED' ? 'flag' : 'bookmark'}
                    title={choice.title}
                    subtitle={choice.subtitle}
                    selected={flow.saveType === choice.type}
                    trailing={
                      flow.saveType === choice.type && (
                        <Icon
                          name="check"
                          className="size-5 text-accent-foreground"
                        />
                      )
                    }
                    onClick={() => !flow.busy && flow.choose(choice.type)}
                  />
                ))}
              </ItemGroup>
            )}
            {!flow.applied && !flow.outside && (
              <Text as="p" variant="caption" tone="muted">
                앱에서 참여하는 활동은 아래 참여 신청으로 지원해요
              </Text>
            )}
            {flow.saveType !== null && !flow.applied && (
              <ItemGroup>
                <ListRow
                  title={
                    <span className="text-destructive">내 활동에서 빼기</span>
                  }
                  onClick={() => !flow.busy && flow.remove()}
                />
              </ItemGroup>
            )}
          </div>
        </AdaptiveSheetContent>
      </Sheet>
      <ConfirmDialog
        open={flow.confirming}
        onOpenChange={flow.setConfirming}
        title="내 활동에서 뺄까요"
        message="남긴 선발 결과도 함께 지워져요. 다시 담아도 돌아오지 않아요"
        action="빼기"
        variant="destructive-fill"
        pending={flow.busy}
        onConfirm={flow.confirmRemove}
      />
    </>
  );
}

const CALENDAR_PATH = '/settings/calendar';

/** 활동 상세 행동 타일 "캘린더 구독": 설정의 캘린더 구독으로(로그인하지 않았으면 로그인 뒤 그리로) */
export function CalendarFeedTile() {
  const router = useRouter();
  const status = useSession((state) => state.status);
  return (
    <ActionTile
      icon="calendarAdd"
      label="캘린더 구독"
      onClick={() => {
        if (status === 'loading') return;
        if (status !== 'signedIn') return openLogin(CALENDAR_PATH);
        startNavigation(CALENDAR_PATH);
        router.push(CALENDAR_PATH);
      }}
    />
  );
}
