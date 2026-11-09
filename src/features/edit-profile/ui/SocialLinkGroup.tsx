'use client';

import { useState } from 'react';
import {
  Button,
  FieldLegend,
  FieldSet,
  Icon,
  ItemGroup,
  ListRow,
  Text,
} from '@dearby/design-system';
import {
  SOCIAL_KINDS,
  socialKindIcon,
  socialKindLabel,
  socialKindPrefix,
  useChangeGitHub,
  useSetDiscordPublic,
  useUpdateProfile,
  type MyProfile,
  type SocialKind,
} from '@/entities/profile';
import { errorMessage } from '@/shared/api';
import { canConnect, DISCORD, GITHUB } from '../model/connect';
import { withSocialPublic } from '../model/patch';
import { PublicSwitch, publicHead } from './rows';
import { SocialLinkSheet } from './SocialLinkSheet';

/** 추가 줄에 늘어놓는 아직 넣지 않은 종류의 로고 수(로고가 있는 것만, 디자인 시스템 Trailing은 줄어들지 않아 개수로 자른다) */
const MAX_ADD_LOGOS = 4;

type Item = { kind: SocialKind; value: string; public: boolean };

/** 넣은 소셜 링크와 프로필로 잇는 연락처(Instagram · 디스코드)를 종류 순서로 */
function itemsOf(profile: MyProfile): Item[] {
  return SOCIAL_KINDS.flatMap((kind): Item[] => {
    if (kind === 'instagram' || kind === 'discord') {
      const contact = profile.contacts.find((item) => item.type === kind);
      return contact
        ? [{ kind, value: contact.value, public: contact.public }]
        : [];
    }
    const link = profile.socialLinks.find((item) => item.type === kind);
    const value = kind === 'notion' ? link?.url : link?.username;
    return link && value ? [{ kind, value, public: link.public }] : [];
  });
}

/**
 * 프로필 수정의 소셜 링크 묶음(#61): 넣은 것만 줄로(로고 · 이름 · 값 | 공개 스위치 | 연필), 맨 아래 "소셜 링크 추가" 줄.
 * 연필은 그 종류의 시트를 고치기로, 추가 줄은 종류 고르기부터 연다. 연결하는 GitHub · 디스코드도 같은 줄이고 끊기는 시트 안이다.
 * 줄 자체는 누르지 않는다. 스위치 · 시트는 바로 저장되고(그 배열만 보낸다) 완료와 따로다.
 * 스위치는 저장이 끝나기 전에도 바뀐 쪽으로 보인다(같은 scope로 차례대로 보내 서로 덮지 않는다)
 */
export function SocialLinkGroup({
  profile,
  unsaved,
}: {
  profile: MyProfile;
  unsaved: boolean;
}) {
  const update = useUpdateProfile();
  const github = useChangeGitHub();
  const discord = useSetDiscordPublic();
  const [switching, setSwitching] = useState<
    Partial<Record<SocialKind, boolean>>
  >({});
  const [open, setOpen] = useState(false);
  // 닫히는 동안에도 같은 시트를 그리도록 연 대상을 따로 두고, 열 때마다 새로 그린다(앞 입력이 남지 않게)
  const [target, setTarget] = useState<{ kind: SocialKind | null; n: number }>({
    kind: null,
    n: 0,
  });
  const openSheet = (kind: SocialKind | null) => {
    setTarget((current) => ({ kind, n: current.n + 1 }));
    setOpen(true);
  };

  const items = itemsOf(profile);
  const choices = SOCIAL_KINDS.filter(
    (kind) =>
      !items.some((item) => item.kind === kind) &&
      (kind === 'github'
        ? canConnect(GITHUB)
        : kind === 'discord'
          ? canConnect(DISCORD)
          : true),
  );
  const logos = choices.flatMap((kind) => socialKindIcon(kind) ?? []);

  const setPublic = (kind: SocialKind, checked: boolean) => {
    setSwitching((current) => ({ ...current, [kind]: checked }));
    const settled = {
      onSettled: () =>
        setSwitching((current) => {
          const next = { ...current };
          delete next[kind];
          return next;
        }),
    };
    if (kind === 'github') github.mutate(checked, settled);
    else if (kind === 'discord') discord.mutate(checked, settled);
    else
      update.mutate(
        (latest) => withSocialPublic(latest, kind, checked),
        settled,
      );
  };
  const error = update.error ?? github.error ?? discord.error;

  return (
    <FieldSet className="min-w-0">
      <FieldLegend className="flex w-full justify-between">
        소셜 링크{items.length > 0 && publicHead(true)}
      </FieldLegend>
      <ItemGroup>
        {items.map(({ kind, value, public: isPublic }) => {
          const label = socialKindLabel(kind);
          return (
            <ListRow
              key={kind}
              media={
                <Icon
                  name={socialKindIcon(kind) ?? 'link'}
                  className="size-[22px]"
                />
              }
              title={label}
              // Notion은 받은 페이지 주소라 링크 줄처럼 스킴을 떼어 보인다
              subtitle={`${socialKindPrefix(kind) ?? ''}${value.replace(/^https?:\/\//i, '')}`}
              trailing={
                <>
                  <PublicSwitch
                    label={label}
                    checked={switching[kind] ?? isPublic}
                    onChange={(checked) => setPublic(kind, checked)}
                  />
                  <Button
                    type="button"
                    variant="plain"
                    size="icon-sm"
                    icon="edit"
                    aria-label={`${label} 고치기`}
                    onClick={() => openSheet(kind)}
                  />
                </>
              }
            />
          );
        })}
        {choices.length > 0 && (
          <ListRow
            add
            icon="addCircle"
            title="소셜 링크 추가"
            trailing={
              <>
                {logos.slice(0, MAX_ADD_LOGOS).map((logo) => (
                  <Icon key={logo} name={logo} className="size-[18px]" />
                ))}
                <Icon name="chevronRight" className="size-4" />
              </>
            }
            onClick={() => openSheet(null)}
          />
        )}
      </ItemGroup>
      {error && (
        <Text
          variant="caption"
          tone="destructive"
          role="alert"
          className="px-4"
        >
          {errorMessage(error, '바꾸지 못했어요. 다시 시도해 주세요')}
        </Text>
      )}
      <SocialLinkSheet
        key={target.n}
        open={open}
        onOpenChange={setOpen}
        kind={target.kind}
        profile={profile}
        choices={choices}
        unsaved={unsaved}
      />
    </FieldSet>
  );
}
