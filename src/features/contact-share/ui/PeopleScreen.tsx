'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Avatar,
  Button,
  Empty,
  EmptyHeader,
  EmptyTitle,
  ItemGroup,
  ListRow,
  Skeleton,
  Switch,
  Text,
  toast,
} from '@dearby/design-system';
import {
  useContactList,
  useGiftCard,
  useMarkContactShareAsked,
  useMyContactShare,
  useSetMyContactShare,
  type ContactListItem,
} from '@/entities/contact-share';
import { headJobLine } from '@/entities/profile';
import { UserSafetyMenu } from '@/features/block-user';
import { ApiError, errorMessage } from '@/shared/api';
import { startNavigation } from '@/shared/lib';
import { ConfirmDialog, LoadError } from '@/shared/ui';

/** 목록 화면의 자리 */
export function PeopleSkeleton() {
  return (
    <div className="flex flex-col gap-4 pt-2">
      <Skeleton className="h-[64px] w-full rounded-xl" />
      <Skeleton className="h-[180px] w-full rounded-xl" />
    </div>
  );
}

/** 실패 문장 */
function shareMessage(error: unknown) {
  if (error instanceof ApiError)
    switch (error.code) {
      case 'CONTACT_SHARE_DISABLED':
        return '호스트가 연락처 공유를 껐어요';
      case 'CONTACT_LIST_CLOSED':
        return '활동이 끝나고 30일이 지나 목록이 닫혔어요';
      case 'CONTACT_SHARE_OFF':
        return '목록에 나를 보여야 다른 참가자가 보여요';
      case 'NOT_PARTICIPANT':
        return '참여가 확정된 사람만 쓸 수 있어요';
      case 'CONTACT_NOT_IN_LIST':
        return '그 사이 목록에서 빠진 사람이에요';
      case 'CARD_EXCHANGE_RATE_LIMITED':
        return '잠시 뒤에 다시 건네 주세요';
    }
  return errorMessage(error, '하지 못했어요. 다시 시도해 주세요');
}

/**
 * 참가자 목록(/activities/{id}/people, 계약 02 "참가자 목록에서 공유", contact-share.md): 위에 "목록에 나 보이기" 스위치
 * (켤 때 "상대가 받아 간 명함은 거둘 수 있지만 사본이 남을 수 있어요"를 묻는다), 켜면 서로 켠 확정된 참가자 줄.
 * 줄: 사진 · 이름 · @핸들(본인 기록 참가면 "본인이 기록함"), 오른쪽 "명함 주기"(서버가 먼저 골라 둔 명함, POST …/card-gifts),
 * 이미 받은 사람은 "받은 명함 ›"(연락처의 받은 명함), 건넨 사람은 "건넸어요". 명함의 항목은 목록에 나오지 않는다.
 * 줄 끝 ⋯는 신고하기 · 차단하기(features/block-user). 차단하면 목록을 다시 받아 그 사람이 빠진다
 */
