'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Button,
  CardGlyph,
  CardPickerSheet,
  CardRow,
  CardRowSkeleton,
  ListGroup,
  ListRow,
  Sheet,
  Text,
  toast,
} from '@dearby/design-system';
import {
  cardSummary,
  MY_CARDS_PATH,
  useChangeGivenCard,
  useGiveCard,
  useMyCards,
  useRevokeGivenCard,
  useSuggestedCard,
  type ReceivedCard,
} from '@/entities/card';
import { isUserBlocked, USER_BLOCKED_MESSAGE } from '@/entities/block';
import { errorMessage } from '@/shared/api';
import { startNavigation } from '@/shared/lib';
import { AdaptiveSheetContent, ConfirmDialog } from '@/shared/ui';

const MANAGE_HREF = MY_CARDS_PATH;

/**
 * 받은 명함 화면의 "나도 명함 주기"(계약 "QR 교환": 찍으면 받기만 하고, 찍은 사람은 받은 명함의 페이지에서 자기 명함을 건넨다. 받은 직후가 아니어도 된다).
 * - 아직 주지 않았으면(givenCard 없음): 나갈 명함 줄(서버가 먼저 골라 둔 명함. 여러 장이면 누르면 고르기 시트)과 "나도 명함 주기".
 *   고르지 않았으면 본문 없이 보내 서버가 고른 명함을 건네고, 골랐으면 그 명함을 건넨다
 * - 줬으면: "{명함 이름} 명함을 줬어요"와 "바꾸기"(여러 장일 때, 고르기 시트) · "거두기"(확인 뒤). 거두면 다시 "나도 명함 주기"가 나온다
 * - 명함이 없으면 명함 만들기로 보낸다
 * 바꾸거나 거둬도 상대에게 알리지 않는다
 */
export function GiveCard({ card }: { card: ReceivedCard }) {
  const cards = useMyCards();
  const given = card.givenCard ?? null;
  const suggested = useSuggestedCard(card.activity?.id ?? null, {
    enabled: given === null,
  });
  const give = useGiveCard(card.id);
  const change = useChangeGivenCard();
  const revoke = useRevokeGivenCard();
  const [picked, setPicked] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [revoking, setRevoking] = useState(false);
  const list = cards.data ?? [];
  const options = list.map((item) => ({
    id: item.id,
    name: item.name,
    summary: cardSummary(item),
  }));
  const name = card.profile.name;
  // 내가 차단한 사람에게 주기는 409 USER_BLOCKED(상대가 나를 차단했으면 서버가 없는 명함 404로 준다)
  const failed = (error: unknown, fallback: string) =>
    toast.error(
      isUserBlocked(error)
        ? USER_BLOCKED_MESSAGE
        : errorMessage(error, fallback),
    );

  if (given)
    return (
      <div className="mt-6">
        <ListGroup className="mt-0">
          <ListRow
            media={<CardGlyph />}
            title={`${given.cardName} 명함을 줬어요`}
          />
        </ListGroup>
        <div className="mt-2 flex justify-end gap-2">
          {list.length > 1 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={change.isPending}
              onClick={() => setPicking(true)}
            >
              바꾸기
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setRevoking(true)}
          >
            거두기
          </Button>
        </div>
        <Sheet open={picking} onOpenChange={setPicking}>
          <AdaptiveSheetContent title="줄 명함">
            <CardPickerSheet
              cards={options}
              defaultValue={given.cardId}
              actionLabel="바꾸기"
              onSubmit={(cardId) => {
                setPicking(false);
                if (cardId !== given.cardId)
                  change.mutate(
                    { id: given.id, cardId },
                    {
                      onSuccess: () => toast('건넨 명함을 바꿨어요'),
                      onError: (error) =>
                        failed(error, '바꾸지 못했어요. 다시 시도해 주세요'),
                    },
                  );
              }}
            >
              <CardPickerSheet.Options />
              <CardPickerSheet.Footer />
            </CardPickerSheet>
          </AdaptiveSheetContent>
        </Sheet>
        <ConfirmDialog
          open={revoking}
          onOpenChange={setRevoking}
          title="건넨 명함 거두기"
          message={`거두면 ${name}님에게는 공개 프로필만 보여요.\n이미 본 내용은 되돌릴 수 없어요`}
          action="거두기"
          variant="destructive-fill"
          pending={revoke.isPending}
          error={
            revoke.error
              ? errorMessage(
                  revoke.error,
                  '거두지 못했어요. 다시 시도해 주세요',
                )
              : undefined
          }
          onConfirm={() =>
            revoke.mutate(given.id, {
              onSuccess: () => {
                setRevoking(false);
                toast('건넨 명함을 거뒀어요');
              },
            })
          }
        />
      </div>
    );

  // 명함이 하나도 없으면(서버가 기본 명함을 만들어 두어 드물다) 만들기로 보낸다
  if (cards.data && list.length === 0)
    return (
      <div className="mt-6 flex flex-col items-start gap-3">
        <Text as="p" variant="body">
          {name}님에게 줄 명함이 아직 없어요
        </Text>
        <Button asChild variant="mint" size="sm">
          <Link
            href={MANAGE_HREF}
            onNavigate={() => startNavigation(MANAGE_HREF)}
          >
            명함 만들기
          </Link>
        </Button>
      </div>
    );

  // 나갈 명함: 고른 것, 없으면 서버가 먼저 골라 둔 것(받지 못했거나 목록에 없으면 기본 명함)
  const mine =
    list.find((item) => item.id === picked) ??
    (suggested.isPending
      ? undefined
      : (list.find((item) => item.id === suggested.data?.id) ??
        list.find((item) => item.default) ??
        list[0]));
  return (
    <div className="mt-6 flex flex-col gap-3">
      <ListGroup title="줄 명함" className="mt-0">
        {mine ? (
          <CardRow
            name={mine.name}
            summary={cardSummary(mine)}
            onClick={list.length > 1 ? () => setPicking(true) : undefined}
          />
        ) : (
          <CardRowSkeleton />
        )}
      </ListGroup>
      <Button
        type="button"
        size="lg"
        block
        disabled={!mine || give.isPending}
        onClick={() =>
          // 고르지 않았으면 본문 없이 보낸다(서버가 고른 명함)
          give.mutate(picked ?? undefined, {
            onSuccess: () => toast(`${name}님에게 명함을 줬어요`),
            onError: (error) =>
              failed(error, '명함을 주지 못했어요. 다시 시도해 주세요'),
          })
        }
      >
        나도 명함 주기
      </Button>
      <Sheet open={picking} onOpenChange={setPicking}>
        <AdaptiveSheetContent title="줄 명함">
          <CardPickerSheet
            cards={options}
            defaultValue={mine?.id}
            actionLabel="고르기"
            onSubmit={(cardId) => {
              setPicked(cardId);
              setPicking(false);
            }}
          >
            <CardPickerSheet.Options />
            <CardPickerSheet.Footer />
          </CardPickerSheet>
        </AdaptiveSheetContent>
      </Sheet>
    </div>
  );
}
