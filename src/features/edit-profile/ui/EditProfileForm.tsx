'use client';

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import {
  Button,
  Field,
  FieldContent,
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
import {
  ENTERED_SOCIAL_LINKS,
  socialLinkLabel,
  socialLinkPrefix,
  type MyProfile,
  type ProfilePatch,
} from '@/entities/profile';
import { errorMessage } from '@/shared/api';
import { HandleSheet } from './HandleSheet';

type EnteredType = (typeof ENTERED_SOCIAL_LINKS)[number];
type Entry = { value: string; public: boolean };
type LinkEntry = { url: string; title: string; public: boolean };

/** 링크는 5개까지(서버 규칙) */
const MAX_LINKS = 5;

/** 시안은 notion.so/…처럼 스킴 없이 보여 주지만 서버는 스킴을 붙여 주지 않아 https://를 붙여 보낸다 */
const withScheme = (url: string) =>
  !url || /^[a-z][a-z\d+.-]*:\/\//i.test(url) ? url : `https://${url}`;

/** 공개 스위치: 켠 항목은 교환 전 프로필(비로그인 포함)에 보인다 */
function PublicSwitch({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex shrink-0 items-center gap-2">
      <Text variant="caption" tone="muted">
        공개
      </Text>
      <Switch
        checked={checked}
        onCheckedChange={onChange}
        aria-label={`${label} 공개`}
      />
    </label>
  );
}

/** 묶음 안 한 줄: 왼쪽 입력, 오른쪽 공개 스위치 등 */
function Row({ children, end }: { children: ReactNode; end?: ReactNode }) {
  return (
    <Field className="flex-row items-center gap-3">
      <FieldContent className="min-w-0 gap-0.5">{children}</FieldContent>
      {end}
    </Field>
  );
}

/**
 * 프로필 수정(시안 ㉗-b 중 서버에 있는 항목): 핸들(누르면 바꾸기 시트) · 이름·직업·소개 · 소셜 링크 · 링크.
 * 이름·핸들 밖의 항목은 공개를 켜고 끈다(새로 넣은 항목은 꺼진 채 시작한다). 사진 바꾸기는 업로드가 생긴 뒤 붙인다.
 * GitHub는 연결해서 넣는 것이라 여기서 다루지 않는다. 저장은 화면 머리의 완료(form 속성으로 이 폼을 보낸다)가 하고,
 * 소셜 링크·링크는 통째로 바뀌므로 바꾸지 않은 항목도 지금 공개 여부와 함께 보낸다.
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
  const [links, setLinks] = useState<LinkEntry[]>(() =>
    profile.links.map((link) => ({
      url: link.url,
      title: link.title ?? '',
      public: link.public,
    })),
  );
  const [handleOpen, setHandleOpen] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);

  // 저장하지 못하면 맨 위 안내가 보이게 올린다(완료는 화면 머리에 있어 아래로 내려가 있을 수 있다)
  useEffect(() => {
    if (error) topRef.current?.scrollIntoView({ block: 'nearest' });
  }, [error]);

  const setLink = (index: number, change: Partial<LinkEntry>) =>
    setLinks((current) =>
      current.map((link, i) => (i === index ? { ...link, ...change } : link)),
    );

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit({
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
        .filter((link) => link.url.trim() || link.title.trim())
        .map((link) => ({
          url: withScheme(link.url.trim()),
          title: link.title.trim() || null,
          public: link.public,
        })),
    });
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

        <FieldSet>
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

        <FieldSet>
          <FieldLegend>소셜 링크</FieldLegend>
          <FieldGroup>
            {ENTERED_SOCIAL_LINKS.map((type) => {
              const label = socialLinkLabel(type);
              const prefix = socialLinkPrefix(type);
              const entry = social[type];
              const change = (next: Partial<Entry>) =>
                setSocial({ ...social, [type]: { ...entry, ...next } });
              return (
                <Row
                  key={type}
                  end={
                    <PublicSwitch
                      label={label}
                      checked={entry.public}
                      onChange={(checked) => change({ public: checked })}
                    />
                  }
                >
                  <FieldLabel htmlFor={`social-${type}`}>{label}</FieldLabel>
                  <div className="flex min-w-0 items-baseline">
                    {prefix && (
                      <Text
                        variant="bodyLarge"
                        tone="muted"
                        className="shrink-0"
                      >
                        {prefix}
                      </Text>
                    )}
                    <Input
                      id={`social-${type}`}
                      value={entry.value}
                      onChange={(event) =>
                        change({ value: event.target.value })
                      }
                      placeholder={prefix ? '사용자 이름' : '페이지 주소'}
                      inputMode={prefix ? undefined : 'url'}
                      autoCapitalize="none"
                      spellCheck={false}
                    />
                  </div>
                </Row>
              );
            })}
          </FieldGroup>
        </FieldSet>

        <FieldSet>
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
                    value={link.title}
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
                setLinks([...links, { url: '', title: '', public: false }])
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