export function PeopleScreen({ activityId }: { activityId: string }) {
  const mine = useMyContactShare(activityId);
  const setMine = useSetMyContactShare(activityId);
  const shown = mine.data?.shown ?? false;
  const list = useContactList(activityId, {
    enabled: shown && !mine.data?.closed,
  });
  const gift = useGiftCard(activityId);
  const markAsked = useMarkContactShareAsked(activityId);
  const [confirming, setConfirming] = useState(false);
  // 처음 들어가면 묻기(계약 02 "참가자 목록에서 공유", 서버 #268 asked): 호스트가 켰고 확정된 참가자이고 닫히지 않았고
  // 아직 보이지도 묻지도 않았으면 들어오자마자 묻는다. 켜면 서버가 물었다고 남기고, "취소"로 닫으면 PATCH {asked: true}
  const ask =
    mine.data?.enabled === true &&
    mine.data.participant &&
    !mine.data.closed &&
    !mine.data.shown &&
    mine.data.asked === false;
  const [answered, setAnswered] = useState(false);

  if (mine.isError && !mine.data)
    return (
      <LoadError
        message="참가자 목록을 불러오지 못했어요"
        onRetry={() => void mine.refetch()}
      />
    );
  if (!mine.data) return <PeopleSkeleton />;
  if (!mine.data.enabled || !mine.data.participant)
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>
            {!mine.data.enabled
              ? '이 활동은 참가자 목록을 쓰지 않아요'
              : '참여가 확정된 사람만 볼 수 있어요'}
          </EmptyTitle>
        </EmptyHeader>
      </Empty>
    );

  const toggle = (on: boolean) =>
    setMine.mutate(on, {
      onSuccess: () => {
        setConfirming(false);
        toast(on ? '목록에 나를 보였어요' : '목록에서 나를 뺐어요');
      },
      onError: (error) => toast.error(shareMessage(error)),
    });

  const giveTo = (person: ContactListItem) =>
    gift.mutate(
      { handle: person.handle },
      {
        onSuccess: () =>
          toast(`${person.name ?? person.handle}님에게 명함을 줬어요`),
        onError: (error) => toast.error(shareMessage(error)),
      },
    );

  return (
    <div className="flex flex-col gap-4 pt-2">
      <ItemGroup>
        <ListRow
          icon="group"
          title="목록에 나 보이기"
          subtitle={
            mine.data.closed
              ? '활동이 끝나고 30일이 지나 목록이 닫혔어요'
              : '켠 사람끼리만 서로 보여요. 끄면 바로 빠져요'
          }
          trailing={
            <Switch
              aria-label="목록에 나 보이기"
              checked={shown}
              disabled={setMine.isPending || (mine.data.closed && !shown)}
              onCheckedChange={(on) =>
                on ? setConfirming(true) : toggle(false)
              }
            />
          }
        />
      </ItemGroup>
      {!shown ? (
        <Text as="p" variant="body" tone="muted" className="px-1">
          나를 보이면 같은 활동에서 목록을 켠 참가자가 보이고, 서로 명함을 건넬
          수 있어요. 목록에는 이름과 사진만 보이고 명함은 내가 건넬 때만 나가요
        </Text>
      ) : list.isError && !list.data ? (
        <LoadError
          message={shareMessage(list.error)}
          onRetry={() => void list.refetch()}
        />
      ) : !list.data ? (
        <Skeleton className="h-[180px] w-full rounded-xl" />
      ) : list.data.length === 0 ? (
        <Text
          as="p"
          variant="body"
          tone="muted"
          className="px-1 py-6 text-center"
        >
          아직 목록을 켠 다른 참가자가 없어요
        </Text>
      ) : (
        <ItemGroup aria-label="참가자">
          {list.data.map((person) => {
            const name = person.name ?? person.handle;
            const receivedHref = person.receivedCardId
              ? `/contacts/${person.receivedCardId}`
              : null;
            return (
              <ListRow
                key={person.handle}
                media={
                  <Avatar
                    size="sm"
                    src={person.imageUrl ?? undefined}
                    fallback={name.slice(0, 1)}
                  />
                }
                title={name}
                subtitle={[
                  `@${person.handle}`,
                  // 공개 프로필의 직업 한 줄(서버가 줄에 싣는다, #265)
                  person.currentJobs &&
                    headJobLine({
                      employmentStatus: person.employmentStatus ?? null,
                      currentJobs: person.currentJobs,
                      jobSeeking: person.jobSeeking,
                    }),
                  person.selfRecorded && '본인이 기록함',
                  person.givenCardId &&
                    (person.givenCardName
                      ? `‘${person.givenCardName}’ 명함을 건넸어요`
                      : '명함을 건넸어요'),
                ]
                  .filter(Boolean)
                  .join(' · ')}
                trailing={
                  <div className="flex items-center gap-1">
                    {receivedHref ? (
                      <Button asChild variant="plain" size="sm">
                        <Link
                          href={receivedHref}
                          onNavigate={() => startNavigation(receivedHref)}
                        >
                          받은 명함
                        </Link>
                      </Button>
                    ) : person.givenCardId ? null : (
                      <Button
                        variant="mint"
                        size="sm"
                        disabled={gift.isPending}
                        onClick={() => giveTo(person)}
                      >
                        명함 주기
                      </Button>
                    )}
                    {/* 신고하기 · 차단하기. 차단하면 서로의 목록에서 빠진다(서버가 목록에서 뺀다) */}
                    <UserSafetyMenu
                      handle={person.handle}
                      name={name}
                      label={`${name} 더 보기`}
                    />
                  </div>
                }
              />
            );
          })}
        </ItemGroup>
      )}
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="목록에 나를 보일까요"
        message="같은 활동에서 목록을 켠 참가자에게 이름 · 핸들 · 사진이 보여요. 상대가 받아 간 명함은 거둘 수 있지만 사본이 남을 수 있어요"
        action="보이기"
        variant="default"
        pending={setMine.isPending}
        onConfirm={() => toggle(true)}
      />
      {/* 처음 들어가면 묻기: 켜면 위와 같고, 닫으면 물었다고 남긴다 */}
      <ConfirmDialog
        open={ask && !answered && !confirming}
        onOpenChange={(open) => {
          if (open) return;
          setAnswered(true);
          if (!setMine.isPending) markAsked.mutate();
        }}
        title="목록에 나를 보일까요"
        message="같은 활동에서 목록을 켠 참가자끼리 서로 보이고 명함을 건넬 수 있어요. 이름 · 핸들 · 사진이 보이고, 나중에 위 스위치로 바꿀 수 있어요"
        action="보이기"
        variant="default"
        pending={setMine.isPending}
        onConfirm={() => {
          setAnswered(true);
          toggle(true);
        }}
      />
    </div>
  );
}
