'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Avatar,
  Button,
  CardPickerSheet,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  ListGroup,
  ListRow,
  Sheet,
  Skeleton,
  Svg,
  Text,
  toast,
} from '@dearby/design-system';
import {
  cardSummary,
  useChangeGivenCard,
  useGivenCards,
  useMyCards,
  useRevokeGivenCard,
  type GivenCardRecord,
} from '@/entities/card';
import { errorMessage } from '@/shared/api';
import { startNavigation } from '@/shared/lib';
import {
  AdaptiveSheetContent,
  ConfirmDialog,
  LoadError,
  MORE_ICON,
} from '@/shared/ui';

const GUEST = '가입하지 않은 사람';

const dateOf = (iso: string) =>
  new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    month: 'long',
    day: 'numeric',
  }).format(new Date(iso));

/**
 * 내 명함 화면의 "건넨 명함"(GET /v1/given-cards, 마지막으로 건넨 때가 최근인 순): 받은 사람(사진 · 이름, 가입하지 않은 사람은 "가입하지 않은 사람")과
 * "{명함} · 11월 16일 · {활동}"(거둔 기록은 "거뒀어요"). 줄 오른쪽 ⋯에 바꾸기(명함 고르기 시트) · 거두기(확인 뒤), 거둔 기록은 "다시 건네기".
 * 받은 사람이 회원이면 이름을 누르면 그 사람의 공개 프로필. 바꾸거나 거둬도 상대에게 알리지 않는다
 */
export function GivenCards() {
  const given = useGivenCards();
  const cards = useMyCards();
  const change = useChangeGivenCard();
  const revoke = useRevokeGivenCard();
  const [picking, setPicking] = useState<GivenCardRecord | null>(null);
  const [revoking, setRevoking] = useState<GivenCardRecord | null>(null);
  const list = cards.data ?? [];
  const nameOf = (record: GivenCardRecord) =>
    record.receiver?.name ?? record.receiver?.handle ?? GUEST;
  const cardName = (id: string | null) =>
    list.find((card) => card.id === id)?.name;

  if (given.isError && !given.data)
    return (
      <LoadError
        message="건넨 명함을 불러오지 못했어요"
        onRetry={() => void given.refetch()}
      />
    );
  if (!given.data)
    return <Skeleton className="mt-6 h-[120px] w-full rounded-xl" />;
  return (
    <section aria-labelledby="given-cards" className="mt-6 flex flex-col gap-2">
      <Text id="given-cards" variant="section" className="px-1">
        건넨 명함
      </Text>
      {given.data.length === 0 ? (
        <Text as="p" variant="body" tone="muted" className="px-1">
          아직 건넨 명함이 없어요. QR을 보여 주면 상대가 내 명함을 받아요
        </Text>
      ) : (
        <ListGroup className="mt-0">
          {given.data.map((record) => {
            const name = nameOf(record);
            const href = record.receiver
              ? `/users/${record.receiver.handle}`
              : null;
            const subtitle = [
              record.cardId
                ? `${cardName(record.cardId) ?? '명함'} 명함`
                : '거뒀어요',
              dateOf(record.givenAt),
              record.activity?.name,
            ]
              .filter(Boolean)
              .join(' · ');
            const media = (
              <Avatar
                size="sm"
                src={record.receiver?.imageUrl ?? undefined}
                fallback={record.receiver ? name.slice(0, 1) : '?'}
              />
            );
            const action = (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="plain"
                    size="icon-sm"
                    aria-label={`${name}에게 건넨 명함 더 보기`}
                  >
                    <Svg src={MORE_ICON} />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {(record.cardId === null || list.length > 1) && (
                    <DropdownMenuItem onSelect={() => setPicking(record)}>
                      {record.cardId ? '바꾸기' : '다시 건네기'}
                    </DropdownMenuItem>
                  )}
                  {record.cardId && (
                    <DropdownMenuItem
                      className="text-destructive"
                      onSelect={() => {
                        revoke.reset();
                        setRevoking(record);
                      }}
                    >
                      거두기
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            );
            return href ? (
              <ListRow
                key={record.id}
                asChild
                media={media}
                title={name}
                subtitle={subtitle}
                action={action}
              >
                <Link href={href} onNavigate={() => startNavigation(href)} />
              </ListRow>
            ) : (
              <ListRow
                key={record.id}
                media={media}
                title={name}
                subtitle={subtitle}
                trailing={action}
              />
            );
          })}
        </ListGroup>
      )}
      <Sheet
        open={picking !== null}
        onOpenChange={(open) => !open && setPicking(null)}
      >
        <AdaptiveSheetContent title="줄 명함">
          {picking && (
            <CardPickerSheet
              cards={list.map((card) => ({
                id: card.id,
                name: card.name,
                summary: cardSummary(card),
              }))}
              defaultValue={
                picking.cardId ?? list.find((card) => card.default)?.id
              }
              actionLabel={picking.cardId ? '바꾸기' : '건네기'}
              onSubmit={(cardId) => {
                const record = picking;
                setPicking(null);
                if (cardId === record.cardId) return;
                change.mutate(
                  { id: record.id, cardId },
                  {
                    onSuccess: () =>
                      toast(
                        record.cardId
                          ? '건넨 명함을 바꿨어요'
                          : `${nameOf(record)}에게 다시 건넸어요`,
                      ),
                    onError: (error) =>
                      toast.error(
                        errorMessage(
                          error,
                          '바꾸지 못했어요. 다시 시도해 주세요',
                        ),
                      ),
                  },
                );
              }}
            >
              <CardPickerSheet.Options />
              <CardPickerSheet.Footer />
            </CardPickerSheet>
          )}
        </AdaptiveSheetContent>
      </Sheet>
      <ConfirmDialog
        open={revoking !== null}
        onOpenChange={(open) => !open && setRevoking(null)}
        title="건넨 명함 거두기"
        message={`거두면 ${revoking ? nameOf(revoking) : ''}${revoking?.receiver ? '님' : ''}에게는 공개 프로필만 보여요.\n이미 본 내용은 되돌릴 수 없어요`}
        action="거두기"
        variant="destructive-fill"
        pending={revoke.isPending}
        error={
          revoke.error
            ? errorMessage(revoke.error, '거두지 못했어요. 다시 시도해 주세요')
            : undefined
        }
        onConfirm={() =>
          revoking &&
          revoke.mutate(revoking.id, {
            onSuccess: () => {
              setRevoking(null);
              toast('건넨 명함을 거뒀어요');
            },
          })
        }
      />
    </section>
  );
}
