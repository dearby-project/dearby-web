'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Button,
  CardRow,
  CardRowSkeleton,
  ListGroup,
  ListRow,
  Text,
} from '@dearby/design-system';
import {
  CARD_LIMIT,
  cardSummary,
  myCardPath,
  QR_PATH,
  useMyCards,
} from '@/entities/card';
import { isProfileMissing } from '@/entities/profile';
import { openCreateProfile } from '@/features/create-profile';
import { CardNameSheet } from '@/features/edit-card';
import { GivenCards } from '@/features/exchange-card';
import { cameFromApp, startNavigation } from '@/shared/lib';
import { LoadError, LoadingRegion } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';

const CARDS_HREF = QR_PATH;

/**
 * 내 명함(/cards, GET /v1/cards/me. QR 탭 오른쪽 위와 내 프로필에서 들어온다): 기본 명함이 맨 앞, 나머지는 만든 순서. 줄을 누르면 그 명함을 고치러 간다.
 * 아래에 건넨 명함(받은 사람마다 바꾸기 · 거두기, features/exchange-card의 GivenCards). 다섯 장까지 둘 수 있고(계약 `05-profile.md`), 다 찼으면 새 명함 줄 대신 그렇다고 알린다. 새 명함은 이름만 정해 빈 명함으로 만든 뒤 고치는 화면으로 간다
 */
export function ManageCardsPage() {
  const router = useRouter();
  const { data: cards, error, refetch } = useMyCards();
  const [creating, setCreating] = useState(false);
  const go = (href: string) => {
    startNavigation(href);
    router.push(href);
  };
  return (
    <AppShell
      active="qr"
      title="내 명함"
      back={{ onClick: () => (cameFromApp() ? router.back() : go(CARDS_HREF)) }}
    >
      <LoadingRegion loading={!cards && !error}>
        {cards ? (
          <div className="flex flex-col gap-2 pt-2">
            <ListGroup>
              {cards.map((card) => {
                const href = myCardPath(card.id);
                return (
                  <CardRow
                    key={card.id}
                    asChild
                    name={card.name}
                    summary={
                      card.default
                        ? `기본 · ${cardSummary(card)}`
                        : cardSummary(card)
                    }
                  >
                    <Link
                      href={href}
                      onNavigate={() => startNavigation(href)}
                    />
                  </CardRow>
                );
              })}
              {cards.length < CARD_LIMIT && (
                <ListRow
                  add
                  icon="addCircle"
                  title="새 명함"
                  onClick={() => setCreating(true)}
                />
              )}
            </ListGroup>
            <Text variant="caption" tone="muted" className="px-1">
              {cards.length < CARD_LIMIT
                ? `명함은 ${CARD_LIMIT}장까지 만들 수 있어요. 상대와 상황에 따라 다른 명함을 건네 보세요`
                : `명함은 ${CARD_LIMIT}장까지 만들 수 있어요. 새로 만들려면 하나를 지워 주세요`}
            </Text>
            <GivenCards />
            <CardNameSheet
              open={creating}
              onOpenChange={setCreating}
              onDone={(card) => go(myCardPath(card.id))}
            />
          </div>
        ) : isProfileMissing(error) ? (
          <div className="flex flex-col items-start gap-3 py-6">
            <Text variant="body">프로필을 만들면 명함을 만들 수 있어요</Text>
            <Button variant="mint" size="sm" onClick={openCreateProfile}>
              프로필 만들기
            </Button>
          </div>
        ) : error ? (
          <LoadError
            message="명함을 불러오지 못했어요"
            onRetry={() => void refetch()}
          />
        ) : (
          <div className="pt-2">
            <ListGroup>
              <CardRowSkeleton />
              <CardRowSkeleton />
            </ListGroup>
          </div>
        )}
      </LoadingRegion>
    </AppShell>
  );
}
