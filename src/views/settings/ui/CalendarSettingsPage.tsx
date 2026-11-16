'use client';

import { useState } from 'react';
import {
  Button,
  Card,
  CardTitle,
  Field,
  FieldGroup,
  FieldLabel,
  Input,
  Skeleton,
  Text,
  toast,
} from '@dearby/design-system';
import {
  useCalendarFeed,
  useRenewCalendarFeed,
} from '@/entities/calendar-feed';
import { errorMessage } from '@/shared/api';
import { ConfirmDialog, LoadError, LoadingRegion } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';

/** Google 캘린더의 "URL로 추가" 화면 */
const GOOGLE_ADD_BY_URL =
  'https://calendar.google.com/calendar/u/0/r/settings/addbyurl';

/** 들어가는 것(서버 calendar-feed.md "무엇이 들어가나"를 사람 말로) */
const CONTENTS = [
  '참여가 확정된 활동의 일정',
  '선발 중인 활동은 지금 단계의 날짜와 발표 예정일',
  '찜한 활동은 지원 마감일',
];

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    toast.error('복사하지 못했어요');
    return;
  }
  toast('주소를 복사했어요');
}

/** 캘린더 구독 화면의 자리 */
export function CalendarSettingsSkeleton() {
  return (
    <div className="flex flex-col gap-4 pt-2">
      <Skeleton className="h-5 w-3/4" />
      <Skeleton className="h-[148px] w-full rounded-xl" />
      <Skeleton className="h-[120px] w-full rounded-xl" />
    </div>
  );
}

/**
 * 캘린더 구독(설정 › 캘린더 구독, 로그인해야 열린다, 서버 GET · POST /v1/calendar-feeds/me): 내 구독 주소를 캘린더 앱에 넣으면
 * 합격 · 승인 같은 상태가 바뀔 때 따로 누르지 않아도 일정이 들어온다. 주소 칸과 "주소 복사", "캘린더 앱에서 열기"(webcal),
 * Google 캘린더 "URL로 추가" 안내, 아래 "새 주소 만들기"(확인 뒤, 이전 주소는 바로 못 쓴다)
 */
export function CalendarSettingsPage() {
  const feed = useCalendarFeed();
  const renew = useRenewCalendarFeed();
  const [renewing, setRenewing] = useState(false);
  return (
    <AppShell active="profile" title="캘린더 구독">
      <LoadingRegion loading={feed.isPending}>
        {feed.isError && !feed.data ? (
          <LoadError
            message="구독 주소를 불러오지 못했어요"
            onRetry={() => void feed.refetch()}
          />
        ) : !feed.data ? (
          <CalendarSettingsSkeleton />
        ) : (
          <div className="flex flex-col gap-5 pt-2">
            <Text as="p" variant="body" tone="muted">
              이 주소를 캘린더 앱에 한 번 넣어 두면 내 활동의 일정이 저절로
              들어와요. 합격하거나 승인되면 따로 누르지 않아도 바뀌어요
            </Text>
            <div className="flex flex-col gap-3">
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="calendar-url">구독 주소</FieldLabel>
                  <Input
                    id="calendar-url"
                    readOnly
                    value={feed.data.url}
                    className="font-mono text-caption"
                    onFocus={(event) => event.currentTarget.select()}
                  />
                </Field>
              </FieldGroup>
              <div className="flex flex-wrap gap-2">
                <Button onClick={() => void copy(feed.data.url)}>
                  주소 복사
                </Button>
                <Button asChild variant="outline" icon="calendarAdd">
                  <a href={feed.data.webcalUrl}>캘린더 앱에서 열기</a>
                </Button>
              </div>
              <Text as="p" variant="caption" tone="muted">
                주소를 아는 사람은 내 일정을 볼 수 있어요. 다른 사람에게 보내지
                마세요
              </Text>
            </div>

            <Card>
              <CardTitle>Google 캘린더에 넣기</CardTitle>
              <ol className="flex list-decimal flex-col gap-1.5 pl-5">
                <Text as="li" variant="body">
                  위의 ‘주소 복사’를 눌러요
                </Text>
                <Text as="li" variant="body">
                  컴퓨터에서 Google 캘린더의{' '}
                  <a
                    href={GOOGLE_ADD_BY_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold text-primary underline-offset-2 hover:underline"
                  >
                    URL로 추가
                    <span className="sr-only">, 새 창</span>
                  </a>
                  를 열어요(다른 캘린더 + › URL로 추가)
                </Text>
                <Text as="li" variant="body">
                  ‘캘린더 URL’에 붙여 넣고 ‘캘린더 추가’를 눌러요
                </Text>
              </ol>
              <Text as="p" variant="caption" tone="muted" className="mt-2">
                Google 캘린더는 몇 시간에 한 번 새로 가져와요. 바뀐 일정이 늦게
                보일 수 있어요
              </Text>
            </Card>

            <Card>
              <CardTitle>들어가는 일정</CardTitle>
              <ul className="flex list-disc flex-col gap-1.5 pl-5">
                {CONTENTS.map((text) => (
                  <Text key={text} as="li" variant="body">
                    {text}
                  </Text>
                ))}
              </ul>
            </Card>

            <div className="flex flex-col items-start gap-1.5">
              <Button
                variant="plain"
                className="-ml-3 text-destructive"
                onClick={() => {
                  renew.reset();
                  setRenewing(true);
                }}
              >
                새 주소 만들기
              </Button>
              <Text as="p" variant="caption" tone="muted">
                주소가 다른 사람에게 알려졌을 때 써요
              </Text>
            </div>
          </div>
        )}
      </LoadingRegion>
      <ConfirmDialog
        open={renewing}
        onOpenChange={setRenewing}
        title="새 주소를 만들까요"
        message="지금 주소는 바로 못 쓰게 돼요. 캘린더 앱에 넣어 둔 주소를 새 주소로 바꿔 넣어야 해요"
        action="새 주소 만들기"
        variant="destructive-fill"
        pending={renew.isPending}
        error={
          renew.error
            ? errorMessage(renew.error, '만들지 못했어요. 다시 시도해 주세요')
            : undefined
        }
        onConfirm={() =>
          renew.mutate(undefined, {
            onSuccess: () => {
              setRenewing(false);
              toast('새 주소를 만들었어요. 캘린더 앱에 다시 넣어 주세요');
            },
          })
        }
      />
    </AppShell>
  );
}
