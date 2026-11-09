'use client';

import { useState, type FormEvent } from 'react';
import {
  Button,
  Field,
  FieldGroup,
  FieldLabel,
  Input,
  ItemGroup,
  Sheet,
  Text,
} from '@dearby/design-system';
import { useUpdateProfile, type MyProfile } from '@/entities/profile';
import { errorMessage } from '@/shared/api';
import { AdaptiveSheetContent, ChangeActions, ConfirmSheet } from '@/shared/ui';
import { withLink, type LinkEntry } from '../model/patch';
import { PublicRow } from './rows';

/**
 * 링크 시트(#61, 좁으면 바텀시트, 넓으면 대화상자). index가 없으면 추가, 있으면 그 링크 고치기(바꾼 게 있을 때만 변경 되돌리기 · 적용하기, 지우기는 늘).
 * 주소 · 이름(선택) · 공개. 저장은 바로 되고(링크 배열만 보낸다) 화면의 적용하기와 따로다. 저장하는 동안은 지우기를 막는다. 주소에 스킴이 없으면 https://를 붙여 보낸다
 */
export function LinkSheet({
  open,
  onOpenChange,
  index,
  profile,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  index: number | null;
  profile: MyProfile;
}) {
  // 연 때의 링크(제목 · 되돌리기 · 지우기 기준). 앞 저장으로 순서가 밀릴 수 있어 보내는 순간에는 주소로 다시 찾는다
  const [saved] = useState(index === null ? undefined : profile.links[index]);
  const [entry, setEntry] = useState<LinkEntry>(
    saved ?? { url: '', title: null, public: false },
  );
  const changed =
    !!saved &&
    (entry.url !== saved.url ||
      (entry.title ?? '') !== (saved.title ?? '') ||
      entry.public !== saved.public);
  const [confirming, setConfirming] = useState(false);
  const save = useUpdateProfile();
  const remove = useUpdateProfile();
  const close = () => onOpenChange(false);

  // 링크 배열 본문. 고치기 · 지우기에서 그 링크가 이미 없으면(다른 저장으로 지워짐) 보내지 않는다
  const body = (next: LinkEntry | null) => (latest: MyProfile) => {
    if (!saved) return withLink(latest, null, next);
    const at = latest.links.findIndex((link) => link.url === saved.url);
    return at < 0 ? null : withLink(latest, at, next);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    save.mutate(body(entry), { onSuccess: close });
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <AdaptiveSheetContent title={saved ? '링크 수정' : '링크 추가'}>
        <form onSubmit={submit} className="flex flex-col gap-4 pt-2">
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="sheet-link-url">주소</FieldLabel>
              <Input
                id="sheet-link-url"
                value={entry.url}
                onChange={(event) =>
                  setEntry({ ...entry, url: event.target.value })
                }
                placeholder="example.com"
                inputMode="url"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                autoFocus
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="sheet-link-title">이름</FieldLabel>
              <Input
                id="sheet-link-title"
                value={entry.title ?? ''}
                onChange={(event) =>
                  setEntry({ ...entry, title: event.target.value })
                }
                maxLength={30}
                placeholder="선택"
              />
            </Field>
          </FieldGroup>
          <ItemGroup>
            <PublicRow
              label="링크"
              checked={entry.public}
              onChange={(checked) => setEntry({ ...entry, public: checked })}
            />
          </ItemGroup>
          {save.error && (!saved || changed) && (
            <Text variant="caption" tone="destructive" role="alert">
              {errorMessage(
                save.error,
                '저장하지 못했어요. 다시 시도해 주세요',
              )}
            </Text>
          )}
          {/* 고치기는 바꾼 게 있을 때만 되돌리기 · 적용하기, 추가는 주소가 있을 때 누를 수 있는 추가 하나(#65) */}
          {!saved ? (
            <Button
              type="submit"
              size="lg"
              block
              disabled={!entry.url.trim() || save.isPending}
            >
              추가
            </Button>
          ) : (
            changed && (
              <ChangeActions
                pending={save.isPending}
                invalid={!entry.url.trim()}
                onRevert={() => {
                  save.reset();
                  setEntry(saved);
                }}
              />
            )
          )}
        </form>
        {saved && (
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
              링크 지우기
            </Button>
            <ConfirmSheet
              open={confirming}
              onOpenChange={setConfirming}
              title="링크 지우기"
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
                    close();
                  },
                })
              }
            />
          </>
        )}
      </AdaptiveSheetContent>
    </Sheet>
  );
}
