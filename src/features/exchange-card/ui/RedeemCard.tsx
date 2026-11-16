'use client';

import { useState } from 'react';
import {
  Button,
  CardPickerSheet,
  CardRow,
  CardRowSkeleton,
  ListGroup,
  Sheet,
  Text,
} from '@dearby/design-system';
import {
  cardSummary,
  useExchangeCards,
  useMyCards,
  useSuggestedCard,
  type ReceivedCard,
} from '@/entities/card';
import { isProfileMissing } from '@/entities/profile';
import { ApiError } from '@/shared/api';
import { AdaptiveSheetContent, LoadError, LoadingRegion } from '@/shared/ui';
import { forgetScannedCode } from '../model/scanned-code';

/** 교환하지 못한 까닭의 안내. 못 쓰는 코드는 서버가 까닭을 가르지 않는다(모름 · 씀 · 지남 · 꺼짐) */
function failure(error: unknown) {
  if (!(error instanceof ApiError))
    return '교환하지 못했어요. 연결을 확인하고 다시 시도해 주세요';
  if (error.code === 'CARD_EXCHANGE_CODE_INVALID')
    return '쓸 수 없는 QR이에요. 1분이 지났거나 이미 쓴 코드예요. 상대의 QR을 다시 찍어 주세요';
  if (error.code === 'CARD_EXCHANGE_SELF')
    return '내 QR이에요. 상대의 QR을 찍어 주세요';
  if (error.status === 429)
    return '너무 여러 번 시도했어요. 잠시 뒤에 다시 찍어 주세요';
  return '교환하지 못했어요. 다시 시도해 주세요';
}

/** 다시 보내도 되는 실패인지(코드가 쓰이지 않은 채 남는 경우: 연결 실패 · 서버 오류 · 프로필 없음) */
const retriable = (error: unknown) =>
  !(error instanceof ApiError) ||
  error.status >= 500 ||
  isProfileMissing(error);

/**
 * QR을 찍은 쪽의 교환(계약 "QR 교환": 찍은 사람에게도 건넬 명함이 골라진 채로 나오고 "교환" 한 번으로 끝난다).
 * 건넬 명함은 서버가 먼저 골라 둔 것(GET /v1/cards/suggested)이고 바꾸고 싶을 때만 고르기 시트를 연다(명함이 한 장이면 열지 않는다).
 * "교환"을 누르면 코드를 본문으로 보낸다(POST /v1/card-exchanges). 되면 받은 명함을 onDone으로 넘긴다.
 * 프로필이 없으면 만들기로 보낸다: 코드는 쓰이지 않은 채 남아 만든 뒤 같은 코드로 다시 교환한다(60초가 지나면 다시 찍어야 한다)
 */
export function RedeemCard({
  code,
  onDone,
  onCreateProfile,
}: {
  code: string;
  onDone: (card: ReceivedCard) => void;
  onCreateProfile: () => void;
}) {
  const cards = useMyCards();
  const suggested = useSuggestedCard(null);
  const exchange = useExchangeCards();
  const [picked, setPicked] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);

  const missing =
    isProfileMissing(cards.error) || isProfileMissing(exchange.error);
  if (missing)
    return (
      <div className="flex flex-col items-start gap-3 py-6">
        <Text variant="body">
          명함을 주고받으려면 프로필이 있어야 해요. QR은 1분 동안만 쓸 수 있어
          시간이 지나면 다시 찍어 주세요
        </Text>
        <Button variant="mint" size="sm" onClick={onCreateProfile}>
          프로필 만들기
        </Button>
      </div>
    );
  if (cards.isError)
    return (
      <LoadError
        message="명함을 불러오지 못했어요"
        onRetry={() => void cards.refetch()}
      />
    );

  const list = cards.data ?? [];
  const card =
    list.find((item) => item.id === picked) ??
    // 서버가 먼저 골라 둔 명함. 그것을 받지 못했거나 내 목록에 없으면(그 사이 지운 명함) 기본 명함, 그것도 없으면 첫 명함
    (suggested.isPending
      ? undefined
      : (list.find((item) => item.id === suggested.data?.id) ??
        list.find((item) => item.default) ??
        list[0]));
  const dead = exchange.isError && !retriable(exchange.error);
  const submit = () =>
    card &&
    exchange.mutate(
      { code, cardId: card.id },
      {
        onSuccess: (received) => {
          forgetScannedCode();
          onDone(received);
        },
      },
    );
  return (
    <div className="flex flex-col gap-5 pt-2">
      <Text as="p" variant="body">
        교환하면 서로의 명함이 건네져요
      </Text>
      <LoadingRegion loading={!card}>
        <ListGroup title="건넬 명함">
          {card ? (
            <CardRow
              name={card.name}
              summary={cardSummary(card)}
              onClick={list.length > 1 ? () => setPicking(true) : undefined}
            />
          ) : (
            <CardRowSkeleton />
          )}
        </ListGroup>
      </LoadingRegion>
      {exchange.isError && (
        <Text as="p" variant="body" tone="destructive" role="alert">
          {failure(exchange.error)}
        </Text>
      )}
      {!dead && (
        <Button
          type="button"
          size="lg"
          block
          disabled={!card || exchange.isPending}
          onClick={submit}
        >
          교환
        </Button>
      )}
      <Sheet open={picking} onOpenChange={setPicking}>
        <AdaptiveSheetContent title="건넬 명함">
          <CardPickerSheet
            cards={list.map((item) => ({
              id: item.id,
              name: item.name,
              summary: cardSummary(item),
            }))}
            defaultValue={card?.id}
            actionLabel="고르기"
            onSubmit={(id) => {
              setPicked(id);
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
