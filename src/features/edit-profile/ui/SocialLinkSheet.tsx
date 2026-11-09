'use client';

import { useRef, useState, type FormEvent } from 'react';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  FieldGroup,
  Icon,
  ItemGroup,
  ListRow,
  Sheet,
  Text,
} from '@dearby/design-system';
import { useMyIdentities, useUnlinkIdentity } from '@/entities/identity';
import {
  socialKindIcon,
  socialKindLabel,
  socialKindPrefix,
  useChangeGitHub,
  useSetDiscordPublic,
  useUpdateProfile,
  type MyProfile,
  type SocialKind,
} from '@/entities/profile';
import { ApiError, errorMessage } from '@/shared/api';
import { AdaptiveSheetContent, ChangeActions, ConfirmSheet } from '@/shared/ui';
import { DISCORD, GITHUB, startConnect } from '../model/connect';
import {
  withContacts,
  withSocialLinks,
  type EnteredSocialLink,
  type Entry,
} from '../model/patch';
import { EntryRow, PublicRow } from './rows';

/** 디스코드가 유일한 로그인 수단일 때의 알림(설정 › 계정의 연결된 로그인과 같은 뜻) */
const LAST_SIGN_IN_MESSAGE =
  '디스코드가 유일한 로그인 수단이라 끊을 수 없어요. 설정 › 계정에서 다른 로그인 수단을 먼저 연결해 주세요';

/**
 * 소셜 링크 시트(#61, 좁으면 바텀시트, 넓으면 대화상자). kind가 없으면 추가: 아직 넣지 않은 종류(choices)를 고르고,
 * 입력 종류는 사용자 이름(주소 앞부분 표시, 주소를 붙여 넣으면 이름만 남긴다) · 공개 → 추가, GitHub · 디스코드는 연결 흐름(저장하지 않은 입력이 있으면 한 번 묻는다).
 * kind가 있으면 그 종류 고치기: 값 · 공개를 바꾸면 변경 되돌리기 · 적용하기(#65), 입력 종류는 지우기, GitHub · 디스코드는 공개와 연결 끊기만.
 * 공개 여부도 줄이 아니라 이 시트에서 바꾼다(#61 사용자 결정). 저장은 바로 되고(그 배열만 보낸다) 화면의 적용하기와 따로다
 */
export function SocialLinkSheet({
  open,
  onOpenChange,
  kind,
  profile,
  choices,
  unsaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  kind: SocialKind | null;
  profile: MyProfile;
  /** 추가에서 고를 수 있는 종류(아직 넣지 않았고 넣을 수 있는 것) */
  choices: SocialKind[];
  unsaved: boolean;
}) {
  const [chosen, setChosen] = useState(kind);
  const close = () => onOpenChange(false);
  const label = chosen && socialKindLabel(chosen);
  const title = kind
    ? `${label} 수정`
    : chosen
      ? `${label} 추가`
      : '소셜 링크 추가';
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <AdaptiveSheetContent title={title}>
        {!chosen ? (
          <KindChoice
            choices={choices}
            unsaved={unsaved}
            onChoose={setChosen}
          />
        ) : chosen === 'github' || chosen === 'discord' ? (
          <Connected kind={chosen} profile={profile} onDone={close} />
        ) : (
          <EntryForm
            kind={chosen}
            profile={profile}
            editing={kind !== null}
            onDone={close}
            onBack={kind ? undefined : () => setChosen(null)}
          />
        )}
      </AdaptiveSheetContent>
    </Sheet>
  );
}

/** 추가에서 종류 고르기: 로고 · 이름 줄. 연결 종류를 고르면 그 서비스 화면으로 떠난다 */
function KindChoice({
  choices,
  unsaved,
  onChoose,
}: {
  choices: SocialKind[];
  unsaved: boolean;
  onChoose: (kind: SocialKind) => void;
}) {
  // 묻는 시트가 닫히는 동안에도 제목이 남게 고른 종류와 열림을 따로 둔다
  const [leaving, setLeaving] = useState<'github' | 'discord'>('github');
  const [asking, setAsking] = useState(false);
  const connect = (kind: 'github' | 'discord') =>
    void startConnect(kind === 'github' ? GITHUB : DISCORD);
  return (
    <div className="min-h-0 overflow-y-auto pt-2">
      <ItemGroup>
        {choices.map((kind) => {
          const linked = kind === 'github' || kind === 'discord';
          return (
            <ListRow
              key={kind}
              media={
                <Icon name={socialKindIcon(kind)} className="size-[22px]" />
              }
              title={socialKindLabel(kind)}
              trailing={
                <>
                  {linked && '연결'}
                  <Icon name="chevronRight" className="size-4" />
                </>
              }
              onClick={() => {
                if (!linked) return onChoose(kind);
                if (!unsaved) return connect(kind);
                setLeaving(kind);
                setAsking(true);
              }}
            />
          );
        })}
      </ItemGroup>
      <ConfirmSheet
        open={asking}
        onOpenChange={setAsking}
        title={`${socialKindLabel(leaving)} 연결`}
        message="저장하지 않은 내용이 사라져요"
        action="저장하지 않고 연결"
        variant="destructive"
        onConfirm={() => connect(leaving)}
      />
    </div>
  );
}

