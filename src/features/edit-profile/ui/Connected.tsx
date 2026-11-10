'use client';

import { useRef, useState, type FormEvent } from 'react';
import { Button, Icon, ItemGroup, ListRow, Text } from '@dearby/design-system';
import { useMyIdentities, useUnlinkIdentity } from '@/entities/identity';
import {
  socialKindIcon,
  socialKindLabel,
  socialKindPrefix,
  useChangeGitHub,
  useSetDiscordPublic,
  type MyProfile,
} from '@/entities/profile';
import { ApiError, errorMessage } from '@/shared/api';
import { ChangeActions, ConfirmDialog, NoticeDialog } from '@/shared/ui';
import { PublicRow } from './rows';

/** 디스코드가 유일한 로그인 수단일 때의 알림(설정 › 계정의 연결된 로그인과 같은 뜻) */
const LAST_SIGN_IN_MESSAGE =
  '디스코드가 유일한 로그인 수단이라 끊을 수 없어요. 설정 › 계정에서 다른 로그인 수단을 먼저 연결해 주세요';

/**
 * 연결한 GitHub · 디스코드: 이름 · 공개 줄(자물쇠 토글, PublicRow, 바꾸면 변경 되돌리기 · 적용하기)과 연결 끊기. 공개는 입력 종류와 달리 따로 부른다
 * (GitHub PATCH /v1/social-links/github, 디스코드 PATCH /v1/contacts/discord). GitHub 끊기는 소셜 링크만 끊는다(DELETE /v1/social-links/github).
 * 디스코드는 로그인 수단 해제와 같아서(DELETE /v1/identities/discord) 유일한 로그인 수단이면 끊지 않고 알린다:
 * 연결된 로그인을 먼저 보고, 다른 탭에서 바뀌어 서버가 409 LAST_SIGN_IN_METHOD를 주어도 같은 알림이다. 이미 끊겼으면(404) 닫는다
 */
export function Connected({
  kind,
  profile,
  onDone,
}: {
  kind: 'github' | 'discord';
  profile: MyProfile;
  onDone: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const [blocked, setBlocked] = useState(false);
  // 알림은 확인 대화상자가 닫히면서 열리기도 해(409) 닫히면 초점을 이 버튼으로 돌린다
  const disconnectRef = useRef<HTMLButtonElement>(null);
  const github = useChangeGitHub();
  const unlink = useUnlinkIdentity();
  const githubPublic = useChangeGitHub();
  const discordPublic = useSetDiscordPublic();
  const { data: identities } = useMyIdentities();
  const label = socialKindLabel(kind);
  const saved =
    kind === 'github'
      ? profile.socialLinks.find((link) => link.type === kind)
      : profile.contacts.find((contact) => contact.type === kind);
  const name =
    saved && 'username' in saved
      ? `${socialKindPrefix(kind)}${saved.username ?? ''}`
      : (saved?.value ?? '');
  // 저장된 공개 여부(되돌리기 기준)
  const [savedPublic] = useState(saved?.public ?? false);
  const [isPublic, setPublic] = useState(savedPublic);
  // 훅은 조건으로 부를 수 없어 둘 다 부르고 이 종류의 것만 쓴다
  const publicSave = kind === 'github' ? githubPublic : discordPublic;
  const pending = github.isPending || unlink.isPending;
  // 유일한 로그인 수단(409)은 알림으로, 이미 끊김(404)은 닫기로 처리하니 확인 대화상자에 적지 않는다
  const unlinkError =
    unlink.error && !isLast(unlink.error) && !isGone(unlink.error)
      ? unlink.error
      : null;
  const error = github.error ?? unlinkError;

  const finish = () => {
    setConfirming(false);
    onDone();
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    publicSave.mutate(isPublic, { onSuccess: onDone });
  };
  // 되돌리면 눌렀던 버튼이 사라지므로 바꾼 요소인 자물쇠 토글로 초점을 옮긴다(휴지통이 없는 시트)
  const toggleRef = useRef<HTMLButtonElement>(null);
  const revert = () => {
    toggleRef.current?.focus();
    publicSave.reset();
    setPublic(savedPublic);
  };
  const disconnect = () => {
    if (kind === 'github') return github.mutate(null, { onSuccess: finish });
    unlink.mutate('discord', {
      onSuccess: finish,
      onError: (e) => {
        if (isLast(e)) {
          setConfirming(false);
          setBlocked(true);
        } else if (isGone(e)) finish();
      },
    });
  };

  return (
    <div className="flex flex-col gap-4 pt-2">
      <form onSubmit={submit} className="flex flex-col gap-4">
        <ItemGroup>
          <ListRow
            media={
              <Icon
                name={socialKindIcon(kind)}
                label={label}
                className="size-[22px]"
              />
            }
            title={name}
          />
          <PublicRow
            label={label}
            checked={isPublic}
            onChange={setPublic}
            toggleRef={toggleRef}
          />
        </ItemGroup>
        {publicSave.error && isPublic !== savedPublic && (
          <Text variant="caption" tone="destructive" role="alert">
            {errorMessage(
              publicSave.error,
              '저장하지 못했어요. 다시 시도해 주세요',
            )}
          </Text>
        )}
        <ChangeActions
          changed={isPublic !== savedPublic}
          pending={publicSave.isPending}
          onRevert={revert}
        />
      </form>
      <Button
        ref={disconnectRef}
        type="button"
        variant="destructive"
        block
        onClick={() =>
          kind === 'discord' &&
          identities?.length === 1 &&
          identities[0].provider === 'discord'
            ? setBlocked(true)
            : setConfirming(true)
        }
      >
        연결 끊기
      </Button>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={`${label} 연결 끊기`}
        message={
          kind === 'github'
            ? '프로필에서 GitHub가 빠져요. 다시 연결할 수 있어요'
            : '디스코드로 로그인할 수 없게 되고 프로필에서도 빠져요. 다시 연결할 수 있어요'
        }
        action="끊기"
        variant="destructive-fill"
        pending={pending}
        error={
          error
            ? errorMessage(error, '끊지 못했어요. 다시 시도해 주세요')
            : undefined
        }
        onConfirm={disconnect}
      />
      <NoticeDialog
        open={blocked}
        onOpenChange={setBlocked}
        title="디스코드 연결을 끊을 수 없어요"
        message={LAST_SIGN_IN_MESSAGE}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          disconnectRef.current?.focus();
        }}
      />
    </div>
  );
}

const isLast = (error: unknown) =>
  error instanceof ApiError && error.code === 'LAST_SIGN_IN_METHOD';
const isGone = (error: unknown) =>
  error instanceof ApiError && error.status === 404;
