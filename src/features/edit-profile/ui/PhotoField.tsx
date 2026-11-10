'use client';

import { useEffect, useRef, useState } from 'react';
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
import { errorMessage } from '@/shared/api';
import { ConfirmDialog, StatusText } from '@/shared/ui';
import { photoErrorMessage, useChangePhoto } from '../model/photo';

/**
 * 프로필 수정 맨 위 사진(시안 ㉗-b: 가운데 96 원, 아래 청록 글자 "사진 바꾸기"). 사진이 없으면 누르면 바로 파일 고르기,
 * 있으면 메뉴로 "새 사진 고르기" · "사진 지우기"(시안에 지우기가 없어 디자인 시스템 DropdownMenu로 가장 작게).
 * 지우기는 다른 지우기처럼 확인 대화상자(빨강 채움)로 한 번 묻는다. 고르면 바로 올려 저장하고(적용하기와 따로) 바뀐 사진은 저장 응답의 주소로 그린다.
 * 올리는 동안은 사진을 흐리게 하고 버튼을 막으며 화면 읽기에 "사진을 올리는 중"을 알린다.
 * 서버가 저장소를 꺼 두었으면(503 STORAGE_DISABLED) 그 탭에서 바꾸기를 숨기고 사진이 있으면 지우기만 남긴다.
 * 올리기 · 지우기가 끝나면 사진이 생기고 없어지며 버튼이 새로 그려지므로, 초점을 잃었으면(막힌 버튼 · 메뉴에서 연 대화상자) 지금 버튼으로 돌린다
 */
export function PhotoField({ profile }: { profile: MyProfile }) {
  const input = useRef<HTMLInputElement>(null);
  const photo = useChangePhoto();
  const remove = useUpdateProfile();
  const [confirming, setConfirming] = useState(false);
  const { storageOff } = photo;
  const trigger = useRef<HTMLButtonElement>(null);
  const hasPhoto = profile.imageUrl !== null;
  const busy = photo.isPending || remove.isPending;

  // 올리는 동안 버튼이 막혀 초점이 문서로 떨어진다. 끝나면(성공 · 실패) 그때만 돌린다
  const uploading = useRef(false);
  useEffect(() => {
    if (photo.isPending) uploading.current = true;
    else if (uploading.current) {
      uploading.current = false;
      if (document.activeElement === document.body) trigger.current?.focus();
    }
  }, [photo.isPending]);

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
            ref={trigger}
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
            <Button ref={trigger} type="button" variant="link" disabled={busy}>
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
        <Button
          ref={trigger}
          type="button"
          variant="link"
          disabled={busy}
          onClick={pick}
        >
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
        // 메뉴 항목에서 열어 연 요소가 없다. 지운 뒤에는 "사진 바꾸기"가 새로 그려진다
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          trigger.current?.focus();
        }}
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
