'use client';

import { useState, type FormEvent } from 'react';
import {
  Button,
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  Input,
  ListGroup,
  ListRow,
  Sheet,
  Switch,
  Text,
  toast,
} from '@dearby/design-system';
import {
  useUpdateTrackSettings,
  type ActivityRecord,
} from '@/entities/activity';
import { errorMessage } from '@/shared/api';
import { AdaptiveSheetContent } from '@/shared/ui';
import type { ActivityHost } from '../model/activity-host';

/** 트랙 정원 한도(서버 1~10000) */
const CAPACITY_MAX = 10000;

/**
 * 트랙 정원 · 가리기(서버 #272 PUT …/track-settings, 계약 02 "트랙마다 정원" · "다른 트랙의 일정 가리기"): 참가자가 트랙에 속하는 구분마다
 * "다른 트랙의 일정 가리기" 스위치, "지원할 때 고름" 구분은 항목마다 정원 칸(비우면 없음). 골라 담기 구분은 둘 다 없어 보이지 않는다.
 * 활동 고치기와 따로 저장한다(활동 본문에는 이 칸이 없다)
 */
export function TrackSettingsSheet({
  activity,
  host,
}: {
  activity: ActivityRecord;
  host: ActivityHost;
}) {
  return (
    <Sheet open={host.trackSetting} onOpenChange={host.setTrackSetting}>
      <AdaptiveSheetContent title="트랙 정원 · 가리기" size="large">
        {host.trackSetting && (
          <TrackSettingsForm
            activity={activity}
            onDone={() => host.setTrackSetting(false)}
          />
        )}
      </AdaptiveSheetContent>
    </Sheet>
  );
}

function TrackSettingsForm({
  activity,
  onDone,
}: {
  activity: ActivityRecord;
  onDone: () => void;
}) {
  const save = useUpdateTrackSettings(activity.id);
  const groups = activity.trackGroups.filter(
    (group) => (group.mode ?? 'APPLY') !== 'PICK' && group.tracks.length > 0,
  );
  const [hide, setHide] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(
      groups.map((group) => [group.id, group.hideOtherTracks ?? false]),
    ),
  );
  // 칸의 글자 그대로(비우면 정원 없음)
  const [capacity, setCapacity] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      groups.flatMap((group) =>
        group.tracks.map((track) => [
          track.id,
          track.capacity == null ? '' : String(track.capacity),
        ]),
      ),
    ),
  );
  const invalid = (value: string) => {
    if (value.trim() === '') return false;
    const number = Number(value);
    return !Number.isInteger(number) || number < 1 || number > CAPACITY_MAX;
  };
  const hasInvalid = groups.some(
    (group) =>
      (group.mode ?? 'APPLY') === 'APPLY' &&
      group.tracks.some((track) => invalid(capacity[track.id] ?? '')),
  );

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (hasInvalid || save.isPending) return;
    save.mutate(
      {
        // 통째로 바꾸기: 골라 담기 구분은 빼면 가리기가 꺼진 채다
        trackGroups: groups.map((group) => ({
          id: group.id,
          hideOtherTracks: hide[group.id] ?? false,
          ...((group.mode ?? 'APPLY') === 'APPLY' && {
            tracks: group.tracks.map((track) => {
              const value = (capacity[track.id] ?? '').trim();
              return { id: track.id, capacity: value ? Number(value) : null };
            }),
          }),
        })),
      },
      {
        onSuccess: () => {
          toast('트랙 설정을 저장했어요');
          onDone();
        },
      },
    );
  };

  return (
    <form
      onSubmit={submit}
      noValidate
      className="flex flex-col gap-4 pb-1 pt-2"
    >
      <Text as="p" variant="body" tone="muted">
        정원은 참여가 확정된 수로 세고, 차면 그 트랙으로는 더 확정할 수 없어요.
        활동 전체 정원과 따로 봐요
      </Text>
      {groups.map((group) => {
        const apply = (group.mode ?? 'APPLY') === 'APPLY';
        return (
          <section key={group.id} className="flex flex-col gap-2">
            <ListGroup title={group.name} className="mt-0">
              <ListRow
                title="다른 트랙의 일정 가리기"
                subtitle="확정된 참가자는 자기 트랙 일정만 봐요"
                trailing={
                  <Switch
                    aria-label={`${group.name} 다른 트랙의 일정 가리기`}
                    checked={hide[group.id] ?? false}
                    onCheckedChange={(on) =>
                      setHide((current) => ({ ...current, [group.id]: on }))
                    }
                  />
                }
              />
            </ListGroup>
            {/* 정원 칸은 활동 폼의 정원 칸과 같은 모양(가로 칸, 비우면 제한 없음) */}
            {apply && (
              <FieldGroup>
                {group.tracks.map((track) => {
                  const value = capacity[track.id] ?? '';
                  const bad = invalid(value);
                  const id = `track-capacity-${track.id}`;
                  return (
                    <Field
                      key={track.id}
                      orientation="horizontal"
                      data-invalid={bad || undefined}
                    >
                      <FieldLabel htmlFor={id}>{track.name} 정원</FieldLabel>
                      <div className="flex items-center gap-1">
                        <Input
                          id={id}
                          type="number"
                          inputMode="numeric"
                          min={1}
                          max={CAPACITY_MAX}
                          step={1}
                          value={value}
                          placeholder="제한 없음"
                          aria-invalid={bad || undefined}
                          aria-describedby={bad ? `${id}-error` : undefined}
                          className="w-28 text-right [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                          onChange={(event) =>
                            setCapacity((current) => ({
                              ...current,
                              [track.id]: event.target.value,
                            }))
                          }
                        />
                        <Text as="span" variant="body" tone="muted">
                          명
                        </Text>
                      </div>
                      {bad && (
                        <FieldError id={`${id}-error`}>
                          1~{CAPACITY_MAX.toLocaleString('ko-KR')}명으로 넣어
                          주세요
                        </FieldError>
                      )}
                    </Field>
                  );
                })}
              </FieldGroup>
            )}
          </section>
        );
      })}
      {groups.some((group) => group.mode === 'ASSIGN') && (
        <Text as="p" variant="caption" tone="muted">
          호스트가 배정하는 구분에는 정원이 없어요
        </Text>
      )}
      {save.error && (
        <Text variant="caption" tone="destructive" role="alert">
          {errorMessage(save.error, '저장하지 못했어요. 다시 시도해 주세요')}
        </Text>
      )}
      <Button
        type="submit"
        size="lg"
        block
        disabled={hasInvalid || save.isPending}
        aria-busy={save.isPending || undefined}
      >
        저장
      </Button>
    </form>
  );
}
