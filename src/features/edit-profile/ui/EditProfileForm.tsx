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
  TextSkeleton,
} from '@dearby/design-system';
import {
  contactLabel,
  ENTERED_CONTACTS,
  ENTERED_SOCIAL_LINKS,
  INSTAGRAM_PREFIX,
  socialLinkLabel,
  socialLinkPrefix,
  type MyProfile,
  type ProfilePatch,
} from '@/entities/profile';
import { errorMessage } from '@/shared/api';
import { DiscordRow } from './DiscordRow';
import { GitHubRow } from './GitHubRow';
import { HandleSheet } from './HandleSheet';
import { EntryRow, PublicSwitch, Row, RowSkeleton, type Entry } from './rows';

type EnteredType = (typeof ENTERED_SOCIAL_LINKS)[number];
type ContactType = (typeof ENTERED_CONTACTS)[number];
type LinkEntry = MyProfile['links'][number];

// 화면의 묶음 줄 순서(#57 사용자 결정 "둘 다 아이콘으로"). Instagram은 API에서는 연락처(contacts)지만 화면에서는
// 사용자 이름을 입력하는 소셜 링크라 소셜 링크 묶음에서 사용자 이름 종류의 끝(Threads 다음), 페이지 주소를 받는 Notion 앞에 둔다.
// 연결하는 줄(GitHub · 디스코드)은 그 묶음 맨 위다. 연락처 묶음은 이메일 · 전화만
const SOCIAL_ROWS = [
  'linkedin',
  'behance',
  'pinterest',
  'threads',
  'instagram',
  'notion',
] as const;
const CONTACT_ROWS = ['email', 'phone'] as const;

// 연락처 입력 칸: 휴대전화 키보드와 자동 완성을 종류에 맞춘다
const CONTACT_INPUTS = {
  email: { type: 'email', autoComplete: 'email', placeholder: '이메일 주소' },
  phone: { type: 'tel', autoComplete: 'tel', placeholder: '전화번호' },
  instagram: {
    autoComplete: 'off',
    autoCapitalize: 'none',
    spellCheck: false,
    placeholder: '사용자 이름',
  },
} as const;

/** 링크는 5개까지(서버 규칙) */
const MAX_LINKS = 5;

/** 시안은 notion.so/…처럼 스킴 없이 보여 주지만 서버는 스킴을 붙여 주지 않아 https://를 붙여 보낸다 */
const withScheme = (url: string) =>
  !url || /^[a-z][a-z\d+.-]*:\/\//i.test(url) ? url : `https://${url}`;

/**
 * 프로필 수정(시안 ㉗-b 중 서버에 있는 항목): 핸들(누르면 바꾸기 시트) · 이름·직업·소개 · 연락처 · 소셜 링크 · 링크.
 * 이름·핸들 밖의 항목은 공개를 켜고 끈다(새로 넣은 항목은 꺼진 채 시작한다). 사진 바꾸기는 업로드가 생긴 뒤 붙인다.
 * GitHub·디스코드 줄(연결·공개 등)은 따로 바로 저장된다. 나머지 저장은 탭 막대 위에 떠 있는 완료(form 속성으로 이 폼을 보낸다)가 하고,
 * 소셜 링크·링크·연락처는 통째로 바뀌므로 바꾸지 않은 항목도 지금 공개 여부와 함께 보낸다.
 */
