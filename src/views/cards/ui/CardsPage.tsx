'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Avatar,
  Button,
  CardGlyph,
  Icon,
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  ListGroup,
  ListRow,
  Segmented,
  Skeleton,
  Text,
} from '@dearby/design-system';
import {
  CARD_LIMIT,
  useMyCards,
  useReceivedCards,
  type ReceivedCardSummary,
} from '@/entities/card';
import {
  headJobLine,
  isProfileMissing,
  useMyProfile,
} from '@/entities/profile';
import { openCreateProfile } from '@/features/create-profile';
import { MyQr } from '@/features/exchange-card';
import { startNavigation } from '@/shared/lib';
import { LoadError, LoadingRegion } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';
import { metLine } from '../lib/met';

const chevron = <Icon name="chevronRight" className="size-4" />;

/**
 * 명함 탭(/cards/mine, 로그인해야 열린다. 계약 "QR 교환"의 "명함 탭", 흐름은 docs/flows/cards.md):
 * 내 QR이 먼저 나오고 그 아래 내 명함 관리로 가는 줄, 받은 명함(연락처함)이 이어진다. 묶음은 설정 · 프로필 수정과 같은 묶음 목록(ListGroup)이다.
 * 프로필이 아직 없으면 명함도 없어 프로필 만들기로 보낸다(내 프로필과 같다). 불러오는 동안은 QR 자리와 줄 스켈레톤
 */
export function CardsPage() {
  const { data: profile, error, refetch } = useMyProfile();
  return (
    <AppShell active="cards" title="명함">
      <LoadingRegion loading={!profile && !error}>
        {profile ? (
          <div className="flex flex-col gap-6 pt-2">
            <MyQr name={profile.name} handle={profile.handle} />
            <ManageRow />
            <ReceivedCards />
          </div>
        ) : isProfileMissing(error) ? (
          <div className="flex flex-col items-start gap-3 py-6">
            <Text variant="body">
              프로필을 만들면 명함을 주고받을 수 있어요
            </Text>
            <Button variant="mint" size="sm" onClick={openCreateProfile}>
              프로필 만들기
            </Button>
          </div>
        ) : error ? (
          <LoadError
            message="프로필을 불러오지 못했어요"
            onRetry={() => void refetch()}
          />
        ) : (
          <div className="flex flex-col items-center gap-[22px] pt-2">
            <Skeleton className="h-9 w-28 rounded-full" />
            <Skeleton className="size-[250px] rounded-3xl" />
            <Skeleton className="h-7 w-32" />
          </div>
        )}
      </LoadingRegion>
    </AppShell>
  );
}

/** 내 명함 관리로 가는 줄: 명함 글리프 · "내 명함" · 몇 장인지 */
function ManageRow() {
  const { data: cards } = useMyCards();
  return (
    <ListGroup>
      <ListRow
        asChild
        media={<CardGlyph />}
        title="내 명함"
        trailing={
          <>
            {cards && `${cards.length} / ${CARD_LIMIT}장`}
            {chevron}
          </>
        }
      >
        <Link
          href="/cards/manage"
          onNavigate={() => startNavigation('/cards/manage')}
        />
      </ListRow>
    </ListGroup>
  );
}

const VIEWS = ['recent', 'activity'] as const;
const VIEW_LABELS = { recent: '최근 순', activity: '만난 활동별' };

/** 이름 · 소속 · 활동 이름에 그 글자가 든 받은 명함(서버 검색이 아직 없어 받은 목록에서 찾는다) */
function matches(card: ReceivedCardSummary, query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const { profile, activity } = card;
  return [
    profile.name,
    profile.handle,
    profile.realName,
    headJobLine(profile),
    activity?.name,
    activity?.program.name,
  ].some((text) => text?.toLowerCase().includes(q));
}

