'use client';

import { useRef, useState } from 'react';
import {
  Avatar,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Text,
  toast,
} from '@dearby/design-system';
import { type MyProfile, useUpdateProfile } from '@/entities/profile';
import { ApiError, errorMessage } from '@/shared/api';
import { ConfirmDialog, StatusText } from '@/shared/ui';
import {
  isStorageOff,
  photoErrorMessage,
  useChangePhoto,
} from '../model/photo';

/**
 * 프로필 수정 맨 위 사진(시안 ㉗-b: 가운데 96 원, 아래 청록 글자 "사진 바꾸기"). 사진이 없으면 누르면 바로 파일 고르기,
 * 있으면 메뉴로 "새 사진 고르기" · "사진 지우기"(시안에 지우기가 없어 디자인 시스템 DropdownMenu로 가장 작게).
 * 지우기는 다른 지우기처럼 확인 대화상자(빨강 채움)로 한 번 묻는다. 고르면 바로 올려 저장하고(적용하기와 따로) 바뀐 사진은 저장 응답의 주소로 그린다.
 * 올리는 동안은 사진을 흐리게 하고 버튼을 막으며 화면 읽기에 "사진을 올리는 중"을 알린다.
 * 서버가 저장소를 꺼 두었으면(503 STORAGE_DISABLED) 그 탭에서 바꾸기를 숨기고 사진이 있으면 지우기만 남긴다
 */
export function PhotoField({ profile }: { profile: MyProfile }) {
  const input = useRef<HTMLInputElement>(null);
  const photo = useChangePhoto();
  const remove = useUpdateProfile();
  const [confirming, setConfirming] = useState(false);
  const [storedOff] = useState(isStorageOff);
  const storageOff =
    storedOff ||
    (photo.error instanceof ApiError &&
      photo.error.code === 'STORAGE_DISABLED');
  const hasPhoto = profile.imageUrl !== null;
  const busy = photo.isPending || remove.isPending;

  const pick = () => input.current?.click();
  const openRemove = () => {
    remove.reset();
    setConfirming(true);
  };

  return (
    <div className="mb-4 flex flex-col items-center gap-2.5">
      <Avatar
        aria-hidden
        size="lg"
        src={profile.imageUrl ?? undefined}
        fallback={Array.from(profile.name)[0] ?? ''}
        className="size-24 text-[38px] shadow-[0_2px_14px_rgba(20,32,31,.08)] transition-opacity duration-200 data-[busy=true]:opacity-50 dark:shadow-none motion-reduce:transition-none"
        data-busy={photo.isPending}
      />
      {/* 같은 파일을 다시 골라도 change가 나게 고른 뒤 비운다 */}
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file) photo.change(file);
        }}
      />
      {storageOff ? (
        hasPhoto && (
          <Button
            type="button"
            variant="link"
            disabled={busy}
            onClick={openRemove}
          >
            사진 지우기
          </Button>
        )
      ) : hasPhoto ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button type="button" variant="link" disabled={busy}>
              사진 바꾸기
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem onSelect={pick}>새 사진 고르기</DropdownMenuItem>
            <DropdownMenuItem
              className="text-destructive"
              onSelect={openRemove}
            >
              사진 지우기
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        <Button type="button" variant="link" disabled={busy} onClick={pick}>
          사진 바꾸기
        </Button>
      )}
      <StatusText>{photo.isPending ? '사진을 올리는 중' : null}</StatusText>
      {photo.error && (
        <div className="flex flex-wrap items-center justify-center gap-x-2">
          <Text variant="caption" tone="destructive" role="alert">
            {photoErrorMessage(photo.error)}
          </Text>
          {photo.canRetry && !storageOff && (
            <Button
              type="button"
              variant="link"
              size="auto"
              className="text-caption"
              onClick={photo.retry}
            >
              다시 시도
            </Button>
          )}
        </div>
      )}
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="사진 지우기"
        message="프로필 사진이 사라져요"
        action="지우기"
        variant="destructive-fill"
        pending={remove.isPending}
        error={
          remove.error
            ? errorMessage(remove.error, '지우지 못했어요. 다시 시도해 주세요')
            : undefined
        }
        onConfirm={() =>
          remove.mutate(
            { imageUploadId: null },
            {
              onSuccess: () => {
                setConfirming(false);
                photo.reset();
                toast('사진을 지웠어요');
              },
            },
          )
        }
      />
    </div>
  );
}
