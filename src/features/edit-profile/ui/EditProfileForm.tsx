'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  Icon,
  Input,
  ListGroup,
  ListRow,
  Switch,
  Text,
  Textarea,
} from '@dearby/design-system';
import { type MyProfile, type ProfilePatch } from '@/entities/profile';
import { errorMessage } from '@/shared/api';
import type { Entry } from '../model/patch';
import { ContactGroup } from './ContactGroup';
import { HandleSheet } from './HandleSheet';
import { JobRow } from './JobRow';
import { LinkGroup } from './LinkGroup';
import { publicHead, Row } from './rows';
import { SocialLinkGroup } from './SocialLinkGroup';

/**
 * 프로필 수정(시안 ㉗-b 중 서버에 있는 항목): 핸들(누르면 바꾸기 시트) · 닉네임 · 실명(계약 `05-profile.md`: 본인만 보고 명함에 담았을 때만 건네진다, 공개 스위치가 없다) · 직업(누르면 직업 화면, ui/JobRow) · 소개 · 연락처(이메일·전화·디스코드) · SNS · 링크.
 * 이름·핸들 밖의 항목은 공개를 켜고 끈다(새로 넣은 항목은 꺼진 채 시작한다). 그 위 사진은 화면이 따로 그린다(PhotoField).
 * 이 폼은 닉네임·실명·소개(와 공개)만 맡고, 바꾸면 탭 막대 위로 올라오는 적용하기(form 속성으로 이 폼을 보낸다)가 그 칸만 보낸다.
 * 연락처 · SNS(Instagram 포함, #97) · 링크 묶음은 공개 여부까지 시트로 바로 저장된다(#61 · #69). 직업은 따로 화면(/profile/edit/job)에서 바로 저장하고,
 * 옛 자유 글 직업(job)은 서버가 읽지 않아 보내지 않는다.
 */
export function EditProfileForm({
  id,
  profile,
  onSubmit,
  onUnsavedChange,
  error,
}: {
  id: string;
  profile: MyProfile;
  /** onSaved는 저장에 성공했을 때 부른다: 보낸 값이 새 기준이 된다(폼을 새로 그리지 않아 초점 · 키보드가 남는다) */
  onSubmit: (patch: ProfilePatch, onSaved: () => void) => void;
  /** 적용하기가 맡는 칸에 저장하지 않은 입력이 있는지(화면 아래 되돌리기 · 적용하기 막대, #65) */
  onUnsavedChange: (unsaved: boolean) => void;
  error: Error | null;
}) {
  const [name, setName] = useState(profile.name);
  const [realName, setRealName] = useState(profile.realName ?? '');
  const [bio, setBio] = useState<Entry>({
    value: profile.bio ?? '',
    public: profile.bioPublic,
  });
  const [handleOpen, setHandleOpen] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);

  // 저장하지 못하면 맨 위 안내가 보이게 올린다(적용하기 막대는 아래에 떠 있어 아래로 내려간 채 누를 수 있다)
  useEffect(() => {
    if (error) topRef.current?.scrollIntoView({ block: 'nearest' });
  }, [error]);

  // 적용하기가 맡는 칸. 처음과 다르면 저장하지 않은 입력이 있는 것이다(GitHub·디스코드 연결로 떠나기 전에 확인한다)
  const fields: ProfilePatch = {
    name: name.trim(),
    // 비우면 지운다(null)
    realName: realName.trim() || null,
    bio: bio.value,
    bioPublic: bio.public,
  };
  const snapshot = JSON.stringify(fields);
  const [initial, setInitial] = useState(snapshot);
  const unsaved = snapshot !== initial;
  useEffect(() => onUnsavedChange(unsaved), [unsaved, onUnsavedChange]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit(fields, () => setInitial(snapshot));
  };

  return (
    <>
      <form id={id} onSubmit={submit} className="flex flex-col gap-6 pt-2">
        <div ref={topRef} className="flex flex-col gap-2">
          {error && (
            <Text
              variant="body"
              tone="destructive"
              role="alert"
              className="px-1"
            >
              {errorMessage(error, '저장하지 못했어요. 다시 시도해 주세요')}
            </Text>
          )}
          <Text variant="caption" tone="muted" className="px-1">
            공개로 켠 항목은 누구나 볼 수 있어요
          </Text>
        </div>

        <ListGroup>
          <ListRow
            title="핸들"
            trailing={
              <>
                @{profile.handle}
                <Icon name="chevronRight" className="size-4" />
              </>
            }
            onClick={() => setHandleOpen(true)}
          />
        </ListGroup>

        {/* fieldset은 기본 최소 폭이 내용 폭이라 긴 내용이 화면 밖으로 넘친다(프로젝트 시트와 같다) */}
        <FieldSet className="min-w-0">
          <FieldLegend className="flex w-full justify-between">
            기본{publicHead()}
          </FieldLegend>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="profile-name">닉네임 *</FieldLabel>
              <Input
                id="profile-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={30}
                required
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="profile-real-name">실명</FieldLabel>
              <Input
                id="profile-real-name"
                value={realName}
                onChange={(event) => setRealName(event.target.value)}
                maxLength={30}
                autoComplete="name"
                placeholder="명함에 담았을 때만 보여요"
              />
            </Field>
            <JobRow profile={profile} unsaved={unsaved} />
            <Row
              end={
                <Switch
                  checked={bio.public}
                  onCheckedChange={(checked) =>
                    setBio({ ...bio, public: checked })
                  }
                  aria-label="소개 공개"
                />
              }
            >
              <FieldLabel htmlFor="profile-bio">소개</FieldLabel>
              <Textarea
                id="profile-bio"
                value={bio.value}
                onChange={(event) =>
                  setBio({ ...bio, value: event.target.value })
                }
                maxLength={150}
                placeholder="3줄까지"
              />
            </Row>
          </FieldGroup>
        </FieldSet>
      </form>
      {/* 연락처 · SNS · 링크는 시트로 바로 저장한다. 시트의 폼 제출이 React 트리를 따라 위 폼까지 올라오지 않게 폼 밖에 둔다 */}
      <div className="mt-6 flex flex-col gap-6">
        <ContactGroup profile={profile} unsaved={unsaved} />
        <SocialLinkGroup profile={profile} unsaved={unsaved} />
        <LinkGroup profile={profile} />
      </div>
      {/* 시트의 폼 제출이 React 트리를 따라 이 폼까지 올라오지 않게 폼 밖에 둔다 */}
      <HandleSheet
        open={handleOpen}
        onOpenChange={setHandleOpen}
        current={profile.handle}
      />
    </>
  );
}
