'use client';

import { useState, type ComponentProps } from 'react';
import { Sheet, toast } from '@dearby/design-system';
import {
  CONTACT_ICONS,
  contactLabel,
  kindGroupLabel,
  phoneDisplay,
  samePhone,
  socialKindIcon,
  socialKindPrefix,
  socialKindsIn,
  type MyProfile,
  type SocialKindIn,
} from '@/entities/profile';
import { AdaptiveSheetContent } from '@/shared/ui';
import { useBackFocus } from '../lib/back-focus';
import { VERIFY_RULES } from '../lib/verify-rules';
import { withContacts, type EnteredContact } from '../model/patch';
import type { useContactVerification } from '../model/use-contact-verification';
import { Connected } from './Connected';
import { EmailSent } from './EmailSent';
import { EntryForm } from './EntryForm';
import { PhoneCode } from './PhoneCode';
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
  phone: { type: 'tel', autoComplete: 'tel', placeholder: '010-1234-5678' },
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
 * 입력 · 버튼은 SNS 시트와 같은 EntryForm이고, 저장은 연락처 배열만 보내 바로 된다(화면의 적용하기와 따로).
 * 이메일 · 전화는 서버가 고치기로 다른 값을 받지 않는다: 값이 저장된 값과 다르면 Firebase 인증을 시작하고 같은 시트가
 * 이메일은 "메일을 보냈어요"(EmailSent), 전화는 코드 입력(PhoneCode)으로 바뀐다. 진행 상태는 연락처 묶음이 들고 있어(verification)
 * 시트를 닫았다 열어도 이어진다. 같은 값의 공개 여부 바꾸기 · 지우기는 고치기다
 */
export function ContactSheet({
  open,
  onOpenChange,
  kind,
  profile,
  choices,
  unsaved,
  verification,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  kind: ContactKind | null;
  profile: MyProfile;
  /** 추가에서 고를 수 있는 종류(아직 넣지 않았고 넣을 수 있는 것) */
  choices: ContactKind[];
  unsaved: boolean;
  /** 연락처 묶음이 들고 있는 이메일 · 전화 인증 진행 상태와 시작 동작 */
  verification: ReturnType<typeof useContactVerification>;
}) {
  const [chosen, setChosen] = useState(kind);
  // 보낸 상태에서 다른 값으로 바꾸러 돌아와도 입력 칸에 방금 값을 남긴다
  const [draft, setDraft] = useState<string>();
  const { emailSent, phoneSent } = verification;
  const stage =
    chosen === 'email' && emailSent
      ? 'email-sent'
      : chosen === 'phone' && phoneSent
        ? 'phone-code'
        : null;
  const { listRef, markBack } = useBackFocus(chosen === null);
  const label = chosen && contactLabel(chosen);
  const saved = chosen && profile.contacts.find((item) => item.type === chosen);
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <AdaptiveSheetContent
        title={
          stage
            ? `${label} 인증`
            : kind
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
        ) : stage === 'email-sent' && emailSent ? (
          <EmailSent
            pending={emailSent}
            resend={verification.sendEmail}
            onBack={setDraft}
          />
        ) : stage === 'phone-code' && phoneSent ? (
          <PhoneCode
            sent={phoneSent}
            resend={verification.sendPhone}
            onBack={() => {
              setDraft(phoneDisplay(phoneSent.phone));
              verification.dropPhone();
            }}
            onVerified={() => {
              verification.dropPhone();
              onOpenChange(false);
              toast('전화번호를 인증했어요');
            }}
          />
        ) : (
          <EntryForm
            id={`sheet-${chosen}`}
            label={contactLabel(chosen)}
            prefix={isRowKind(chosen) ? undefined : socialKindPrefix(chosen)}
            hidePrefix={chosen === 'line'}
            saved={{
              value:
                chosen === 'phone'
                  ? phoneDisplay(saved?.value ?? '')
                  : (saved?.value ?? ''),
              public: saved?.public ?? false,
            }}
            editing={kind !== null}
            body={(next) => (latest) =>
              withContacts(
                latest,
                chosen,
                // 인증한 전화는 E.164로 저장돼 있어 입력 칸에는 국내 표기로 보인다: 같은 번호면 받은 값 그대로 보낸다
                next &&
                  chosen === 'phone' &&
                  samePhone(next.value, saved?.value ?? '')
                  ? { ...next, value: saved!.value }
                  : next,
              )
            }
            input={CONTACT_INPUTS[chosen]}
            verify={
              chosen === 'email' || chosen === 'phone'
                ? {
                    rule: VERIFY_RULES[chosen],
                    initial: draft,
                    start:
                      chosen === 'email'
                        ? verification.sendEmail
                        : async (phone) =>
                            void (await verification.sendPhone(phone)),
                  }
                : undefined
            }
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
