'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQueryClient } from '@tanstack/react-query';
import {
  Avatar,
  Button,
  CardQr,
  Dialog,
  DialogContent,
  DialogTitle,
  Icon,
  ListGroup,
  ListRow,
  Skeleton,
  Text,
} from '@dearby/design-system';
import { dayKeyAt, nowMinute } from '@/entities/activity';
import {
  contactPath,
  useMyCards,
  useReceivedCards,
  useRevokeGivenCard,
  useSuggestedCard,
  type ExchangeCodeStatus,
} from '@/entities/card';
import { useMyActivities } from '@/entities/participation';
import { errorMessage } from '@/shared/api';
import { startNavigation, useNow } from '@/shared/lib';
import { ConfirmDialog, LoadError } from '@/shared/ui';
import { useExchangeCode } from '../model/use-exchange-code';
import { exchangeUrl } from '../lib/url';
import { QrSvg } from './QrSvg';

// 상대가 명함을 줬는지 다시 묻는 간격(찍혔다는 알림이 떠 있는 동안만)
const GIVEN_POLL_MS = 4_000;

/**
 * 내 QR(계약 "QR 교환", QR 탭): 건넬 명함 고르기(위 알약) → QR → 닉네임 · @핸들 → 만난 곳(오늘 진행 중인 내 활동, 있을 때만) → 남은 시간.
 * 모양은 디자인 시스템 CardQr이고 QR 그림만 여기서 그린다(shared/lib/qr.ts). QR을 누르면 크게 보여 준다.
 * 먼저 골라 둘 명함은 서버가 정한다(GET /v1/cards/suggested: 마지막으로 건넨 명함, 없으면 기본 명함). 명함이나 만난 곳을 바꾸면 새 코드를 받는다.
 * 코드는 탭이 보이는 동안에만 만들고 60초마다, 찍힐 때마다 새 코드로 바뀐다(model/use-exchange-code.ts).
 * 찍히면 "○○님이 내 명함을 받았어요"와 거두기를 보여 주고, 상대가 명함을 주면 "○○님이 명함을 줬어요"와 받은 명함으로 가는 길을 보여 준다.
 * 화면 밝기 올리기와 "찍기"(카메라)는 웹에서 하지 않는다
 */
