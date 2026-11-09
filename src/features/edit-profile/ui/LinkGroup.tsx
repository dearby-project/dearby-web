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
  linkLabel,
  useUpdateProfile,
  type MyProfile,
} from '@/entities/profile';
import { errorMessage } from '@/shared/api';
import { withLink } from '../model/patch';
import { LinkSheet } from './LinkSheet';
import { PublicSwitch, publicHead } from './rows';

/** 링크는 5개까지(서버 규칙) */
const MAX_LINKS = 5;

/**
 * 프로필 수정의 링크 묶음(#61): 넣은 링크만 줄로(링크 아이콘 · 이름 · 주소 | 공개 스위치 | 연필), 5개보다 적으면 맨 아래 "링크 추가" 줄.
 * 연필은 그 링크의 시트를 고치기로, 추가 줄은 빈 시트를 연다. 줄 자체는 누르지 않는다.
 * 스위치 · 시트는 바로 저장되고(링크 배열만 보낸다) 적용하기와 따로다. 스위치는 저장이 끝나기 전에도 바뀐 쪽으로 보인다
 */
export function LinkGroup({ profile }: { profile: MyProfile }) {
  const update = useUpdateProfile();
  const [switching, setSwitching] = useState<Record<number, boolean>>({});
  const [open, setOpen] = useState(false);
  // 닫히는 동안에도 같은 시트를 그리도록 연 대상을 따로 두고, 열 때마다 새로 그린다(앞 입력이 남지 않게)
  const [target, setTarget] = useState<{ index: number | null; n: number }>({
    index: null,
    n: 0,
  });
  const openSheet = (index: number | null) => {
    setTarget((current) => ({ index, n: current.n + 1 }));
    setOpen(true);
  };

  const setPublic = (index: number, checked: boolean) => {
    setSwitching((current) => ({ ...current, [index]: checked }));
    // 앞 저장(지우기)으로 순서가 밀렸을 수 있어 보내는 순간의 링크를 주소로 찾는다. 없으면 바꾸지 않는다
    const { url } = profile.links[index];
    update.mutate(
      (latest) => {
        const at = latest.links.findIndex((link) => link.url === url);
        return at < 0
          ? {}
          : withLink(latest, at, { ...latest.links[at], public: checked });
      },
      {
        onSettled: () =>
          setSwitching((current) => {
            const next = { ...current };
            delete next[index];
            return next;
          }),
      },
    );
  };

  const { links } = profile;
  return (
    <FieldSet className="min-w-0">
      <FieldLegend className="flex w-full justify-between">
        링크{links.length > 0 && publicHead(true)}
      </FieldLegend>
      <ItemGroup>
        {links.map((link, index) => {
          const label = linkLabel(link);
          return (
            <ListRow
              key={`${index}-${link.url}`}
              media={<Icon name="link" className="size-[22px]" />}
              title={label}
              subtitle={
                link.title ? link.url.replace(/^https?:\/\//i, '') : undefined
              }
              trailing={
                <>
                  <PublicSwitch
                    label={label}
                    checked={switching[index] ?? link.public}
                    onChange={(checked) => setPublic(index, checked)}
                  />
                  <Button
                    type="button"
                    variant="plain"
                    size="icon-sm"
                    icon="edit"
                    aria-label={`${label} 고치기`}
                    onClick={() => openSheet(index)}
                  />
                </>
              }
            />
          );
        })}
        {links.length < MAX_LINKS && (
          <ListRow
            add
            icon="addCircle"
            title="링크 추가"
            trailing={<Icon name="chevronRight" className="size-4" />}
            onClick={() => openSheet(null)}
          />
        )}
      </ItemGroup>
      {update.error && (
        <Text
          variant="caption"
          tone="destructive"
          role="alert"
          className="px-4"
        >
          {errorMessage(update.error, '바꾸지 못했어요. 다시 시도해 주세요')}
        </Text>
      )}
      <LinkSheet
        key={target.n}
        open={open}
        onOpenChange={setOpen}
        index={target.index}
        profile={profile}
      />
    </FieldSet>
  );
}
