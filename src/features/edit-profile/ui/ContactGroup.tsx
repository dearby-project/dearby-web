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
  contactLabel,
  kindGroupLabel,
  phoneDisplay,
  type MyProfile,
} from '@/entities/profile';
import { useContactVerification } from '../model/use-contact-verification';
import { canConnect, DISCORD } from '../model/connect';
import {
  CONTACT_KINDS,
  contactKindIcon,
  ContactSheet,
  type ContactKind,
} from './ContactSheet';
import { PrivateMark } from './rows';

const LABEL = kindGroupLabel('contact');

/**
 * 프로필 수정의 연락처 묶음(#69, 디스코드는 #97): 넣은 것만 줄로(아이콘 · 값 | 비공개면 자물쇠 | 연필), 아직 넣지 않은 종류가 있으면 맨 아래 "연락처 추가" 줄.
 * SNS 묶음과 같은 모양이다. 연필은 그 종류의 시트를 고치기로, 추가 줄은 종류 고르기부터 연다. 줄 자체는 누르지 않는다.
 * 이메일 · 전화 · LINE · WhatsApp은 값을 넣고, 디스코드는 연결한다(줄의 값은 디스코드 사용자 이름). 공개 여부도 시트 안에서 바꾸고, 시트는 바로 저장된다(화면의 적용하기와 따로).
 * 이메일 · 전화 줄은 인증한 값이면 "인증됨", 아니면 "인증 안 됨"과 "인증하기"(같은 값으로 메일 · 문자를 보내고 시트를 보낸 상태로 연다, 시안 ㉗-b "인증됨").
 * 전화는 인증한 값이 E.164로 저장돼 있어 국내 표기로 보인다. 인증 진행 상태는 시트를 닫아도 남도록 이 묶음이 들고 있다(useContactVerification)
 */
export function ContactGroup({
  profile,
  unsaved,
}: {
  profile: MyProfile;
  unsaved: boolean;
}) {
  const [open, setOpen] = useState(false);
  // 닫히는 동안에도 같은 시트를 그리도록 연 대상을 따로 두고, 열 때마다 새로 그린다(앞 입력이 남지 않게)
  const [target, setTarget] = useState<{
    kind: ContactKind | null;
    n: number;
    showSent: boolean;
  }>({ kind: null, n: 0, showSent: false });
  const openSheet = (kind: ContactKind | null, showSent = false) => {
    setTarget((current) => ({ kind, n: current.n + 1, showSent }));
    setOpen(true);
  };

  const verification = useContactVerification();

  const items = CONTACT_KINDS.flatMap((kind) => {
    const contact = profile.contacts.find((item) => item.type === kind);
    return contact ? [{ ...contact, type: kind }] : [];
  });
  const choices = CONTACT_KINDS.filter(
    (kind) =>
      !items.some((item) => item.type === kind) &&
      (kind !== 'discord' || canConnect(DISCORD)),
  );

  return (
    <FieldSet className="min-w-0">
      <FieldLegend>{LABEL}</FieldLegend>
      <ItemGroup>
        {items.map(({ type, value, public: isPublic, verified }) => {
          const label = contactLabel(type);
          const verifiable = type === 'email' || type === 'phone';
          const unverified = verifiable && verified === false;
          return (
            <ListRow
              key={type}
              media={
                <Icon
                  name={contactKindIcon(type)}
                  label={label}
                  className="size-[22px]"
                />
              }
              title={type === 'phone' ? phoneDisplay(value) : value}
              subtitle={unverified ? '인증 안 됨' : undefined}
              trailing={
                <>
                  {verifiable && verified && (
                    <Text variant="caption" tone="muted">
                      인증됨
                    </Text>
                  )}
                  {unverified && (
                    <Button
                      type="button"
                      variant="mint"
                      size="sm"
                      aria-label={`${label} 인증하기`}
                      disabled={verification.rowBusy}
                      onClick={() =>
                        void verification.startFromRow(type, value, () =>
                          openSheet(type, true),
                        )
                      }
                    >
                      인증하기
                    </Button>
                  )}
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
            title={`${LABEL} 추가`}
            trailing={
              <>
                {choices.map((kind) => (
                  <Icon
                    key={kind}
                    name={contactKindIcon(kind)}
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
        unsaved={unsaved}
        verification={verification}
        showSent={target.showSent}
      />
    </FieldSet>
  );
}
