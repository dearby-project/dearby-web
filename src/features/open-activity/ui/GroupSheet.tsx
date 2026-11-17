'use client';

import { useState } from 'react';
import {
  Button,
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  Input,
  Sheet,
  Text,
} from '@dearby/design-system';
import { AdaptiveSheetContent, NativeSelect } from '@/shared/ui';
import {
  MODE_NAMES,
  groupProblem,
  newTrack,
  type GroupMode,
  type GroupValue,
} from '../lib/edit-body';

/** 구분 하나에 둘 수 있는 트랙(서버 1~20개) */
const TRACK_MAX = 20;

/** 방식마다 한 줄 안내(계약 02 "참가자의 트랙을 정하는 방식") */
const MODE_HINTS: Record<GroupMode, string> = {
  APPLY: '지원자가 지원하면서 트랙 하나를 골라요',
  ASSIGN: '호스트가 확정된 참가자를 트랙에 넣어요',
  PICK: '참가자는 트랙에 속하지 않고 시간표 항목을 골라 담아요. 일정을 붙일 수 없어요',
};

/**
 * 구분 시트(활동 고치기): 이름 · 방식(지원할 때 고름 · 호스트가 배정 · 골라 담기) · 트랙 이름 목록(더하기 · 빼기) → 완료,
 * 받은 구분은 아래 "구분 삭제". 화면 안의 값만 바꾸고 저장은 활동 고치기의 저장이 한다.
 * 트랙을 빼면 그 트랙을 붙인 일정에서 트랙이 떨어진다(계약 02). 정원 · 가리기는 ⋯ "트랙 정원 · 가리기"가 따로 저장한다
 */
export function GroupSheet({
  editing,
  others,
  onOpenChange,
  onSave,
  onRemove,
}: {
  editing: { value: GroupValue; isNew: boolean } | null;
  /** 이름이 겹치는지 볼 다른 구분 */
  others: GroupValue[];
  onOpenChange: (open: boolean) => void;
  onSave: (value: GroupValue) => void;
  onRemove: (key: string) => void;
}) {
  return (
    <Sheet open={editing !== null} onOpenChange={onOpenChange}>
      <AdaptiveSheetContent
        title={editing?.isNew ? '구분 추가' : '구분'}
        size="large"
      >
        {editing && (
          <GroupForm
            key={editing.value.key}
            initial={editing.value}
            isNew={editing.isNew}
            others={others.filter((other) => other.key !== editing.value.key)}
            onSave={onSave}
            onRemove={onRemove}
          />
        )}
      </AdaptiveSheetContent>
    </Sheet>
  );
}

function GroupForm({
  initial,
  isNew,
  others,
  onSave,
  onRemove,
}: {
  initial: GroupValue;
  isNew: boolean;
  others: GroupValue[];
  onSave: (value: GroupValue) => void;
  onRemove: (key: string) => void;
}) {
  const [value, setValue] = useState(initial);
  const [tried, setTried] = useState(false);
  const problem = groupProblem(value, others);
  const setTrack = (key: string, name: string) =>
    setValue((current) => ({
      ...current,
      tracks: current.tracks.map((track) =>
        track.key === key ? { ...track, name } : track,
      ),
    }));
  return (
    <form
      className="flex flex-col gap-4 pb-1 pt-2"
      onSubmit={(event) => {
        event.preventDefault();
        setTried(true);
        if (!problem) onSave(value);
      }}
    >
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="group-name">이름</FieldLabel>
          <Input
            id="group-name"
            value={value.name}
            onChange={(event) =>
              setValue((current) => ({ ...current, name: event.target.value }))
            }
            maxLength={20}
            placeholder="캠퍼스, 트랙, 반"
            autoComplete="off"
          />
        </Field>
        <Field orientation="horizontal">
          <FieldLabel htmlFor="group-mode">방식</FieldLabel>
          <NativeSelect
            id="group-mode"
            value={value.mode}
            onChange={(event) =>
              setValue((current) => ({
                ...current,
                mode: event.target.value as GroupMode,
              }))
            }
          >
            {Object.entries(MODE_NAMES).map(([mode, name]) => (
              <option key={mode} value={mode}>
                {name}
              </option>
            ))}
          </NativeSelect>
        </Field>
      </FieldGroup>
      <Text as="p" variant="caption" tone="muted" className="-mt-2 px-1">
        {MODE_HINTS[value.mode]}
      </Text>

      <FieldSet className="min-w-0">
        <FieldLegend>트랙</FieldLegend>
        <FieldGroup>
          {value.tracks.map((track, index) => (
            <Field key={track.key}>
              <FieldLabel
                htmlFor={`group-track-${track.key}`}
                className="sr-only"
              >
                {index + 1}번째 트랙
              </FieldLabel>
              <div className="flex items-center gap-1">
                <Input
                  id={`group-track-${track.key}`}
                  value={track.name}
                  onChange={(event) => setTrack(track.key, event.target.value)}
                  maxLength={30}
                  placeholder="트랙 이름"
                  autoComplete="off"
                />
                {value.tracks.length > 1 && (
                  <Button
                    type="button"
                    variant="plain"
                    size="icon-sm"
                    icon="close"
                    aria-label={`${track.name.trim() || `${index + 1}번째 트랙`} 빼기`}
                    onClick={() =>
                      setValue((current) => ({
                        ...current,
                        tracks: current.tracks.filter(
                          (item) => item.key !== track.key,
                        ),
                      }))
                    }
                  />
                )}
              </div>
            </Field>
          ))}
        </FieldGroup>
        {value.tracks.length < TRACK_MAX && (
          <Button
            type="button"
            variant="mint"
            size="sm"
            icon="add"
            className="self-start"
            onClick={() =>
              setValue((current) => ({
                ...current,
                tracks: [...current.tracks, newTrack()],
              }))
            }
          >
            트랙 추가
          </Button>
        )}
        {!isNew && (
          <FieldDescription>
            트랙을 빼면 그 트랙을 붙인 일정은 모두의 일정이 되고, 그 트랙을 고른
            참가자의 선택은 지워져요
          </FieldDescription>
        )}
      </FieldSet>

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
          구분 삭제
        </Button>
      )}
    </form>
  );
}
