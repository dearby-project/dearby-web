'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Button,
  Field,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  Icon,
  Input,
  ListGroup,
  ListRow,
  Text,
  Textarea,
} from '@dearby/design-system';
import {
  contactLabel,
  type MyProfile,
  type ProfilePatch,
} from '@/entities/profile';
import { errorMessage } from '@/shared/api';
import { withContacts, withScheme, type Entry } from '../model/patch';
import { HandleSheet } from './HandleSheet';
import { EntryRow, PublicSwitch, publicHead, Row } from './rows';
import { SocialLinkGroup } from './SocialLinkGroup';

type LinkEntry = MyProfile['links'][number];

// 연락처 묶음은 이메일 · 전화(Instagram · 디스코드는 소셜 링크 묶음, #57). 휴대전화 키보드와 자동 완성을 종류에 맞춘다
const CONTACT_INPUTS = {
  email: { type: 'email', autoComplete: 'email', placeholder: '이메일 주소' },
  phone: { type: 'tel', autoComplete: 'tel', placeholder: '전화번호' },
} as const;
type ContactRow = keyof typeof CONTACT_INPUTS;

/** 링크는 5개까지(서버 규칙) */
const MAX_LINKS = 5;

/**
 * 프로필 수정(시안 ㉗-b 중 서버에 있는 항목): 핸들(누르면 바꾸기 시트) · 이름·직업·소개 · 연락처(이메일·전화) · 소셜 링크 · 링크.
 * 이름·핸들 밖의 항목은 공개를 켜고 끈다(새로 넣은 항목은 꺼진 채 시작한다). 사진 바꾸기는 업로드가 생긴 뒤 붙인다.
 * 소셜 링크 묶음(Instagram · 디스코드 포함)은 시트와 줄 스위치로 바로 저장된다(#61). 나머지는 탭 막대 위에 떠 있는 완료
 * (form 속성으로 이 폼을 보낸다)가 저장한다. 연락처는 배열 통째라 완료는 보내는 순간의 캐시에 있는 Instagram을 함께 보낸다.
 */
