'use client';

import { useState } from 'react';
import { Icon, ItemGroup, ListRow, Sheet } from '@dearby/design-system';
import {
  CONTACT_ICONS,
  contactLabel,
  type MyProfile,
} from '@/entities/profile';
import { AdaptiveSheetContent } from '@/shared/ui';
import { useBackFocus } from '../lib/back-focus';
import { withContacts } from '../model/patch';
import { EntryForm } from './EntryForm';

/** 연락처 묶음이 맡는 종류와 그 순서(Instagram · 디스코드는 소셜 링크 묶음, #57). 아이콘은 프로필 연락처 목록과 같다 */
export type ContactKind = keyof typeof CONTACT_ICONS;
export const CONTACT_KINDS = Object.keys(CONTACT_ICONS) as ContactKind[];

/** 종류마다 입력 칸(휴대전화 키보드 · 자동 완성을 종류에 맞춘다) */
const CONTACT_INPUTS = {
  email: { type: 'email', autoComplete: 'email', placeholder: '이메일 주소' },
  phone: { type: 'tel', autoComplete: 'tel', placeholder: '전화번호' },
} satisfies Record<ContactKind, object>;

/**
 * 연락처 시트(#69, 좁으면 바텀시트, 넓으면 대화상자). kind가 없으면 추가: 아직 넣지 않은 종류(choices)를 고르고 값 · 공개 → 추가.
 * kind가 있으면 그 종류 고치기. 입력 · 버튼은 소셜 링크 시트와 같은 EntryForm이고, 저장은 연락처 배열만 보내 바로 된다(화면의 적용하기와 따로)
 */
export function ContactSheet({
  open,
  onOpenChange,
  kind,
  profile,
  choices,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  kind: ContactKind | null;
  profile: MyProfile;
  /** 추가에서 고를 수 있는 종류(아직 넣지 않은 것) */
  choices: ContactKind[];
}) {
  const [chosen, setChosen] = useState(kind);
  const { listRef, markBack } = useBackFocus(chosen === null);
  const label = chosen && contactLabel(chosen);
  const saved = chosen && profile.contacts.find((item) => item.type === chosen);
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <AdaptiveSheetContent
        title={
          kind ? `${label} 수정` : chosen ? `${label} 추가` : '연락처 추가'
        }
      >
        {!chosen ? (
          <div ref={listRef} className="min-h-0 overflow-y-auto pt-2">
            <ItemGroup>
              {choices.map((choice) => (
                <ListRow
                  key={choice}
                  media={
                    <Icon
                      name={CONTACT_ICONS[choice]}
                      className="size-[22px]"
                    />
                  }
                  title={contactLabel(choice)}
                  trailing={<Icon name="chevronRight" className="size-4" />}
                  onClick={() => setChosen(choice)}
                />
              ))}
            </ItemGroup>
          </div>
        ) : (
          <EntryForm
            id={`sheet-${chosen}`}
            label={contactLabel(chosen)}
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
