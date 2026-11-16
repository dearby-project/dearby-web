'use client';

import Link from 'next/link';
import {
  Avatar,
  Icon,
  ListGroup,
  ListRow,
  Skeleton,
  Text,
} from '@dearby/design-system';
import { isGuestSessionMissing, useGuestReceivedCards } from '@/entities/card';
import { headJobLine } from '@/entities/profile';
import { startNavigation } from '@/shared/lib';
import { LoadError, LoadingRegion } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';
import { metLine } from '../lib/met';
import { GuestGone } from './GuestGone';

/**
 * 게스트가 받아 둔 명함 목록(/guest/cards, GET /v1/guest/received-cards): 최근에 처음 만난 순. 줄은 회원의 받은 명함 목록과 같다.
 * 줄을 누르면 게스트의 받은 명함 화면으로 간다(이어받기 · 가입 안내는 그 화면에 있다). 세션이 없으면 안내한다
 */
export function GuestCardsPage() {
  const { data: cards, error, refetch } = useGuestReceivedCards();
  return (
    <AppShell active="contacts" title="받아 둔 명함">
      <LoadingRegion loading={!cards && !error}>
        {cards ? (
          cards.length === 0 ? (
            <GuestGone />
          ) : (
            <div className="flex flex-col gap-2 pt-2">
              <ListGroup>
                {cards.map((card) => {
                  const href = `/guest/cards/${card.id}`;
                  const { profile } = card;
                  return (
                    <ListRow
                      key={card.id}
                      asChild
                      media={
                        <Avatar
                          aria-hidden
                          size="md"
                          src={profile.imageUrl ?? undefined}
                          fallback={Array.from(profile.name)[0] ?? ''}
                        />
                      }
                      title={
                        profile.realName
                          ? `${profile.name} (${profile.realName})`
                          : profile.name
                      }
                      subtitle={[headJobLine(profile), metLine(card)]
                        .filter(Boolean)
                        .join(' · ')}
                      trailing={<Icon name="chevronRight" className="size-4" />}
                    >
                      <Link
                        href={href}
                        onNavigate={() => startNavigation(href)}
                      />
                    </ListRow>
                  );
                })}
              </ListGroup>
              <Text variant="caption" tone="muted" className="px-1">
                받아 둔 명함은 이 브라우저에 30일 동안 남아요. 가입하거나
                로그인하면 내 연락처함으로 옮겨져요
              </Text>
            </div>
          )
        ) : isGuestSessionMissing(error) ? (
          <GuestGone />
        ) : error ? (
          <LoadError
            message="명함을 불러오지 못했어요"
            onRetry={() => void refetch()}
          />
        ) : (
          <div className="flex flex-col gap-3 pt-2">
            <Skeleton className="h-14 rounded-2xl" />
            <Skeleton className="h-14 rounded-2xl" />
          </div>
        )}
      </LoadingRegion>
    </AppShell>
  );
}