export function EditProfileForm({
  id,
  profile,
  onSubmit,
  error,
}: {
  id: string;
  profile: MyProfile;
  onSubmit: (patch: (latest: MyProfile) => ProfilePatch) => void;
  error: Error | null;
}) {
  const [name, setName] = useState(profile.name);
  const [job, setJob] = useState<Entry>({
    value: profile.job ?? '',
    public: profile.jobPublic,
  });
  const [bio, setBio] = useState<Entry>({
    value: profile.bio ?? '',
    public: profile.bioPublic,
  });
  const [contacts, setContacts] = useState(
    () =>
      Object.fromEntries(
        (Object.keys(CONTACT_INPUTS) as ContactRow[]).map((type) => {
          const contact = profile.contacts.find((item) => item.type === type);
          return [
            type,
            { value: contact?.value ?? '', public: contact?.public ?? false },
          ];
        }),
      ) as Record<ContactRow, Entry>,
  );
  const [links, setLinks] = useState(profile.links);
  const [handleOpen, setHandleOpen] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);

  // 저장하지 못하면 맨 위 안내가 보이게 올린다(완료는 늘 아래에 떠 있어 아래로 내려간 채 누를 수 있다)
  useEffect(() => {
    if (error) topRef.current?.scrollIntoView({ block: 'nearest' });
  }, [error]);

  const setLink = (index: number, change: Partial<LinkEntry>) =>
    setLinks((current) =>
      current.map((link, i) => (i === index ? { ...link, ...change } : link)),
    );

  // 완료가 맡는 칸. 처음과 다르면 저장하지 않은 입력이 있는 것이다(GitHub·디스코드 연결로 떠나기 전에 확인한다)
  const fields: ProfilePatch = {
    name: name.trim(),
    job: job.value,
    jobPublic: job.public,
    bio: bio.value,
    bioPublic: bio.public,
    links: links
      .filter((link) => link.url.trim() || link.title?.trim())
      .map((link) => ({
        url: withScheme(link.url.trim()),
        title: link.title?.trim() || null,
        public: link.public,
      })),
  };
  const [initial] = useState(() => JSON.stringify([fields, contacts]));
  const unsaved = JSON.stringify([fields, contacts]) !== initial;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit((latest) => ({ ...fields, ...withContacts(latest, contacts) }));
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

        {/* fieldset은 기본 최소 폭이 내용 폭이라 긴 줄(연결한 GitHub 이름 · 공개 · 끊기 등)이 화면 밖으로 넘친다(프로젝트 시트와 같다) */}
        <FieldSet className="min-w-0">
          <FieldLegend className="flex w-full justify-between">
            기본{publicHead()}
          </FieldLegend>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="profile-name">이름 *</FieldLabel>
              <Input
                id="profile-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={30}
                required
              />
            </Field>
            <Row
              end={
                <PublicSwitch
                  label="직업"
                  checked={job.public}
                  onChange={(checked) => setJob({ ...job, public: checked })}
                />
              }
            >
              <FieldLabel htmlFor="profile-job">직업</FieldLabel>
              <Input
                id="profile-job"
                value={job.value}
                onChange={(event) =>
                  setJob({ ...job, value: event.target.value })
                }
                maxLength={40}
                placeholder="선택"
              />
            </Row>
            <Row
              end={
                <PublicSwitch
                  label="소개"
                  checked={bio.public}
                  onChange={(checked) => setBio({ ...bio, public: checked })}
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

        <FieldSet className="min-w-0">
          <FieldLegend className="flex w-full justify-between">
            연락처{publicHead()}
          </FieldLegend>
          <FieldGroup>
            {(Object.keys(CONTACT_INPUTS) as ContactRow[]).map((type) => (
              <EntryRow
                key={type}
                id={`contact-${type}`}
                label={contactLabel(type)}
                entry={contacts[type]}
                onChange={(entry) =>
                  setContacts({ ...contacts, [type]: entry })
                }
                {...CONTACT_INPUTS[type]}
              />
            ))}
          </FieldGroup>
        </FieldSet>
      </form>
      {/* 소셜 링크는 시트로 바로 저장한다. 시트의 폼 제출이 React 트리를 따라 위 폼까지 올라오지 않게 폼 밖에 둔다 */}
      <div className="mt-6 flex flex-col gap-6">
        <SocialLinkGroup profile={profile} unsaved={unsaved} />
        <FieldSet className="min-w-0">
          <FieldLegend className="flex w-full justify-between">
            링크{links.length > 0 && publicHead()}
          </FieldLegend>
          {links.length > 0 && (
            <FieldGroup>
              {links.map((link, index) => (
                <Row
                  key={index}
                  end={
                    <>
                      {/* 스위치는 줄 맨 오른쪽(묶음 제목의 "공개" 아래, #58)이라 지우기는 그 왼쪽 */}
                      <Button
                        type="button"
                        variant="plain"
                        size="icon-sm"
                        icon="close"
                        aria-label={`링크 ${index + 1} 지우기`}
                        onClick={() =>
                          setLinks(links.filter((_, i) => i !== index))
                        }
                      />
                      <PublicSwitch
                        label={`링크 ${index + 1}`}
                        checked={link.public}
                        onChange={(checked) =>
                          setLink(index, { public: checked })
                        }
                      />
                    </>
                  }
                >
                  <Input
                    value={link.url}
                    onChange={(event) =>
                      setLink(index, { url: event.target.value })
                    }
                    placeholder="주소"
                    aria-label={`링크 ${index + 1} 주소`}
                    inputMode="url"
                    autoCapitalize="none"
                    spellCheck={false}
                  />
                  <Input
                    value={link.title ?? ''}
                    onChange={(event) =>
                      setLink(index, { title: event.target.value })
                    }
                    maxLength={30}
                    placeholder="이름(선택)"
                    aria-label={`링크 ${index + 1} 이름`}
                    className="text-body text-muted-foreground"
                  />
                </Row>
              ))}
            </FieldGroup>
          )}
          {links.length < MAX_LINKS && (
            <Button
              type="button"
              variant="ghost"
              icon="add"
              className="self-start"
              onClick={() =>
                setLinks([...links, { url: '', title: null, public: false }])
              }
            >
              링크 추가
            </Button>
          )}
        </FieldSet>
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
