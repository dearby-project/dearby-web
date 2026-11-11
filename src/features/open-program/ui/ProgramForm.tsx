'use client';

import { useRef, useState } from 'react';
import {
  Button,
  Field,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  Icon,
  Input,
  ItemGroup,
  ListRow,
  Text,
  Textarea,
} from '@dearby/design-system';
import {
  KIND_NAMES,
  MODE_KINDS,
  type ProgramKind,
  type ProgramMode,
} from '@/entities/program';
import { NativeSelect } from '@/shared/ui';
import type { ProgramForm as Form } from '../model/program-form';
import { TagSheet } from './TagSheet';

const VISIBILITY = {
  LINK_ONLY: '링크를 받은 사람만',
  PUBLIC: '모두에게 공개',
} as const;

/** 소개 더하기 세 칸(둘째 시안 L②-d). 줄마다 한 항목 */
const MORE = [
  ['recommendedFor', '이런 분께 추천해요'],
  ['goodToKnow', '미리 알면 좋아요'],
  ['takeaways', '얻어 가는 것'],
] as const;

/**
 * 프로그램 만들기 · 고치기 폼(시안 ㉙-b2 · L②-d): 커버 → 이름 · 종류 · 소개 · 태그 → 소개 더하기 → 공개 범위 · 링크.
 * 연관 프로그램 · 작성자는 서버에 없어 그리지 않는다. 저장 버튼은 화면 머리에 있고 form 속성(id)으로 이 폼을 제출한다
 */
export function ProgramForm({
  id,
  form,
  mode,
}: {
  id: string;
  form: Form;
  mode: ProgramMode;
}) {
  const [tagging, setTagging] = useState(false);
  const { values, set } = form;
  // 고친 프로그램의 종류가 고른 목록에 없으면(운영자가 바꾼 경우 등) 그 종류도 남긴다
  const kinds: ProgramKind[] = MODE_KINDS[mode].includes(values.kind)
    ? MODE_KINDS[mode]
    : [values.kind, ...MODE_KINDS[mode]];
  const tagNames = values.tagIds
    .map((tagId) => form.tags.data?.find((tag) => tag.id === tagId)?.name)
    .filter(Boolean)
    .join(' · ');
  return (
    <>
      <form id={id} onSubmit={form.submit} className="flex flex-col gap-6 pt-2">
        <CoverField form={form} />

        <FieldGroup>
          <Field>
            <FieldLabel htmlFor={`${id}-name`}>이름</FieldLabel>
            <Input
              id={`${id}-name`}
              value={values.name}
              onChange={(event) => set('name', event.target.value)}
              maxLength={100}
              required
              autoComplete="off"
            />
          </Field>
          <Field orientation="horizontal">
            <FieldLabel htmlFor={`${id}-kind`}>
              <Icon name="books" className="size-5 text-primary" />
              종류
            </FieldLabel>
            <NativeSelect
              id={`${id}-kind`}
              value={values.kind}
              onChange={(event) =>
                set('kind', event.target.value as ProgramKind)
              }
            >
              {kinds.map((kind) => (
                <option key={kind} value={kind}>
                  {KIND_NAMES[kind]}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field>
            <FieldLabel htmlFor={`${id}-description`}>소개</FieldLabel>
            <Input
              id={`${id}-description`}
              value={values.description}
              onChange={(event) => set('description', event.target.value)}
              maxLength={200}
              placeholder="선택"
              autoComplete="off"
            />
          </Field>
        </FieldGroup>

        <ItemGroup>
          <ListRow
            icon="hash"
            title="태그"
            trailing={
              <>
                <Text
                  as="span"
                  variant="body"
                  tone="muted"
                  className="truncate"
                >
                  {tagNames || '선택'}
                </Text>
                <Icon name="chevronRight" className="size-4" />
              </>
            }
            onClick={() => setTagging(true)}
          />
        </ItemGroup>

        {/* fieldset은 기본 최소 폭이 내용 폭이라 긴 줄이 넘친다 */}
        <FieldSet className="min-w-0">
          <FieldLegend>소개 더하기</FieldLegend>
          <FieldGroup>
            {MORE.map(([key, label]) => (
              <Field key={key}>
                <FieldLabel htmlFor={`${id}-${key}`}>{label}</FieldLabel>
                <Textarea
                  id={`${id}-${key}`}
                  value={values[key]}
                  onChange={(event) => set(key, event.target.value)}
                  placeholder="선택"
                  rows={2}
                />
              </Field>
            ))}
          </FieldGroup>
        </FieldSet>

        <FieldGroup>
          <Field orientation="horizontal">
            <FieldLabel htmlFor={`${id}-visibility`}>
              <Icon name="lock" className="size-5 text-primary" />
              공개 범위
            </FieldLabel>
            <NativeSelect
              id={`${id}-visibility`}
              value={values.visibility}
              onChange={(event) =>
                set('visibility', event.target.value as keyof typeof VISIBILITY)
              }
            >
              {Object.entries(VISIBILITY).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field>
            <FieldLabel htmlFor={`${id}-website`}>링크</FieldLabel>
            <Input
              id={`${id}-website`}
              type="url"
              inputMode="url"
              value={values.websiteUrl}
              onChange={(event) => set('websiteUrl', event.target.value)}
              maxLength={500}
              placeholder="선택"
              autoComplete="off"
            />
          </Field>
        </FieldGroup>

        {form.error && (
          <Text variant="caption" tone="destructive" role="alert">
            {form.error}
          </Text>
        )}
      </form>
      <TagSheet
        open={tagging}
        onOpenChange={setTagging}
        tags={form.tags}
        selected={values.tagIds}
        onDone={(tagIds) => set('tagIds', tagIds)}
      />
    </>
  );
}

/** 커버: 없으면 "커버 추가" 칸, 있으면 그 사진과 바꾸기 · 빼기. 저장소가 꺼져 있으면 추가 칸을 그리지 않는다 */
function CoverField({ form }: { form: Form }) {
  const input = useRef<HTMLInputElement>(null);
  const { cover } = form;
  const url = cover?.type === 'new' ? cover.preview : cover?.url;
  if (!url && form.storageOff) return null;
  const pick = (
    <input
      ref={input}
      type="file"
      accept="image/png,image/jpeg,image/webp"
      className="sr-only"
      tabIndex={-1}
      aria-hidden
      onChange={(event) => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (file) form.pickCover(file);
      }}
    />
  );
  if (!url)
    return (
      <div>
        {pick}
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={form.preparing}
          aria-busy={form.preparing || undefined}
          className="flex h-[180px] w-full flex-col items-center justify-center gap-2 rounded-xl bg-accent text-body font-semibold text-primary pressable focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Icon name="addCircle" className="size-6" />
          커버 추가
        </button>
      </div>
    );
  return (
    <div className="relative">
      {pick}
      {/* 고른 사진의 미리 보기(blob 주소)라 next/image를 쓰지 않는다 */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={url}
        alt="커버"
        className="h-[180px] w-full rounded-xl object-cover"
      />
      <div className="absolute bottom-3 right-3 flex gap-2">
        {!form.storageOff && (
          <Button
            type="button"
            variant="glass"
            size="sm"
            disabled={form.preparing}
            onClick={() => input.current?.click()}
          >
            커버 바꾸기
          </Button>
        )}
        <Button
          type="button"
          variant="glass"
          size="sm"
          onClick={form.removeCover}
        >
          빼기
        </Button>
      </div>
    </div>
  );
}
