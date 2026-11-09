'use client';

import { useState } from 'react';
import {
  Button,
  FieldLegend,
  FieldSet,
  Icon,
  ItemGroup,
  ListRow,
} from '@dearby/design-system';
import { contactLabel, type MyProfile } from '@/entities/profile';
import { CONTACT_KINDS, ContactSheet, type ContactKind } from './ContactSheet';
import { PrivateMark } from './rows';

/**
 * 프로필 수정의 연락처 묶음(#69): 넣은 것만 줄로(아이콘 · 값 | 비공개면 자물쇠 | 연필), 아직 넣지 않은 종류가 있으면 맨 아래 "연락처 추가" 줄.
 * 소셜 링크 묶음과 같은 모양이다. 연필은 그 종류의 시트를 고치기로, 추가 줄은 종류 고르기부터 연다. 줄 자체는 누르지 않는다.
 * 공개 여부도 시트 안에서 바꾸고, 시트는 바로 저장된다(연락처 배열만 보낸다, 화면의 적용하기와 따로)
 */
export function ContactGroup({ profile }: { profile: MyProfile }) {
  const [open, setOpen] = useState(false);
  // 닫히는 동안에도 같은 시트를 그리도록 연 대상을 따로 두고, 열 때마다 새로 그린다(앞 입력이 남지 않게)
  const [target, setTarget] = useState<{ kind: ContactKind | null; n: number }>(
    { kind: null, n: 0 },
  );
  const openSheet = (kind: ContactKind | null) => {
    setTarget((current) => ({ kind, n: current.n + 1 }));
    setOpen(true);
  };

  const kinds = Object.keys(CONTACT_KINDS) as ContactKind[];
  const items = kinds.flatMap((kind) => {
    const contact = profile.contacts.find((item) => item.type === kind);
    return contact ? [{ ...contact, type: kind }] : [];
  });
  const choices = kinds.filter(
    (kind) => !items.some((item) => item.type === kind),
  );

  return (
    <FieldSet className="min-w-0">
      <FieldLegend>연락처</FieldLegend>
      <ItemGroup>
        {items.map(({ type, value, public: isPublic }) => {
          const label = contactLabel(type);
          return (
            <ListRow
              key={type}
              media={
                <Icon
                  name={CONTACT_KINDS[type].icon}
                  label={label}
                  className="size-[22px]"
                />
              }
              title={value}
              trailing={
                <>
                  {!isPublic && <PrivateMark />}
                  <Button
                    type="button"
                    variant="plain"
                    size="icon-sm"
                    icon="edit"
                    aria-label={`${label} 고치기`}
                    onClick={() => openSheet(type)}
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
            title="연락처 추가"
            trailing={
              <>
                {choices.map((kind) => (
                  <Icon
                    key={kind}
                    name={CONTACT_KINDS[kind].icon}
                    className="size-[18px]"
                  />
                ))}
                <Icon name="chevronRight" className="size-4" />
              </>
            }
            onClick={() => openSheet(null)}
          />
        )}
      </ItemGroup>
      <ContactSheet
        key={target.n}
        open={open}
        onOpenChange={setOpen}
        kind={target.kind}
        profile={profile}
        choices={choices}
      />
    </FieldSet>
  );
}