/**
 * 받은 명함(연락처함, GET /v1/received-cards): 최근에 처음 만난 순. 만난 활동별로 묶어 볼 수 있고 이름 · 소속 · 활동 이름으로 찾는다
 * (계약 `05-profile.md` "받은 명함에 남는 것"). 줄을 누르면 받은 명함 화면으로 간다. 하나도 없으면 한 줄로 알린다
 */
function ReceivedCards() {
  const { data: cards, error, refetch } = useReceivedCards();
  const [query, setQuery] = useState('');
  const [view, setView] = useState<(typeof VIEWS)[number]>('recent');
  const found = (cards ?? []).filter((card) => matches(card, query));
  // 만난 활동별: 처음 나온 순서대로 묶고 활동 밖에서 만난 것은 끝에 둔다
  const groups = new Map<string, { title: string; items: typeof found }>();
  for (const card of found) {
    const key = card.activity?.id ?? '';
    const group = groups.get(key) ?? {
      title: card.activity?.name ?? '활동 밖에서',
      items: [],
    };
    group.items.push(card);
    groups.set(key, group);
  }
  const outside = groups.get('');
  if (outside) {
    groups.delete('');
    groups.set('', outside);
  }
  return (
    <section aria-labelledby="received-cards">
      <Text id="received-cards" variant="subtitle" as="h2">
        받은 명함
      </Text>
      <LoadingRegion loading={!cards && !error} className="mt-3">
        {cards ? (
          cards.length === 0 ? (
            <Text variant="body" tone="muted">
              아직 받은 명함이 없어요
            </Text>
          ) : (
            <div className="flex flex-col gap-4">
              <InputGroup variant="filled">
                <InputGroupAddon>
                  <Icon name="search" />
                </InputGroupAddon>
                <InputGroupInput
                  type="text"
                  inputMode="search"
                  enterKeyHint="search"
                  aria-label="받은 명함 검색"
                  placeholder="이름, 소속, 활동 검색"
                  value={query}
                  maxLength={100}
                  autoComplete="off"
                  onChange={(event) => setQuery(event.target.value)}
                />
              </InputGroup>
              <Segmented
                items={VIEWS}
                value={view}
                onChange={setView}
                labels={VIEW_LABELS}
                label="받은 명함 보기"
              />
              {found.length === 0 ? (
                <Text variant="body" tone="muted">
                  ‘{query.trim()}’에 맞는 명함이 없어요
                </Text>
              ) : view === 'recent' ? (
                <ListGroup>
                  {found.map((card) => (
                    <ReceivedRow key={card.id} card={card} />
                  ))}
                </ListGroup>
              ) : (
                [...groups.entries()].map(([key, group]) => (
                  <ListGroup key={key} title={group.title}>
                    {group.items.map((card) => (
                      <ReceivedRow key={card.id} card={card} grouped />
                    ))}
                  </ListGroup>
                ))
              )}
            </div>
          )
        ) : error ? (
          <LoadError
            message="받은 명함을 불러오지 못했어요"
            onRetry={() => void refetch()}
          />
        ) : (
          <div className="flex flex-col gap-3">
            <Skeleton className="h-14 rounded-2xl" />
            <Skeleton className="h-14 rounded-2xl" />
          </div>
        )}
      </LoadingRegion>
    </section>
  );
}

/** 받은 명함 한 줄: 사진 · 닉네임(받았으면 실명) · 소속과 만난 곳. grouped면 묶음 제목이 활동이라 만난 날만 쓴다 */
function ReceivedRow({
  card,
  grouped,
}: {
  card: ReceivedCardSummary;
  grouped?: boolean;
}) {
  const { profile } = card;
  const href = `/cards/received/${card.id}`;
  const job = headJobLine(profile);
  return (
    <ListRow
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
      subtitle={[job, metLine(card, { activity: !grouped })]
        .filter(Boolean)
        .join(' · ')}
      trailing={chevron}
    >
      <Link href={href} onNavigate={() => startNavigation(href)} />
    </ListRow>
  );
}
