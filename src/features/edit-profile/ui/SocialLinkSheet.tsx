'use client';

import { useState } from 'react';
import { Sheet } from '@dearby/design-system';
import {
  kindGroupLabel,
  socialKindIcon,
  socialKindLabel,
  socialKindPrefix,
  type MyProfile,
  type SocialKindIn,
} from '@/entities/profile';
import { AdaptiveSheetContent } from '@/shared/ui';
import { useBackFocus } from '../lib/back-focus';
import {
  withContacts,
  withSocialLinks,
  type EnteredSocialLink,
  type Entry,
} from '../model/patch';
import { Connected } from './Connected';
import { EntryForm } from './EntryForm';
import { KindChoice } from './KindChoice';

/** SNS 묶음이 맡는 종류(entities/profile의 종류 → 묶음 표) */
export type SnsKind = SocialKindIn<'sns'>;

/**
 * SNS 시트(#61 · #97, 좁으면 바텀시트, 넓으면 대화상자). kind가 없으면 추가: 아직 넣지 않은 종류(choices)를 고르고,
 * 입력 종류는 사용자 이름(주소 앞부분 표시, 주소를 붙여 넣으면 이름만 남긴다) · 공개 → 추가, GitHub는 연결 흐름(저장하지 않은 입력이 있으면 한 번 묻는다).
 * kind가 있으면 그 종류 고치기: 값 · 공개를 바꾸면 변경 되돌리기 · 적용하기(#65), 입력 종류는 지우기, GitHub는 공개와 연결 끊기만.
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
  kind: SnsKind | null;
  profile: MyProfile;
  /** 추가에서 고를 수 있는 종류(아직 넣지 않았고 넣을 수 있는 것) */
  choices: SnsKind[];
  unsaved: boolean;
}) {
  const [chosen, setChosen] = useState(kind);
  const { listRef, markBack } = useBackFocus(chosen === null);
  const close = () => onOpenChange(false);
  const label = chosen && socialKindLabel(chosen);
  const title = kind
    ? `${label} 수정`
    : chosen
      ? `${label} 추가`
      : `${kindGroupLabel('sns')} 추가`;
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <AdaptiveSheetContent title={title}>
        {!chosen ? (
          <KindChoice
            listRef={listRef}
            choices={choices}
            icon={socialKindIcon}
            label={socialKindLabel}
            unsaved={unsaved}
            onChoose={setChosen}
          />
        ) : chosen === 'github' ? (
          <Connected kind={chosen} profile={profile} onDone={close} />
        ) : (
          <EntryForm
            id={`sheet-${chosen}`}
            label={socialKindLabel(chosen)}
            prefix={socialKindPrefix(chosen)}
            saved={savedEntry(profile, chosen)}
            editing={kind !== null}
            // Instagram은 API에서 연락처라 연락처 배열로, 나머지는 소셜 링크 배열로 보낸다
            body={(next) => (latest) =>
              chosen === 'instagram'
                ? withContacts(latest, 'instagram', next)
                : withSocialLinks(latest, chosen, next)
            }
            input={{
              placeholder: socialKindPrefix(chosen)
                ? '사용자 이름'
                : '페이지 주소',
              inputMode: socialKindPrefix(chosen) ? undefined : 'url',
              autoComplete: 'off',
              autoCapitalize: 'none',
              spellCheck: false,
            }}
            back={
              kind
                ? undefined
                : {
                    label: '다른 서비스 고르기',
                    onClick: () => {
                      markBack();
                      setChosen(null);
                    },
                  }
            }
            onDone={close}
          />
        )}
      </AdaptiveSheetContent>
    </Sheet>
  );
}

/** 입력 종류(사용자 이름 · Notion 페이지 주소 · Instagram)의 저장된 값. 넣지 않았으면 빈 값 */
function savedEntry(
  profile: MyProfile,
  kind: EnteredSocialLink | 'instagram',
): Entry {
  if (kind === 'instagram') {
    const contact = profile.contacts.find((item) => item.type === kind);
    return { value: contact?.value ?? '', public: contact?.public ?? false };
  }
  const link = profile.socialLinks.find((item) => item.type === kind);
  const value = kind === 'notion' ? link?.url : link?.username;
  return { value: value ?? '', public: link?.public ?? false };
}
