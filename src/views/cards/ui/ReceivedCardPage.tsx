'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Button,
  Empty,
  EmptyHeader,
  EmptyTitle,
  Field,
  FieldGroup,
  FieldLabel,
  Icon,
  ListGroup,
  ListRow,
  Text,
  Textarea,
  toast,
} from '@dearby/design-system';
import {
  useReceivedCard,
  useRemoveReceivedCard,
  useUpdateReceivedCard,
  type CardActivity,
  type ReceivedCard,
} from '@/entities/card';
import { ProfileSummary, ProfileSummarySkeleton } from '@/entities/profile';
import { period } from '@/entities/project';
import { GiveCard } from '@/features/exchange-card';
import { ApiError, errorMessage } from '@/shared/api';
import { cameFromApp, startNavigation } from '@/shared/lib';
import { ConfirmDialog, LoadError, LoadingRegion } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';
import { metDay } from '../lib/met';

const CARDS_HREF = '/cards/mine';
const MEMO_MAX = 300;
const chevron = <Icon name="chevronRight" className="size-4" />;

/**
 * 받은 명함(/cards/received/{id}, GET /v1/received-cards/{id}): 건넨 사람의 지금 프로필에서 나에게 보이는 것.
 * 프로필 머리(다른 사람 프로필과 같은 부품: 연락처 · SNS · 링크는 한 번 눌러 연다) → 나도 명함 주기(줬으면 건넨 명함 · 바꾸기 · 거두기) → 실명 · 만난 날 · 만난 활동 → 활동 기록 → 프로젝트 → 메모(나만 본다, 300자) → 빼기.
 * 받지 못한 항목은 없는 것과 똑같이 그리지 않는다(계약 "상대에게 드러나지 않는 것"). 없는 기록(뺐거나 건넨 사람이 탈퇴)이면 안내
 */
