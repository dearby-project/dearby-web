'use client';

import { useRef, useState } from 'react';
import {
  CardFields,
  Icon,
  ListGroup,
  ListRow,
  Switch,
  Text,
  toast,
} from '@dearby/design-system';
import {
  cardFieldGroups,
  cardItemKey,
  cardItemOf,
  useDeleteCard,
  useUpdateCard,
  type Card,
} from '@/entities/card';
import type { MyProfile } from '@/entities/profile';
import type { Project } from '@/entities/project';
import { ApiError, errorMessage } from '@/shared/api';
import { ConfirmDialog } from '@/shared/ui';
import { CardNameSheet } from './CardNameSheet';

/**
 * 명함 하나 고치기(계약 `05-profile.md` "명함", docs/api/card.md): 이름 · 기본 명함 · 담을 항목 · 지우기. 바꾸는 대로 바로 저장한다(프로필 수정의 시트들과 같다).
 * - 항목은 지금 프로필 · 프로젝트에 값이 있는 것만 나온다(디자인 시스템 CardFields의 묶음: 자물쇠가 열리면 이 명함에 담긴 것).
 *   닉네임 · 핸들 · 사진은 늘 보여 고르지 않는다. 디자인 시스템의 "항상 보임" 묶음은 직업 · 소개까지 고정으로 그려 계약과 달라 쓰지 않고 같은 줄 모양으로 둘만 둔다
 * - 항목을 빼면 이 명함을 받은 모든 사람에게 바로 반영되므로 미리 알린다
 * - 기본 명함은 다른 명함을 기본으로 정해야 바뀐다(끌 수 없다). 기본 명함은 지울 수 없다
 * - 건넨 적이 있는 명함을 지우면(409 CARD_IN_USE) 받은 사람들에게서 거두고 지울지 한 번 더 묻는다
 */
export function CardEditor({
  card,
  profile,
  projects,
  onDeleted,
}: {
  card: Card;
  profile: MyProfile;
  projects: Project[];
  onDeleted: () => void;
}) {
  const update = useUpdateCard(card.id);
  const remove = useDeleteCard(card.id);
  const [naming, setNaming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  // 보낸 항목. 응답이 올 때까지 화면은 이 값으로 그린다
  const [sent, setSent] = useState<Card['items'] | null>(null);
  // 이어 누른 고치기 가운데 마지막 것이 끝났을 때만 보낸 값을 내려놓는다(앞의 응답이 뒤의 입력을 덮지 않게)
  const latest = useRef(0);
  const items = sent ?? card.items;
  const groups = cardFieldGroups(profile, projects, items);
  const inUse =
    remove.error instanceof ApiError && remove.error.code === 'CARD_IN_USE';

  const toggle = (key: string, checked: boolean) => {
    const next = checked
      ? [...items, cardItemOf(key)]
      : items.filter((item) => cardItemKey(item) !== key);
    setSent(next);
    const turn = ++latest.current;
    update.mutate(
      { items: next },
      {
        onError: (error) =>
          toast.error(errorMessage(error, '저장하지 못했어요')),
        onSettled: () => {
          if (latest.current === turn) setSent(null);
        },
      },
    );
  };

  return (
    <div className="flex flex-col gap-6 pt-2">
      <ListGroup>
        <ListRow
          title="이름"
          trailing={
            <>
              {card.name}
              <Icon name="chevronRight" className="size-4" />
            </>
          }
          onClick={() => setNaming(true)}
        />
        <ListRow
          title="기본 명함"
          subtitle="따로 고르지 않으면 이 명함을 건네요"
          trailing={
            <Switch
              checked={card.default}
              // 기본 명함은 끌 수 없다: 다른 명함을 기본으로 정하면 바뀐다
              disabled={card.default || update.isPending}
              aria-label="기본 명함"
              onCheckedChange={(checked) => {
                if (checked)
                  update.mutate(
                    { default: true },
                    {
                      onError: (error) =>
                        toast.error(errorMessage(error, '저장하지 못했어요')),
                    },
                  );
              }}
            />
          }
        />
      </ListGroup>

      <div className="flex flex-col gap-2">
        <Text variant="caption" tone="muted" className="px-1">
          자물쇠를 연 항목이 이 명함에 담겨요. 항목을 빼면 이 명함을 받은 사람의
          화면에서도 바로 사라져요
        </Text>
        <CardFields
          fixed={{ name: profile.name, handle: profile.handle }}
          groups={groups}
          onCheckedChange={toggle}
        >
          <ListGroup title="항상 보임">
            {[
              ['닉네임', profile.name],
              ['핸들', `@${profile.handle}`],
            ].map(([label, value]) => (
              <ListRow key={label} title={label}>
                <ListRow.Body />
                <ListRow.Trailing className="min-w-0 max-w-[55%]">
                  <Text variant="body" tone="muted" truncate>
                    {value}
                  </Text>
                  <Icon name="lock" className="size-3.5 shrink-0" />
                </ListRow.Trailing>
              </ListRow>
            ))}
          </ListGroup>
          {groups.map((group, index) => (
            <CardFields.Group key={group.title} index={index} />
          ))}
        </CardFields>
        <Text variant="caption" tone="muted" className="px-1">
          프로필에 값이 있는 항목만 담을 수 있어요
        </Text>
      </div>

      {card.default ? (
        <Text variant="caption" tone="muted" className="px-1">
          기본 명함은 지울 수 없어요. 다른 명함을 기본으로 정한 뒤 지워 주세요
        </Text>
      ) : (
        <ListGroup>
          <ListRow
            title="명함 지우기"
            onClick={() => {
              remove.reset();
              setDeleting(true);
            }}
            className="justify-center"
          >
            <ListRow.Title className="text-destructive" />
          </ListRow>
        </ListGroup>
      )}

      <CardNameSheet open={naming} onOpenChange={setNaming} card={card} />
      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title={`${card.name} 지우기`}
        message={
          inUse
            ? '이 명함을 받은 사람이 있어요.\n거두고 지우면 그 사람들에게는 공개 프로필만 보여요'
            : '지운 명함은 되살릴 수 없어요'
        }
        action={inUse ? '거두고 지우기' : '지우기'}
        variant="destructive-fill"
        pending={remove.isPending}
        error={
          remove.error && !inUse
            ? errorMessage(remove.error, '지우지 못했어요. 다시 시도해 주세요')
            : undefined
        }
        onConfirm={() =>
          remove.mutate({ revoke: inUse }, { onSuccess: onDeleted })
        }
      />
    </div>
  );
}
