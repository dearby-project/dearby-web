'use client';

import { useState } from 'react';
import {
  Button,
  Field,
  FieldGroup,
  FieldLabel,
  Input,
  ItemGroup,
  ListRow,
  Sheet,
  Text,
  Textarea,
} from '@dearby/design-system';
import { useRequestClub } from '@/entities/affiliation';
import type { OrganizationSearchItem } from '@/entities/organization';
import { errorMessage } from '@/shared/api';
import { withScheme } from '@/shared/lib';
import { AdaptiveSheetContent } from '@/shared/ui';
import { OrganizationSearch } from './OrganizationSearch';

/**
 * 동아리 등록 요청 시트(계약 02 "동아리", 서버 POST /v1/club-requests): 이름(100자) · 소개(선택, 1000자) · 공식 링크(홈페이지나 SNS, https) ·
 * 교내 동아리면 대학(고르기, 선택). Dearby 운영자가 확인해 만들고, 결과는 설정 › 소속의 "내 요청"에 보인다
 */
export function ClubRequestSheet({
  open,
  onOpenChange,
  onDone,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDone: () => void;
}) {
  const [picking, setPicking] = useState(false);
  const [parent, setParent] = useState<OrganizationSearchItem | null>(null);
  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) setPicking(false);
      }}
    >
      <AdaptiveSheetContent
        title={picking ? '대학 고르기' : '동아리 등록 요청'}
        size="large"
        back={picking ? () => setPicking(false) : undefined}
      >
        {open &&
          (picking ? (
            <div className="pb-1 pt-2">
              <OrganizationSearch
                label="대학 찾기"
                onPick={(organization) => {
                  setParent(organization);
                  setPicking(false);
                }}
              />
            </div>
          ) : (
            <RequestForm
              parent={parent}
              onPickParent={() => setPicking(true)}
              onClearParent={() => setParent(null)}
              onDone={() => {
                setParent(null);
                onOpenChange(false);
                onDone();
              }}
            />
          ))}
      </AdaptiveSheetContent>
    </Sheet>
  );
}

function RequestForm({
  parent,
  onPickParent,
  onClearParent,
  onDone,
}: {
  parent: OrganizationSearchItem | null;
  onPickParent: () => void;
  onClearParent: () => void;
  onDone: () => void;
}) {
  const request = useRequestClub();
  // 대학을 고르러 다녀와도 입력이 남게 시트 안에서 들고 있다(고르기 화면은 이 폼을 지운다)
  const [form, setForm] = useState(() => draft);
  const set = (patch: Partial<typeof draft>) => {
    draft = { ...form, ...patch };
    setForm(draft);
  };
  const [problem, setProblem] = useState<string | null>(null);
  return (
    <form
      className="flex flex-col gap-4 pb-1 pt-2"
      onSubmit={(event) => {
        event.preventDefault();
        const name = form.name.trim();
        const url = withScheme(form.url.trim());
        if (!name) return setProblem('동아리 이름을 넣어 주세요');
        if (!url.startsWith('https://'))
          return setProblem('공식 링크는 https 주소로 넣어 주세요');
        setProblem(null);
        request.mutate(
          {
            name,
            officialUrl: url,
            ...(form.description.trim() && {
              description: form.description.trim(),
            }),
            ...(parent && { parentOrganizationId: parent.id }),
          },
          {
            onSuccess: () => {
              draft = EMPTY;
              onDone();
            },
            onError: (error) =>
              setProblem(
                errorMessage(error, '요청하지 못했어요. 다시 시도해 주세요'),
              ),
          },
        );
      }}
    >
      <Text as="p" variant="caption" tone="muted">
        Dearby 운영자가 실제로 있는 동아리인지, 이미 등록된 것과 겹치지 않는지
        확인하고 만들어요
      </Text>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="club-name">동아리 이름</FieldLabel>
          <Input
            id="club-name"
            value={form.name}
            onChange={(event) => set({ name: event.target.value })}
            maxLength={100}
            autoComplete="off"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="club-url">공식 링크</FieldLabel>
          <Input
            id="club-url"
            inputMode="url"
            value={form.url}
            onChange={(event) => set({ url: event.target.value })}
            maxLength={500}
            placeholder="홈페이지나 SNS"
            autoComplete="off"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="club-description">소개</FieldLabel>
          <Textarea
            id="club-description"
            value={form.description}
            onChange={(event) => set({ description: event.target.value })}
            maxLength={1000}
            rows={3}
            placeholder="선택"
          />
        </Field>
      </FieldGroup>
      <div className="flex flex-col gap-1.5">
        <Text as="p" variant="caption" tone="muted">
          교내 동아리면 대학을 골라요. 연합동아리는 비워요
        </Text>
        <ItemGroup>
          <ListRow
            icon="group"
            title={parent ? parent.name : '대학 고르기'}
            add={!parent}
            onClick={onPickParent}
            action={
              parent && (
                <Button
                  type="button"
                  variant="plain"
                  size="icon-sm"
                  icon="close"
                  aria-label="대학 비우기"
                  onClick={onClearParent}
                />
              )
            }
          />
        </ItemGroup>
      </div>
      {problem && (
        <Text variant="caption" tone="destructive" role="alert">
          {problem}
        </Text>
      )}
      <Button type="submit" size="lg" block disabled={request.isPending}>
        요청하기
      </Button>
    </form>
  );
}

const EMPTY = { name: '', url: '', description: '' };
/** 고르기 화면에 다녀오는 동안의 입력(모듈에 하나, 요청하면 비운다) */
let draft = EMPTY;