export function ReceivedCardPage({ id }: { id: string }) {
  const router = useRouter();
  const { data: card, error, refetch } = useReceivedCard(id);
  const go = (href: string) => {
    startNavigation(href);
    router.push(href);
  };
  const missing =
    error instanceof ApiError && (error.status === 404 || error.status === 400);
  return (
    <AppShell
      active="cards"
      title="받은 명함"
      // 명함 탭에서 왔으면 보던 자리로 돌아가고, 주소나 알림으로 바로 열었으면 명함 탭으로 간다
      back={{ onClick: () => (cameFromApp() ? router.back() : go(CARDS_HREF)) }}
    >
      <LoadingRegion loading={!card && !error}>
        {card ? (
          <Received card={card} onRemoved={() => router.replace(CARDS_HREF)} />
        ) : missing ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>명함을 찾을 수 없어요</EmptyTitle>
            </EmptyHeader>
            <Button asChild variant="mint">
              <Link
                href={CARDS_HREF}
                onNavigate={() => startNavigation(CARDS_HREF)}
              >
                명함으로
              </Link>
            </Button>
          </Empty>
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

function Received({
  card,
  onRemoved,
}: {
  card: ReceivedCard;
  onRemoved: () => void;
}) {
  const { profile, activity } = card;
  const remove = useRemoveReceivedCard(card.id);
  const [removing, setRemoving] = useState(false);
  const activityHref = activity ? `/activities/${activity.id}` : null;
  return (
    <div className="flex flex-col">
      <ProfileSummary profile={profile} />
      <GiveCard card={card} />
      <ListGroup className="mt-6">
        {profile.realName && (
          <ListRow title="실명" trailing={profile.realName} />
        )}
        <ListRow
          icon="calendar"
          title="만난 날"
          trailing={metDay(card.metAt)}
        />
        {activity && activityHref && (
          <ListRow
            asChild
            icon="place"
            title={activity.name}
            subtitle="만난 곳"
            trailing={chevron}
          >
            <Link
              href={activityHref}
              onNavigate={() => startNavigation(activityHref)}
            />
          </ListRow>
        )}
      </ListGroup>
      <Activities
        title="참여 중인 활동"
        items={profile.participatingActivities}
      />
      <Activities title="지난 활동" items={profile.pastActivities} />
      {profile.projects.length > 0 && (
        <ListGroup title="프로젝트">
          {profile.projects.map((project) => (
            <ListRow
              key={project.id}
              title={project.name}
              subtitle={period(project.from, project.to)}
            />
          ))}
        </ListGroup>
      )}
      {/* 메모를 저장하면 캐시의 명함이 바뀐다. 저장한 값에서 다시 시작하게 메모로 key를 준다 */}
      <MemoForm key={card.memo ?? ''} card={card} />
      <ListGroup className="mt-7">
        <ListRow
          title="받은 명함에서 빼기"
          onClick={() => setRemoving(true)}
          className="justify-center"
        >
          <ListRow.Title className="text-destructive" />
        </ListRow>
      </ListGroup>
      <ConfirmDialog
        open={removing}
        onOpenChange={setRemoving}
        title="받은 명함에서 빼기"
        message={
          '메모도 함께 사라지고 되살릴 수 없어요.\n내가 건넨 명함은 그대로예요'
        }
        action="빼기"
        variant="destructive-fill"
        pending={remove.isPending}
        error={
          remove.error
            ? errorMessage(remove.error, '빼지 못했어요. 다시 시도해 주세요')
            : undefined
        }
        onConfirm={() => remove.mutate(undefined, { onSuccess: onRemoved })}
      />
    </div>
  );
}

/** 명함으로 받은 활동 기록 한 묶음. 줄을 누르면 그 활동 화면으로 간다. 본인이 남긴 기록에는 "본인이 기록함". 없으면 그리지 않는다 */
function Activities({
  title,
  items,
}: {
  title: string;
  items: CardActivity[];
}) {
  if (items.length === 0) return null;
  return (
    <ListGroup title={title}>
      {items.map(({ activity, selfRecorded }) => {
        const href = `/activities/${activity.id}`;
        return (
          <ListRow
            key={activity.id}
            asChild
            title={activity.name}
            subtitle={selfRecorded ? '본인이 기록함' : undefined}
            trailing={chevron}
          >
            <Link href={href} onNavigate={() => startNavigation(href)} />
          </ListRow>
        );
      })}
    </ListGroup>
  );
}

/** 메모(PATCH /v1/received-cards/{id}): 나만 보는 글 300자까지, 줄바꿈 가능. 바꾼 것이 있을 때만 저장 버튼이 눌린다 */
function MemoForm({ card }: { card: ReceivedCard }) {
  const update = useUpdateReceivedCard(card.id);
  const saved = card.memo ?? '';
  const [memo, setMemo] = useState(saved);
  const changed = memo.trim() !== saved;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    update.mutate(
      { memo: memo.trim() || null },
      { onSuccess: () => toast('저장했어요', { id: 'memo-saved' }) },
    );
  };
  return (
    <form onSubmit={submit} className="mt-6 flex flex-col gap-2">
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="card-memo">메모</FieldLabel>
          <Textarea
            id="card-memo"
            value={memo}
            onChange={(event) => setMemo(event.target.value)}
            maxLength={MEMO_MAX}
            rows={3}
            placeholder="어떤 이야기를 나눴는지 적어 두세요"
          />
        </Field>
      </FieldGroup>
      <div className="flex items-center justify-between gap-3 px-1">
        <Text variant="caption" tone="muted">
          메모는 나만 볼 수 있어요 · {memo.length} / {MEMO_MAX}
        </Text>
        <Button
          type="submit"
          variant="mint"
          size="sm"
          disabled={!changed || update.isPending}
        >
          저장
        </Button>
      </div>
      {update.error && (
        <Text
          variant="caption"
          tone="destructive"
          role="alert"
          className="px-1"
        >
          {errorMessage(update.error, '저장하지 못했어요. 다시 시도해 주세요')}
        </Text>
      )}
    </form>
  );
}
