'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Button,
  CardRowSkeleton,
  Empty,
  EmptyHeader,
  EmptyTitle,
  ListGroup,
} from '@dearby/design-system';
import { MY_CARDS_PATH, useMyCards } from '@/entities/card';
import { useMyProfile } from '@/entities/profile';
import { useMyProjects } from '@/entities/project';
import { CardEditor } from '@/features/edit-card';
import { cameFromApp, startNavigation } from '@/shared/lib';
import { LoadError, LoadingRegion } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';

const MANAGE_HREF = MY_CARDS_PATH;

/**
 * 명함 고치기(/cards/{id}): 내 명함 목록에서 그 명함을 찾아 그린다(목록을 이미 받아 두어 따로 묻지 않는다).
 * 담을 항목은 내 프로필과 내 프로젝트에서 온다. 없는 명함(지웠거나 남의 것)이면 안내
 */
export function EditCardPage({ id }: { id: string }) {
  const router = useRouter();
  const cards = useMyCards();
  const profile = useMyProfile();
  const projects = useMyProjects();
  const go = (href: string) => {
    startNavigation(href);
    router.push(href);
  };
  const card = cards.data?.find((item) => item.id === id);
  const error = cards.error ?? profile.error ?? projects.error;
  const loaded = cards.data && profile.data && projects.data;
  return (
    <AppShell
      active="qr"
      title={card ? card.name : '명함'}
      back={{
        onClick: () => (cameFromApp() ? router.back() : go(MANAGE_HREF)),
      }}
    >
      <LoadingRegion loading={!loaded && !error}>
        {loaded ? (
          card ? (
            <CardEditor
              card={card}
              profile={profile.data}
              projects={projects.data}
              onDeleted={() => router.replace(MANAGE_HREF)}
            />
          ) : (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>명함을 찾을 수 없어요</EmptyTitle>
              </EmptyHeader>
              <Button asChild variant="mint">
                <Link
                  href={MANAGE_HREF}
                  onNavigate={() => startNavigation(MANAGE_HREF)}
                >
                  내 명함으로
                </Link>
              </Button>
            </Empty>
          )
        ) : error ? (
          <LoadError
            message="명함을 불러오지 못했어요"
            onRetry={() => {
              void cards.refetch();
              void profile.refetch();
              void projects.refetch();
            }}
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
