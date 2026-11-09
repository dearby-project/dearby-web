'use client';

import { useState, type ComponentProps, type FormEvent } from 'react';
import {
  Button,
  FieldGroup,
  FieldLabel,
  Input,
  ItemGroup,
  Text,
} from '@dearby/design-system';
import {
  usernameFromUrl,
  useUpdateProfile,
  type MyProfile,
  type ProfilePatch,
} from '@/entities/profile';
import { errorMessage } from '@/shared/api';
import { ChangeActions, ConfirmSheet } from '@/shared/ui';
import type { Entry } from '../model/patch';
import { PublicRow, Row } from './rows';

/**
 * 값 한 칸을 넣는 시트 내용(소셜 링크 · 연락처 시트가 함께 쓴다, #61 · #69): 값 · "공개" 줄. 추가는 값이 있을 때 누를 수 있는 추가 하나,
 * 고치기는 바꾼 게 있을 때만 변경 되돌리기 · 적용하기(#65)와 늘 지우기(앱 시트로 한 번 묻는다). 저장은 body가 만든 배열 하나만 보내고 바로 된다.
 * 주소 앞부분(prefix)이 있는 칸에 그 서비스의 프로필 주소를 통째로 붙여 넣으면 사용자 이름만 남긴다
 */
export function EntryForm({
  id,
  label,
  prefix,
  saved: savedNow,
  editing,
  body,
  input,
  backLabel,
  onDone,
  onBack,
}: {
  id: string;
  label: string;
  prefix?: string;
  /** 저장된 값(고치기의 되돌리기 기준). 추가면 빈 값이다. 연 때의 값으로 고정한다 */
  saved: Entry;
  editing: boolean;
  /** 이 항목만 바꾼 배열 본문. null이면 뺀다 */
  body: (next: Entry | null) => (latest: MyProfile) => ProfilePatch;
  /** 입력 칸의 종류 · 자동 완성 · 안내 글자 */
  input: Omit<ComponentProps<typeof Input>, 'id' | 'value' | 'onChange'>;
  /** 추가에서 종류 고르기로 돌아가는 버튼 글자 */
  backLabel: string;
  onDone: () => void;
  onBack?: () => void;
}) {
  const [saved] = useState(savedNow);
  const [entry, setEntry] = useState(saved);
  const changed = entry.value !== saved.value || entry.public !== saved.public;
  const [confirming, setConfirming] = useState(false);
  const save = useUpdateProfile();
  const remove = useUpdateProfile();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    // 입력 칸이 하나라 바꾼 게 없어도 Enter가 폼을 보낸다
    if (editing && !changed) return;
    save.mutate(body(entry), { onSuccess: onDone });
  };

  return (
    <>
      <form onSubmit={submit} className="flex flex-col gap-4 pt-2">
        <FieldGroup>
          <Row>
            <FieldLabel htmlFor={id}>{label}</FieldLabel>
            <div className="flex min-w-0 items-baseline">
              {prefix && (
                <Text variant="bodyLarge" tone="muted" className="shrink-0">
                  {prefix}
                </Text>
              )}
              <Input
                id={id}
                value={entry.value}
                onChange={({ target: { value } }) =>
                  setEntry({
                    ...entry,
                    value: prefix ? usernameFromUrl(value, prefix) : value,
                  })
                }
                autoFocus
                {...input}
              />
            </div>
          </Row>
        </FieldGroup>
        <ItemGroup>
          <PublicRow
            label={label}
            checked={entry.public}
            onChange={(checked) => setEntry({ ...entry, public: checked })}
          />
        </ItemGroup>
        {save.error && (!editing || changed) && (
          <Text variant="caption" tone="destructive" role="alert">
            {errorMessage(save.error, '저장하지 못했어요. 다시 시도해 주세요')}
          </Text>
        )}
        {!editing ? (
          <Button
            type="submit"
            size="lg"
            block
            disabled={!entry.value.trim() || save.isPending}
          >
            추가
          </Button>
        ) : (
          changed && (
            <ChangeActions
              pending={save.isPending}
              invalid={!entry.value.trim()}
              onRevert={() => {
                save.reset();
                setEntry(saved);
              }}
            />
          )
        )}
      </form>
      {onBack && (
        <Button
          type="button"
          variant="ghost"
          block
          className="mt-3"
          onClick={onBack}
        >
          {backLabel}
        </Button>
      )}
      {editing && (
        <>
          <Button
            type="button"
            variant="destructive"
            block
            className="mt-5"
            disabled={save.isPending}
            onClick={() => {
              remove.reset();
              setConfirming(true);
            }}
          >
            {label} 지우기
          </Button>
          <ConfirmSheet
            open={confirming}
            onOpenChange={setConfirming}
            title={`${label} 지우기`}
            message="프로필에서 빠져요. 다시 넣을 수 있어요"
            action="지우기"
            variant="destructive"
            pending={remove.isPending}
            error={
              remove.error
                ? errorMessage(
                    remove.error,
                    '지우지 못했어요. 다시 시도해 주세요',
                  )
                : undefined
            }
            onConfirm={() =>
              remove.mutate(body(null), {
                onSuccess: () => {
                  setConfirming(false);
                  onDone();
                },
              })
            }
          />
        </>
      )}
    </>
  );
}