export function EditProfileForm({
  id,
  profile,
  onSubmit,
  error,
}: {
  id: string;
  profile: MyProfile;
  onSubmit: (patch: ProfilePatch) => void;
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
  const [social, setSocial] = useState(
    () =>
      Object.fromEntries(
        ENTERED_SOCIAL_LINKS.map((type) => {
          const link = profile.socialLinks.find((item) => item.type === type);
          const value = type === 'notion' ? link?.url : link?.username;
          return [type, { value: value ?? '', public: link?.public ?? false }];
        }),
      ) as Record<EnteredType, Entry>,
  );
  const [contacts, setContacts] = useState(
    () =>
      Object.fromEntries(
        ENTERED_CONTACTS.map((type) => {
          const contact = profile.contacts.find((item) => item.type === type);
          return [
            type,
            { value: contact?.value ?? '', public: contact?.public ?? false },
          ];
        }),
      ) as Record<ContactType, Entry>,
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

  // 완료로 보낼 본문. 처음 본문과 다르면 저장하지 않은 입력이 있는 것이다(GitHub·디스코드 연결 전에 확인한다)
  const patch: ProfilePatch = {
    name: name.trim(),
    job: job.value,
    jobPublic: job.public,
    bio: bio.value,
    bioPublic: bio.public,
    socialLinks: ENTERED_SOCIAL_LINKS.filter((type) =>
      social[type].value.trim(),
    ).map((type) => {
      const value = social[type].value.trim();
      return {
        type,
        username: type === 'notion' ? null : value,
        url: type === 'notion' ? value : null,
        public: social[type].public,
      };
    }),
    links: links
      .filter((link) => link.url.trim() || link.title?.trim())
      .map((link) => ({
        url: withScheme(link.url.trim()),
        title: link.title?.trim() || null,
        public: link.public,
      })),
    contacts: ENTERED_CONTACTS.filter((type) =>
      contacts[type].value.trim(),
    ).map((type) => ({
      type,
      value: contacts[type].value.trim(),
      public: contacts[type].public,
    })),
  };
  const [initialPatch] = useState(() => JSON.stringify(patch));
  const unsaved = JSON.stringify(patch) !== initialPatch;

  // 입력 줄 하나(연락처는 contacts, 소셜 링크는 socialLinks 상태에 넣는다. 저장 본문도 API대로 그 둘로 나뉜다)
  const contactRow = (type: ContactType) => (
    <EntryRow
      key={type}
      id={`contact-${type}`}
      label={contactLabel(type)}
      prefix={type === 'instagram' ? INSTAGRAM_PREFIX : undefined}
      entry={contacts[type]}
      onChange={(entry) => setContacts({ ...contacts, [type]: entry })}
      {...CONTACT_INPUTS[type]}
    />
  );
  const socialRow = (type: EnteredType) => {
    const prefix = socialLinkPrefix(type);
    return (
      <EntryRow
        key={type}
        id={`social-${type}`}
        label={socialLinkLabel(type)}
        prefix={prefix}
        entry={social[type]}
        onChange={(entry) => setSocial({ ...social, [type]: entry })}
        placeholder={prefix ? '사용자 이름' : '페이지 주소'}
        inputMode={prefix ? undefined : 'url'}
        autoCapitalize="none"
        spellCheck={false}
      />
    );
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit(patch);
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
          <FieldLegend>기본</FieldLegend>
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
          <FieldLegend>연락처</FieldLegend>
          <FieldGroup>{CONTACT_ROWS.map(contactRow)}</FieldGroup>
        </FieldSet>

        <FieldSet className="min-w-0">
          <FieldLegend>소셜 링크</FieldLegend>
          <FieldGroup>
            <GitHubRow
              github={profile.socialLinks.find(
                (link) => link.type === 'github',
              )}
              unsaved={unsaved}
            />
            <DiscordRow
              discord={profile.contacts.find(
                (contact) => contact.type === 'discord',
              )}
              unsaved={unsaved}
            />
            {SOCIAL_ROWS.map((type) =>
              type === 'instagram' ? contactRow(type) : socialRow(type),
            )}
          </FieldGroup>
        </FieldSet>

        <FieldSet className="min-w-0">
          <FieldLegend>링크</FieldLegend>
          {links.length > 0 && (
            <FieldGroup>
              {links.map((link, index) => (
                <Row
                  key={index}
                  end={
                    <>
                      <PublicSwitch
                        label={`링크 ${index + 1}`}
                        checked={link.public}
                        onChange={(checked) =>
                          setLink(index, { public: checked })
                        }
                      />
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
      </form>
      {/* 시트의 폼 제출이 React 트리를 따라 이 폼까지 올라오지 않게 폼 밖에 둔다 */}
      <HandleSheet
        open={handleOpen}
        onOpenChange={setHandleOpen}
        current={profile.handle}
      />
    </>
  );
}

/**
 * 불러오는 동안의 프로필 수정(EditProfileForm과 같은 묶음): 핸들 한 줄(스위치 없음), 기본 세 줄(이름은 스위치 없음),
 * 연락처 두 줄(이메일 · 전화). 화면 아래 묶음은 첫 화면 밖이라 뺀다
 */
export function EditProfileFormSkeleton() {
  return (
    <div aria-hidden className="flex flex-col gap-6 pt-2">
      <TextSkeleton variant="caption" className="w-48 px-1" />
      <FieldGroup className="flex min-h-11 items-center justify-between px-4 py-2">
        <TextSkeleton variant="bodyLarge" className="w-12" />
        <TextSkeleton variant="body" className="w-28" />
      </FieldGroup>
      {[3, 2].map((rows, group) => (
        <div key={group} className="flex flex-col gap-1.5">
          <TextSkeleton variant="caption" className="w-14 px-4" />
          <FieldGroup>
            {Array.from({ length: rows }, (_, i) => (
              <RowSkeleton key={i} toggle={group > 0 || i > 0} />
            ))}
          </FieldGroup>
        </div>
      ))}
    </div>
  );
}
