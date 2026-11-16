'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button, ListGroup, ListRow, Text, toast } from '@dearby/design-system';
import {
  createGuestClaimCode,
  isGuestSessionMissing,
  useGuestReceivedCard,
  useGuestReceivedCards,
  type GuestReceivedCard,
} from '@/entities/card';
import { ProfileSummary, ProfileSummarySkeleton } from '@/entities/profile';
import { useSession } from '@/entities/session';
import { openLogin } from '@/features/auth';
import { ApiError } from '@/shared/api';
import { cameFromApp, startNavigation } from '@/shared/lib';
import { LoadError, LoadingRegion } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';
import { CardFacts } from './CardFacts';
import { GuestGone } from './GuestGone';

const LIST_HREF = '/guest/cards';

/**
 * 게스트의 받은 명함(/guest/cards/{id}, GET /v1/guest/received-cards/{id}): 가입하지 않은 사람이 QR로 받은 명함.
 * 회원의 받은 명함 화면과 같은 부품(프로필 머리, 항목들)이고, 메모와 "나도 명함 주기" 자리에는 "앱에서 이어받기"와 가입 안내가 온다
 * (게스트는 메모 · 나도 명함 주기를 할 수 없다). 받아 둔 명함은 이 브라우저에 30일 남고, 가입 · 로그인하면 계정으로 옮겨진다(features/claim-guest-cards).
 * 세션이 없으면(30일이 지났거나 이미 옮김) 안내한다. 로그인한 채로 열면 옮기는 중이라고 알린다
 */
export function GuestCardPage({ id }: { id: string }) {
  const router = useRouter();
  const status = useSession((state) => state.status);
  const { data: card, error, refetch } = useGuestReceivedCard(id);
  const go = (href: string) => {
    startNavigation(href);
    router.push(href);
  };
  const missing =
    isGuestSessionMissing(error) ||
    (error instanceof ApiError &&
      (error.status === 404 || error.status === 400));
  return (
    <AppShell
      active="cards"
      title="받은 명함"
      back={{ onClick: () => (cameFromApp() ? router.back() : go(LIST_HREF)) }}
    >
      <LoadingRegion loading={!card && !error}>
        {card ? (
          <div className="flex flex-col">
            <ProfileSummary profile={card.profile} />
            {status === 'signedIn' ? (
              <Text as="p" variant="body" className="mt-6" role="status">
                받아 둔 명함을 연락처함으로 옮기고 있어요
              </Text>
            ) : (
              <GuestActions card={card} />
            )}
            <CardFacts card={card} />
            <Others id={id} />
          </div>
        ) : missing ? (
          <GuestGone />
        ) : error ? (
          <LoadError
            message="명함을 불러오지 못했어요"
            onRetry={() => void refetch()}
          />
        ) : (
          <ProfileSummarySkeleton />
        )}
      </LoadingRegion>
    </AppShell>
  );
}

/**
 * "앱에서 이어받기"와 가입 안내(회원의 화면에서 "나도 명함 주기"가 있는 자리).
 * 이어받기를 누르면 이관 코드(10분)를 받아 앱 링크 `/claim#코드`로 보낸다: 앱이 깔려 있으면 앱이 열려 로그인한 계정으로 옮기고,
 * 없으면 웹의 /claim이 열려 안내한다. 코드는 주소의 조각에 넣어 서버 기록에 남지 않게 한다
 */
function GuestActions({ card }: { card: GuestReceivedCard }) {
  const [opening, setOpening] = useState(false);
  const openInApp = () => {
    setOpening(true);
    createGuestClaimCode().then(
      ({ code }) => window.location.assign(`/claim#${code}`),
      (error: unknown) => {
        setOpening(false);
        toast.error(
          isGuestSessionMissing(error)
            ? '받아 둔 명함을 찾을 수 없어요. 30일이 지났거나 이미 계정으로 옮겼어요'
            : error instanceof ApiError && error.status === 429
              ? '너무 여러 번 시도했어요. 잠시 뒤에 다시 눌러 주세요'
              : '이어받을 준비를 하지 못했어요. 다시 시도해 주세요',
        );
      },
    );
  };
  return (
    <div className="mt-6 flex flex-col gap-3">
      <Button
        type="button"
        size="lg"
        block
        disabled={opening}
        onClick={openInApp}
      >
        앱에서 이어받기
      </Button>
      <Text as="p" variant="caption" tone="muted" className="px-1">
        앱을 먼저 설치한 뒤 눌러 주세요. 앱에서 10분 안에 가입하거나 로그인하면
        받아 둔 명함이 내 연락처함으로 옮겨져요
      </Text>
      <ListGroup className="mt-0">
        <ListRow
          icon="profile"
          title="로그인 · 가입"
          subtitle={`가입하면 메모를 남기고 ${card.profile.name}님에게 내 명함도 줄 수 있어요`}
          onClick={() => openLogin()}
        />
      </ListGroup>
      <Text as="p" variant="caption" tone="muted" className="px-1">
        받아 둔 명함은 이 브라우저에 30일 동안 남아요
      </Text>
    </div>
  );
}

/** 받아 둔 다른 명함이 있으면 목록으로 가는 줄 */
function Others({ id }: { id: string }) {
  const { data: cards } = useGuestReceivedCards();
  const others = (cards ?? []).filter((card) => card.id !== id).length;
  if (others === 0) return null;
  return (
    <ListGroup className="mt-7">
      <ListRow asChild title={`받아 둔 명함 ${others + 1}장 모두 보기`}>
        <Link href={LIST_HREF} onNavigate={() => startNavigation(LIST_HREF)} />
      </ListRow>
    </ListGroup>
  );
}
