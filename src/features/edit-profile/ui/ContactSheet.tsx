'use client';

import { useState, type ComponentProps } from 'react';
import { Sheet } from '@dearby/design-system';
import {
  CONTACT_ICONS,
  contactLabel,
  kindGroupLabel,
  socialKindIcon,
  socialKindPrefix,
  socialKindsIn,
  type MyProfile,
  type SocialKindIn,
} from '@/entities/profile';
import { AdaptiveSheetContent } from '@/shared/ui';
import { useBackFocus } from '../lib/back-focus';
import { withContacts, type EnteredContact } from '../model/patch';
import { Connected } from './Connected';
import { EntryForm } from './EntryForm';
import { KindChoice } from './KindChoice';

/** 값을 입력하는 줄 종류(이메일 · 전화). 아이콘은 프로필 연락처 목록과 같다 */
type RowKind = keyof typeof CONTACT_ICONS;

/**
 * 연락처 묶음이 맡는 종류와 그 순서(#97): 이메일 · 전화, 그 뒤에 종류 → 묶음 표(entities/profile)에서 연락처인 로고 종류(연결하는 디스코드, 입력하는 LINE · WhatsApp).
 * Instagram은 API에서는 연락처지만 SNS 묶음이다
 */
export type ContactKind = RowKind | SocialKindIn<'contact'>;
export const CONTACT_KINDS: ContactKind[] = [
  ...(Object.keys(CONTACT_ICONS) as RowKind[]),
  ...socialKindsIn('contact'),
];

/** 종류의 아이콘: 이메일 · 전화는 줄 아이콘, 나머지는 서비스 로고 */
const isRowKind = (kind: ContactKind): kind is RowKind =>
  Object.hasOwn(CONTACT_ICONS, kind);
export const contactKindIcon = (kind: ContactKind) =>
  isRowKind(kind) ? CONTACT_ICONS[kind] : socialKindIcon(kind);

/** 종류마다 입력 칸(휴대전화 키보드 · 자동 완성을 종류에 맞춘다). LINE ID는 서버가 소문자로 바꿔 저장하니 첫 글자 대문자 자동 변환만 끈다 */
const CONTACT_INPUTS: Record<
  Extract<ContactKind, EnteredContact>,
  ComponentProps<typeof EntryForm>['input']
> = {
  email: { type: 'email', autoComplete: 'email', placeholder: '이메일 주소' },
  phone: { type: 'tel', autoComplete: 'tel', placeholder: '전화번호' },
  line: {
    autoComplete: 'off',
    autoCapitalize: 'none',
    spellCheck: false,
    placeholder: 'LINE ID',
  },
  whatsapp: {
    inputMode: 'tel',
    autoComplete: 'off',
    placeholder: '+82 10 1234 5678',
  },
};

/**
 * 연락처 시트(#69, 좁으면 바텀시트, 넓으면 대화상자). kind가 없으면 추가: 아직 넣지 않은 종류(choices)를 고르고 값 · 공개 → 추가,
 * 디스코드는 연결 흐름(저장하지 않은 입력이 있으면 한 번 묻는다). kind가 있으면 그 종류 고치기(디스코드는 공개와 연결 끊기만).
 * 입력 · 버튼은 SNS 시트와 같은 EntryForm이고, 저장은 연락처 배열만 보내 바로 된다(화면의 적용하기와 따로)
 */
export function ContactSheet({
  open,
  onOpenChange,
  kind,
  profile,
  choices,
  unsaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  kind: ContactKind | null;
  profile: MyProfile;
  /** 추가에서 고를 수 있는 종류(아직 넣지 않았고 넣을 수 있는 것) */
  choices: ContactKind[];
  unsaved: boolean;
}) {
  const [chosen, setChosen] = useState(kind);
  const { listRef, markBack } = useBackFocus(chosen === null);
  const label = chosen && contactLabel(chosen);
  const saved = chosen && profile.contacts.find((item) => item.type === chosen);
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <AdaptiveSheetContent
        title={
          kind
            ? `${label} 수정`
            : chosen
              ? `${label} 추가`
              : `${kindGroupLabel('contact')} 추가`
        }
      >
        {!chosen ? (
          <KindChoice
            listRef={listRef}
            choices={choices}
            icon={contactKindIcon}
            label={contactLabel}
            unsaved={unsaved}
            onChoose={setChosen}
          />
        ) : chosen === 'discord' ? (
          <Connected
            kind={chosen}
            profile={profile}
            onDone={() => onOpenChange(false)}
          />
        ) : (
          <EntryForm
            id={`sheet-${chosen}`}
            label={contactLabel(chosen)}
            prefix={isRowKind(chosen) ? undefined : socialKindPrefix(chosen)}
            hidePrefix={chosen === 'line'}
            saved={{
              value: saved?.value ?? '',
              public: saved?.public ?? false,
            }}
            editing={kind !== null}
            body={(next) => (latest) => withContacts(latest, chosen, next)}
            input={CONTACT_INPUTS[chosen]}
            back={
              kind
                ? undefined
                : {
                    label: '다른 연락처 고르기',
                    onClick: () => {
                      markBack();
                      setChosen(null);
                    },
                  }
            }
            onDone={() => onOpenChange(false)}
          />
        )}
      </AdaptiveSheetContent>
    </Sheet>
  );
}
