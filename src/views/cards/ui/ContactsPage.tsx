'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Avatar,
  Icon,
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  ListGroup,
  ListRow,
  Segmented,
  Text,
} from '@dearby/design-system';
import {
  contactPath,
  useReceivedCards,
  type ReceivedCardSummary,
} from '@/entities/card';
import {
  headJobLine,
  isProfileMissing,
  useMyProfile,
} from '@/entities/profile';
import { startNavigation } from '@/shared/lib';
import { LoadError, LoadingRegion } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';
import { metLine } from '../lib/met';
import { ProfileNeeded } from './ProfileNeeded';
import { ContactsSkeleton, ReceivedRowsSkeleton } from './skeletons';

const chevron = <Icon name="chevronRight" className="size-4" />;

/**
 * 연락처 탭(/contacts, 로그인해야 열린다. 계약 "QR 교환": 받은 명함은 연락처 탭에 모인다, 흐름은 docs/flows/cards.md):
 * 받은 명함 목록과 그 위의 검색 칸. 줄을 누르면 받은 명함 화면(/contacts/{id}).
 * 프로필이 아직 없으면 명함을 주고받을 수 없어 프로필 만들기로 보낸다(QR 탭과 같다)
 */
export function ContactsPage() {
  const { data: profile, error, refetch } = useMyProfile();
  return (
    <AppShell active="contacts" title="연락처">
      <LoadingRegion loading={!profile && !error}>
        {profile ? (
          <ReceivedCards />
        ) : isProfileMissing(error) ? (
          <ProfileNeeded />
        ) : error ? (
          <LoadError
            message="프로필을 불러오지 못했어요"
            onRetry={() => void refetch()}
          />
        ) : (
          <ContactsSkeleton />
        )}
      </LoadingRegion>
    </AppShell>
  );
}

const VIEWS = ['recent', 'activity'] as const;
const VIEW_LABELS = { recent: '최근 순', activity: '만난 활동별' };

/** 닉네임 · 핸들 · 실명 · 소속 · 활동 이름에 그 글자가 든 받은 명함(서버 검색이 아직 없어 화면에서 받은 목록을 거른다) */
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
 * 받은 명함(연락처함, GET /v1/received-cards): 맨 위 검색 칸, 보기(최근 순 · 만난 활동별), 목록. 최근에 처음 만난 순이고
 * 닉네임 · 실명 · 소속(과 핸들 · 활동 이름)으로 찾는다(계약 `05-profile.md` "받은 명함에 남는 것"). 하나도 없으면 한 줄로 알린다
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
    <section aria-label="받은 명함" className="pt-2">
      <LoadingRegion loading={!cards && !error}>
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
                  placeholder="닉네임, 실명, 소속 검색"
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
          <ReceivedRowsSkeleton />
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
  const href = contactPath(card.id);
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
