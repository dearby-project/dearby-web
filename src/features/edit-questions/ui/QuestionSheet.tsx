'use client';

import { useState } from 'react';
import {
  Button,
  Field,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  Input,
  Sheet,
  Switch,
  Text,
  Textarea,
} from '@dearby/design-system';
import {
  isChoiceKind,
  KIND_NAMES,
  type QuestionKind,
} from '@/entities/participation';
import { AdaptiveSheetContent, NativeSelect } from '@/shared/ui';
import {
  draftProblem,
  MAX_OPTIONS,
  withKind,
  type QuestionDraft,
} from '../lib/draft';

/**
 * 질문 시트(추가 · 고치기): 질문 · 설명(선택) · 종류 · 필수, 고르는 질문이면 선택지(2~20개, 칸마다 빼기와 "선택지 추가").
 * "완료"는 화면의 목록만 바꾸고 서버에는 화면 아래 "저장"으로 보낸다. 받은 질문은 아래 "질문 삭제".
 * 신청을 받은 뒤의 받은 질문(locked)은 읽기만 한다: 칸을 모두 막고 그 까닭 한 줄, 완료 · 삭제가 없다
 */
export function QuestionSheet({
  editing,
  locked,
  onClose,
  onApply,
  onRemove,
}: {
  editing: { value: QuestionDraft; isNew: boolean } | null;
  locked: boolean;
  onClose: () => void;
  onApply: (value: QuestionDraft) => void;
  onRemove: (key: string) => void;
}) {
  return (
    <Sheet open={editing !== null} onOpenChange={(open) => !open && onClose()}>
      <AdaptiveSheetContent
        title={editing?.isNew ? '질문 추가' : '질문'}
        size="large"
      >
        {editing && (
          <QuestionForm
            key={editing.value.key}
            initial={editing.value}
            isNew={editing.isNew}
            locked={locked}
            onApply={onApply}
            onRemove={onRemove}
          />
        )}
      </AdaptiveSheetContent>
    </Sheet>
  );
}

function QuestionForm({
  initial,
  isNew,
  locked,
  onApply,
  onRemove,
}: {
  initial: QuestionDraft;
  isNew: boolean;
  locked: boolean;
  onApply: (value: QuestionDraft) => void;
  onRemove: (key: string) => void;
}) {
  const [value, setValue] = useState(initial);
  const [tried, setTried] = useState(false);
  const set = (patch: Partial<QuestionDraft>) =>
    setValue((current) => ({ ...current, ...patch }));
  const setOption = (index: number, text: string) =>
    set({
      options: value.options.map((option, at) =>
        at === index ? text : option,
      ),
    });
  const problem = draftProblem(value);
  const id = `question-${initial.key}`;
  return (
    <form
      className="flex flex-col gap-4 pb-1 pt-2"
      onSubmit={(event) => {
        event.preventDefault();
        setTried(true);
        if (!problem && !locked) onApply(value);
      }}
    >
      {locked && (
        <Text as="p" variant="caption" tone="muted" role="note">
          신청을 받기 시작해서 이 질문은 고칠 수 없어요
        </Text>
      )}
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor={`${id}-title`}>질문</FieldLabel>
          <Input
            id={`${id}-title`}
            value={value.title}
            onChange={(event) => set({ title: event.target.value })}
            maxLength={200}
            placeholder="예: 실명"
            disabled={locked}
            autoComplete="off"
          />
        </Field>
        {/* 잠긴 질문의 빈 설명은 칸을 두지 않는다 */}
        {!(locked && !value.description) && (
          <Field>
            <FieldLabel htmlFor={`${id}-description`}>설명</FieldLabel>
            <Textarea
              id={`${id}-description`}
              value={value.description}
              onChange={(event) => set({ description: event.target.value })}
              maxLength={1000}
              placeholder="선택"
              disabled={locked}
              className="min-h-[76px]"
            />
          </Field>
        )}
      </FieldGroup>

      <FieldGroup>
        <Field orientation="horizontal">
          <FieldLabel htmlFor={`${id}-kind`}>종류</FieldLabel>
          <NativeSelect
            id={`${id}-kind`}
            value={value.kind}
            disabled={locked}
            onChange={(event) =>
              setValue(withKind(value, event.target.value as QuestionKind))
            }
          >
            {Object.entries(KIND_NAMES).map(([kind, name]) => (
              <option key={kind} value={kind}>
                {name}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field orientation="horizontal">
          <FieldLabel htmlFor={`${id}-required`}>필수</FieldLabel>
          <Switch
            id={`${id}-required`}
            checked={value.required}
            disabled={locked}
            onCheckedChange={(required) => set({ required })}
          />
        </Field>
      </FieldGroup>

      {isChoiceKind(value.kind) && (
        <FieldSet className="min-w-0">
          <FieldLegend>선택지</FieldLegend>
          <FieldGroup>
            {value.options.map((option, index) => (
              // 선택지 칸은 글을 바꾸면 key가 흔들리므로 자리로 둔다(빼기는 그 자리 뒤를 당긴다)
              <Field key={index} orientation="horizontal">
                <Input
                  aria-label={`선택지 ${index + 1}`}
                  value={option}
                  onChange={(event) => setOption(index, event.target.value)}
                  maxLength={100}
                  disabled={locked}
                  autoComplete="off"
                />
                {!locked && value.options.length > 2 && (
                  <Button
                    type="button"
                    variant="plain"
                    size="icon-sm"
                    icon="close"
                    aria-label={`선택지 ${index + 1} 빼기`}
                    onClick={() =>
                      set({
                        options: value.options.filter((_, at) => at !== index),
                      })
                    }
                  />
                )}
              </Field>
            ))}
          </FieldGroup>
          {!locked && value.options.length < MAX_OPTIONS && (
            <Button
              type="button"
              variant="mint"
              size="sm"
              icon="add"
              className="self-start"
              onClick={() => set({ options: [...value.options, ''] })}
            >
              선택지 추가
            </Button>
          )}
        </FieldSet>
      )}

      {!locked && (
        <>
          {tried && problem && (
            <Text variant="caption" tone="destructive" role="alert">
              {problem}
            </Text>
          )}
          <Button type="submit" size="lg" block>
            완료
          </Button>
          {!isNew && (
            <Button
              type="button"
              variant="plain"
              className="text-destructive"
              onClick={() => onRemove(initial.key)}
            >
              질문 삭제
            </Button>
          )}
        </>
      )}
    </form>
  );
}
