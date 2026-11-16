'use client';

import {
  Avatar,
  Button,
  Icon,
  NotificationRow,
  NotificationRowSkeleton,
  Text,
} from '@dearby/design-system';
import { DayHeader, nowMinute } from '@/entities/activity';
import {
  badgeOf,
  splitMessage,
  targetOf,
  type AppNotification,
} from '@/entities/notification';
import { useNow } from '@/shared/lib';
import { LoadError, LoadingRegion, MoreButton } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';
import {
  timeOfNotification,
  useNotificationsFlow,
  type NotificationsFlow,
} from '../model/notifications-flow';
import { StageAnswer } from './StageAnswer';

/** 알림 목록의 자리: 행 셋 */
export function NotificationsSkeleton() {
  return (
    <ul className="pt-2">
      <NotificationRowSkeleton cover />
      <NotificationRowSkeleton />
      <NotificationRowSkeleton />
    </ul>
  );
}

/**
 * 알림 행 하나(디자인 시스템 NotificationRow를 바꿔 조립): 열 곳이 있으면 행 전체가 누르는 버튼이다(안 읽음 점은 버튼 밖).
 * 모르는 종류는 종류 배지 없이 그림 원만 그린다(서버 "모르는 type은 배지 없이")
 */
function Row({
  notification,
  onOpen,
}: {
  notification: AppNotification;
  onOpen: () => void;
}) {
  const badge = badgeOf(notification);
  const { subject, rest } = splitMessage(notification);
  // 주어가 없는 알림(가입하지 않은 사람이 받음)은 글자 없는 원
  const initial = notification.subject.slice(0, 1);
  const unread = notification.readAt === null;
  const body = (
    <>
      {badge ? (
        <NotificationRow.Media />
      ) : (
        <Avatar
          size="row"
          src={notification.iconUrl ?? undefined}
          fallback={initial}
          aria-hidden
        />
      )}
      <span className="min-w-0 flex-1">
        <NotificationRow.Message />
        <NotificationRow.Time />
      </span>
      <NotificationRow.Cover />
    </>
  );
  return (
    <NotificationRow
      kind={badge ?? 'open'}
      logo={notification.iconUrl ?? undefined}
      initial={initial}
      subject={subject}
      message={rest}
      time={timeOfNotification(notification)}
      thumb={notification.thumbnailUrl ?? undefined}
      unread={unread}
      className="py-0"
    >
      <NotificationRow.Unread />
      <div className="flex min-w-0 flex-1 flex-col">
        {targetOf(notification) ? (
          <button
            type="button"
            onClick={onOpen}
            className="-mx-2 flex min-w-0 flex-1 items-start gap-3 rounded-xl px-2 py-3 text-left outline-none transition-colors hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring active:bg-accent"
          >
            {body}
          </button>
        ) : (
          <div className="flex min-w-0 flex-1 items-start gap-3 py-3">
            {body}
          </div>
        )}
        {/* 선발 결과 묻기는 행 안에서 바로 답한다(누르는 영역 밖 형제, 버튼 안에 버튼이 들어가지 않게) */}
        {notification.type === 'STAGE_QUESTION' && unread && (
          <StageAnswer notification={notification} />
        )}
      </div>
    </NotificationRow>
  );
}

function NotificationList({ flow }: { flow: NotificationsFlow }) {
  const now = useNow(60_000);
  return (
    <div className="flex flex-col gap-4 pt-2">
      {flow.days.map(({ day, items }) => (
        <section key={day} aria-label={day}>
          <DayHeader day={day} nowMin={nowMinute(now)} />
          <ul>
            {items.map((notification) => (
              <Row
                key={notification.id}
                notification={notification}
                onOpen={() => flow.open(notification)}
              />
            ))}
          </ul>
        </section>
      ))}
      {flow.hasMore && (
        <div className="flex justify-center">
          <MoreButton
            label="이전 알림 더 보기"
            failedMessage="알림을 더 불러오지 못했어요"
            fetching={flow.fetchingMore}
            failed={flow.moreFailed}
            onMore={flow.more}
          />
        </div>
      )}
    </div>
  );
}

/**
 * 알림 목록(시안 ㉗-g, 화면 머리의 알림 버튼, 로그인해야 열린다): 보낸 날로 묶은 알림 행(GET /v1/notifications/me).
 * 행을 누르면 그 활동 · 받은 명함으로 가며 읽음이 된다. 안 읽은 것이 있으면 머리에 "모두 읽음".
 * 비면 작은 종 원과 "아직 알림이 없어요"(㉗-g2, CTA가 없어 둘째 줄 설명은 두지 않는다)
 */
export function NotificationsPage() {
  const flow = useNotificationsFlow();
  return (
    <AppShell
      title="알림"
      actions={
        flow.hasUnread && (
          <Button
            variant="plain"
            size="sm"
            disabled={flow.readingAll}
            onClick={flow.readAll}
          >
            모두 읽음
          </Button>
        )
      }
    >
      <LoadingRegion loading={flow.loading}>
        {flow.failed ? (
          <LoadError message="알림을 불러오지 못했어요" onRetry={flow.retry} />
        ) : flow.loading ? (
          <NotificationsSkeleton />
        ) : flow.empty ? (
          <div className="mt-[180px] flex flex-col items-center gap-1.5 text-center">
            <span className="grid size-14 place-items-center rounded-full bg-accent text-accent-foreground [&_svg]:size-[26px]">
              <Icon name="bell" />
            </span>
            <Text variant="subtitle" className="mt-1.5">
              아직 알림이 없어요
            </Text>
          </div>
        ) : (
          <NotificationList flow={flow} />
        )}
      </LoadingRegion>
    </AppShell>
  );
}