/** 입력 종류(사용자 이름 · Notion 페이지 주소): 값 · 공개. 추가는 추가 하나, 고치기는 바꾼 게 있을 때 변경 되돌리기 · 적용하기와 늘 지우기 */
function EntryForm({
  kind,
  profile,
  editing,
  onDone,
  onBack,
}: {
  kind: EnteredSocialLink | 'instagram';
  profile: MyProfile;
  editing: boolean;
  onDone: () => void;
  onBack?: () => void;
}) {
  // 저장된 값(고치기의 되돌리기 기준). 추가면 빈 값이다
  const [saved] = useState<Entry>(() => {
    if (kind === 'instagram') {
      const contact = profile.contacts.find((item) => item.type === kind);
      return { value: contact?.value ?? '', public: contact?.public ?? false };
    }
    const link = profile.socialLinks.find((item) => item.type === kind);
    const value = kind === 'notion' ? link?.url : link?.username;
    return { value: value ?? '', public: link?.public ?? false };
  });
  const [entry, setEntry] = useState(saved);
  const changed = entry.value !== saved.value || entry.public !== saved.public;
  const [confirming, setConfirming] = useState(false);
  const save = useUpdateProfile();
  const remove = useUpdateProfile();
  const label = socialKindLabel(kind);
  const prefix = socialKindPrefix(kind);

  // 그 종류만 바꾼 배열 본문(Instagram은 연락처, 나머지는 소셜 링크). null이면 뺀다
  const body = (next: Entry | null) => (latest: MyProfile) =>
    kind === 'instagram'
      ? withContacts(latest, { instagram: next })
      : withSocialLinks(latest, { [kind]: next });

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
          <EntryRow
            id={`sheet-${kind}`}
            label={label}
            prefix={prefix}
            entry={entry}
            onChange={setEntry}
            placeholder={prefix ? '사용자 이름' : '페이지 주소'}
            inputMode={prefix ? undefined : 'url'}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            autoFocus
            withPublic={false}
          />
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
        {/* 고치기는 바꾼 게 있을 때만 되돌리기 · 적용하기, 추가는 값이 있을 때 누를 수 있는 추가 하나(#65) */}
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
          다른 서비스 고르기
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

/**
 * 연결한 GitHub · 디스코드: 이름 · 공개 스위치(바꾸면 변경 되돌리기 · 적용하기)와 연결 끊기. 공개는 입력 종류와 달리 따로 부른다
 * (GitHub PATCH /v1/social-links/github, 디스코드 PATCH /v1/contacts/discord). GitHub 끊기는 소셜 링크만 끊는다(DELETE /v1/social-links/github).
 * 디스코드는 로그인 수단 해제와 같아서(DELETE /v1/identities/discord) 유일한 로그인 수단이면 끊지 않고 알린다:
 * 연결된 로그인을 먼저 보고, 다른 탭에서 바뀌어 서버가 409 LAST_SIGN_IN_METHOD를 주어도 같은 알림이다. 이미 끊겼으면(404) 닫는다
 */
function Connected({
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
  // 알림은 Trigger 없이 열려 닫히면 초점을 이 버튼으로 돌린다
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
  // 유일한 로그인 수단(409)은 알림으로, 이미 끊김(404)은 닫기로 처리하니 시트에 적지 않는다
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
  const revert = () => {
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
          <PublicRow label={label} checked={isPublic} onChange={setPublic} />
        </ItemGroup>
        {publicSave.error && isPublic !== savedPublic && (
          <Text variant="caption" tone="destructive" role="alert">
            {errorMessage(
              publicSave.error,
              '저장하지 못했어요. 다시 시도해 주세요',
            )}
          </Text>
        )}
        {isPublic !== savedPublic && (
          <ChangeActions pending={publicSave.isPending} onRevert={revert} />
        )}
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
      <ConfirmSheet
        open={confirming}
        onOpenChange={setConfirming}
        title={`${label} 연결 끊기`}
        message={
          kind === 'github'
            ? '프로필에서 GitHub가 빠져요. 다시 연결할 수 있어요'
            : '디스코드로 로그인할 수 없게 되고 프로필에서도 빠져요. 다시 연결할 수 있어요'
        }
        action="끊기"
        variant="destructive"
        pending={pending}
        error={
          error
            ? errorMessage(error, '끊지 못했어요. 다시 시도해 주세요')
            : undefined
        }
        onConfirm={disconnect}
      />
      <Dialog open={blocked} onOpenChange={setBlocked}>
        {/* 작은 알림이라 디자인 시스템 DialogHeader(닫기 자리를 비움) · DialogFooter(큰 대화상자 아래에 떠 있음) 대신 한 열에 둔다 */}
        <DialogContent
          showClose={false}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            disconnectRef.current?.focus();
          }}
          className="w-[320px] max-w-[calc(100vw-32px)] gap-2 rounded-[24px] px-6 pb-6 pt-5"
        >
          <DialogTitle>디스코드 연결을 끊을 수 없어요</DialogTitle>
          <DialogDescription className="text-body">
            {LAST_SIGN_IN_MESSAGE}
          </DialogDescription>
          <Button
            type="button"
            size="lg"
            block
            className="mt-3"
            onClick={() => setBlocked(false)}
          >
            확인
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}

const isLast = (error: unknown) =>
  error instanceof ApiError && error.code === 'LAST_SIGN_IN_METHOD';
const isGone = (error: unknown) =>
  error instanceof ApiError && error.status === 404;
