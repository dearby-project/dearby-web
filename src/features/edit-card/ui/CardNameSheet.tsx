'use client';

import { useState, type FormEvent } from 'react';
import {
  Button,
  Field,
  FieldGroup,
  FieldLabel,
  Input,
  Sheet,
  Text,
} from '@dearby/design-system';
import { useCreateCard, useUpdateCard, type Card } from '@/entities/card';
import { ApiError, errorMessage } from '@/shared/api';
import { AdaptiveSheetContent } from '@/shared/ui';

/**
 * 명함 이름 시트(핸들 바꾸기 시트와 같은 짜임): card가 있으면 이름 바꾸기(PATCH), 없으면 새 명함 만들기(POST, 빈 명함).
 * 이름은 1~30자 한 줄이고 본인만 본다. 같은 이름을 여러 장에 쓸 수 있다. 되면 onDone에 그 명함을 넘기고 닫는다
 */
export function CardNameSheet({
  open,
  onOpenChange,
  card,
  onDone,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  card?: Card;
  onDone?: (card: Card) => void;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <AdaptiveSheetContent title={card ? '명함 이름' : '새 명함'}>
        {/* 닫으면 내용이 사라져 다시 열 때 지금 이름부터 시작한다 */}
        {card ? (
          <RenameForm
            card={card}
            onDone={(saved) => {
              onOpenChange(false);
              onDone?.(saved);
            }}
          />
        ) : (
          <CreateForm
            onDone={(saved) => {
              onOpenChange(false);
              onDone?.(saved);
            }}
          />
        )}
      </AdaptiveSheetContent>
    </Sheet>
  );
}

function RenameForm({
  card,
  onDone,
}: {
  card: Card;
  onDone: (card: Card) => void;
}) {
  const update = useUpdateCard(card.id);
  return (
    <NameForm
      initial={card.name}
      action="변경"
      pending={update.isPending}
      error={update.error}
      onSubmit={(name) => update.mutate({ name }, { onSuccess: onDone })}
    />
  );
}

function CreateForm({ onDone }: { onDone: (card: Card) => void }) {
  const create = useCreateCard();
  return (
    <NameForm
      initial=""
      action="만들기"
      pending={create.isPending}
      error={create.error}
      onSubmit={(name) => create.mutate({ name }, { onSuccess: onDone })}
    />
  );
}

function NameForm({
  initial,
  action,
  pending,
  error,
  onSubmit,
}: {
  initial: string;
  action: string;
  pending: boolean;
  error: Error | null;
  onSubmit: (name: string) => void;
}) {
  const [name, setName] = useState(initial);
  const trimmed = name.trim();
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (trimmed) onSubmit(trimmed);
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-4 pt-2">
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="card-name">이름 *</FieldLabel>
          <Input
            id="card-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={30}
            placeholder="업무용, 친구용"
            autoComplete="off"
            required
          />
        </Field>
      </FieldGroup>
      <Text variant="caption" tone="muted" className="px-1">
        명함의 이름은 나만 볼 수 있어요
      </Text>
      {error && (
        <Text variant="caption" tone="destructive" role="alert">
          {error instanceof ApiError && error.code === 'CARD_LIMIT_REACHED'
            ? '명함은 5장까지 만들 수 있어요'
            : errorMessage(error, '저장하지 못했어요. 다시 시도해 주세요')}
        </Text>
      )}
      <Button
        type="submit"
        size="lg"
        block
        disabled={!trimmed || trimmed === initial || pending}
      >
        {action}
      </Button>
    </form>
  );
}