export function MyQr({ name, handle }: { name: string; handle: string }) {
  const queryClient = useQueryClient();
  const cards = useMyCards();
  const mine = useMyActivities();
  const today = dayKeyAt(nowMinute(useNow(60_000)));
  // 오늘 진행 중인 내 활동: 참여 중이고 활동 기간에 오늘이 든다
  const activities = (mine.data ?? [])
    .filter(({ status, activity }) => {
      const from = activity.period.from?.date;
      const to = activity.period.to?.date ?? from;
      return (
        status === 'PARTICIPATING' &&
        from !== undefined &&
        to !== undefined &&
        from <= today &&
        today <= to
      );
    })
    .map(({ activity }) => ({ id: activity.id, title: activity.name }));
  const [pickedActivity, setPickedActivity] = useState<string | null>(null);
  const activityId =
    activities.find((activity) => activity.id === pickedActivity)?.id ??
    activities[0]?.id ??
    null;
  // 내 활동을 다 받은 뒤에 묻는다(만난 곳이 정해지기 전에 코드를 만들지 않게)
  const settled = !mine.isPending;
  const suggested = useSuggestedCard(activityId, { enabled: settled });
  const [pickedCard, setPickedCard] = useState<string | null>(null);
  const list = cards.data ?? [];
  // 고른 명함, 없으면 서버가 먼저 골라 둔 명함. 그것을 받지 못했거나 목록에 없으면 기본 명함으로 시작한다
  const inList = (id: string | null | undefined) =>
    list.find((card) => card.id === id)?.id;
  const cardId =
    inList(pickedCard) ??
    (suggested.isPending
      ? null
      : (inList(suggested.data?.id) ??
        list.find((card) => card.default)?.id ??
        list[0]?.id ??
        null));

  const [exchanged, setExchanged] = useState<ExchangeCodeStatus | null>(null);
  const code = useExchangeCode({
    cardId: settled ? cardId : null,
    activityId,
    onUsed: (status) => {
      setExchanged(status);
      void queryClient.invalidateQueries({ queryKey: ['received-cards'] });
    },
  });
  const [large, setLarge] = useState(false);
  const now = useNow(1000);

  if (cards.isError)
    return (
      <LoadError
        center
        message="명함을 불러오지 못했어요"
        onRetry={() => void cards.refetch()}
      />
    );

  const qr =
    code.phase === 'ready' ? (
      <QrSvg text={exchangeUrl(code.code)} />
    ) : (
      <Skeleton className="size-full rounded-xl" />
    );
  const seconds =
    code.phase === 'ready'
      ? Math.max(0, Math.ceil((code.deadline - now) / 1000))
      : 0;
  return (
    <section aria-label="내 QR" className="flex flex-col items-center">
      {exchanged && (
        <Exchanged status={exchanged} onClose={() => setExchanged(null)} />
      )}
      <CardQr
        cards={list}
        cardId={cardId ?? ''}
        onCardIdChange={setPickedCard}
        qr={qr}
        name={name}
        handle={handle}
        activities={activities}
        activityId={activityId ?? undefined}
        onActivityIdChange={setPickedActivity}
        className="w-full"
      >
        <CardQr.CardPicker />
        <button
          type="button"
          aria-label="QR 크게 보기"
          disabled={code.phase !== 'ready'}
          className="mt-[22px] rounded-3xl outline-none pressable focus-visible:ring-2 focus-visible:ring-ring"
          onClick={() => setLarge(true)}
        >
          <CardQr.Code className="mt-0" />
        </button>
        <CardQr.Name />
        <CardQr.Activity />
      </CardQr>
      {activities.length > 0 && (
        <Text as="p" variant="caption" tone="muted" className="mt-2">
          만난 곳으로 남아요
        </Text>
      )}
      <div className="mt-4 flex min-h-8 flex-col items-center gap-2 text-center">
        {code.phase === 'error' ? (
          <>
            <Text as="p" variant="caption" role="alert">
              {code.message}
            </Text>
            <Button type="button" variant="mint" size="sm" onClick={code.retry}>
              새로 고침
            </Button>
          </>
        ) : (
          <Text as="p" variant="caption" tone="muted" className="tabular-nums">
            {code.phase === 'ready'
              ? `${seconds}초 뒤 새 코드로 바뀌어요`
              : '코드를 만드는 중이에요'}
          </Text>
        )}
      </div>
      <Text as="p" variant="caption" tone="muted" className="mt-1 text-center">
        상대가 이 QR을 찍으면 내 명함을 받아요. 한 번 찍히면 바로 새 코드로
        바뀌어요
      </Text>
      <Dialog open={large && code.phase === 'ready'} onOpenChange={setLarge}>
        <DialogContent
          // 닫기는 바깥 누르기 · Esc다(흰 면 위에 QR만 둔다)
          showClose={false}
          aria-describedby={undefined}
          className="w-[min(92vw,80vh,560px)] rounded-[24px] bg-white p-6"
        >
          <DialogTitle className="sr-only">내 QR</DialogTitle>
          {code.phase === 'ready' && (
            <QrSvg
              text={exchangeUrl(code.code)}
              margin={2}
              className="block size-full"
            />
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}

/**
 * 방금 찍혀 내 명함이 건네졌다는 알림(계약 "QR 교환"): "○○님이 내 명함을 받았어요"와 거두기(모르는 사람이면 그 자리에서 거둔다).
 * 상대가 "나도 명함 주기"를 하면 "○○님이 명함을 줬어요"로 바뀌고 줄을 누르면 받은 명함으로 간다. 줬는지는 찍힌 순간에는 없던 그 사람의 명함이
 * 받은 명함 목록에 생겼는지로 안다(알림이 떠 있는 동안 몇 초마다 다시 받는다). 찍힌 순간에 이미 있었으면(전에 받은 사이) "받았어요" 그대로다.
 * 가입하지 않은 사람(게스트)이 받았으면 "가입하지 않은 사람이 내 명함을 받았어요"이고, 찍은 사람이 그 사이 탈퇴했으면 이름 없이 알린다
 */
function Exchanged({
  status,
  onClose,
}: {
  status: ExchangeCodeStatus;
  onClose: () => void;
}) {
  const revoke = useRevokeGivenCard();
  const [asking, setAsking] = useState(false);
  const { redeemedBy, givenCardId } = status;
  // 찍힌 순간에 이미 그 사람의 명함이 있었으면(전에 받은 사이) 이번에 준 것이 아니다: "받았어요"로 두고 받은 명함으로 가는 길만 함께 보인다.
  // 찍힌 순간에는 없다가 그 뒤에 생겼을 때만 "줬어요"다
  const hadBefore = status.receivedCardId !== null;
  const waiting = !hadBefore && redeemedBy !== null;
  const received = useReceivedCards({
    enabled: waiting,
    refetchInterval: GIVEN_POLL_MS,
  });
  const givenBackId = hadBefore
    ? null
    : (received.data?.find((card) => card.profile.handle === redeemedBy?.handle)
        ?.id ?? null);
  const receivedCardId = status.receivedCardId ?? givenBackId;
  const href = receivedCardId ? contactPath(receivedCardId) : null;
  const who = redeemedBy
    ? `${redeemedBy.name}님이`
    : status.redeemedByGuest
      ? '가입하지 않은 사람이'
      : '누군가';
  const row = {
    media: redeemedBy && (
      <Avatar
        aria-hidden
        size="md"
        src={redeemedBy.imageUrl ?? undefined}
        fallback={Array.from(redeemedBy.name)[0] ?? ''}
      />
    ),
    title: givenBackId ? `${who} 명함을 줬어요` : `${who} 내 명함을 받았어요`,
    subtitle: redeemedBy
      ? `@${redeemedBy.handle}${href ? ' · 받은 명함 보기' : ''}`
      : undefined,
  };
  return (
    <div role="status" className="mb-5 w-full">
      <ListGroup>
        {href ? (
          <ListRow
            asChild
            {...row}
            trailing={<Icon name="chevronRight" className="size-4" />}
          >
            <Link href={href} onNavigate={() => startNavigation(href)} />
          </ListRow>
        ) : (
          <ListRow {...row} />
        )}
      </ListGroup>
      <div className="mt-2 flex justify-end gap-2">
        {givenCardId && !revoke.isSuccess && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setAsking(true)}
          >
            거두기
          </Button>
        )}
        {revoke.isSuccess && (
          <Text as="p" variant="caption" tone="muted" className="self-center">
            건넨 명함을 거뒀어요
          </Text>
        )}
        <Button type="button" variant="plain" size="sm" onClick={onClose}>
          닫기
        </Button>
      </div>
      <ConfirmDialog
        open={asking}
        onOpenChange={setAsking}
        title="건넨 명함 거두기"
        message={`거두면 ${redeemedBy ? `${redeemedBy.name}님` : '상대'}에게는 공개 프로필만 보여요.\n이미 본 내용은 되돌릴 수 없어요`}
        action="거두기"
        variant="destructive-fill"
        pending={revoke.isPending}
        error={
          revoke.error
            ? errorMessage(revoke.error, '거두지 못했어요. 다시 시도해 주세요')
            : undefined
        }
        onConfirm={() =>
          givenCardId &&
          revoke.mutate(givenCardId, { onSuccess: () => setAsking(false) })
        }
      />
    </div>
  );
}
