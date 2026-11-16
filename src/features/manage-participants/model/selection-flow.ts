'use client';

import { useState } from 'react';
import { toast } from '@dearby/design-system';
import {
  useActivityPermissions,
  type ActivityRecord,
} from '@/entities/activity';
import {
  useAnnounce,
  useAnnouncePreview,
  useCompleteAll,
  useMarkStage,
  useSetCompletion,
  useSelectionSetting,
  useSetResultNotice,
  type Participant,
  type ResultNotice,
  type StageMark,
} from '@/entities/participation';
import { ApiError, errorMessage } from '@/shared/api';
import { announceText, previewOf, type StageGroup } from '../lib/selection';

/** 표시 · 발표 실패 문장 */
function selectionMessage(error: unknown) {
  if (error instanceof ApiError)
    switch (error.code) {
      case 'FULL':
        return '확정되는 사람이 정원보다 많아요. 정원을 늘리거나 통과 표시를 줄여 주세요';
      case 'TRACK_FULL':
        return '확정되는 사람이 트랙 정원보다 많아요. 트랙 정원을 늘리거나 통과 표시를 줄여 주세요';
      case 'NOT_AT_STAGE':
        return '그 사이 단계가 바뀐 지원자가 있어요. 목록을 다시 불러왔어요';
      case 'NOT_CONFIRMED':
        return '참여가 확정된 사람만 수료로 표시할 수 있어요';
      case 'PROGRAM_NOT_STARTED':
        return '활동 기간이 시작한 뒤에 수료를 표시할 수 있어요';
      case 'NOT_PROGRAM':
        return '이벤트에는 수료가 없어요';
    }
  return errorMessage(error, '바꾸지 못했어요. 다시 시도해 주세요');
}

/**
 * 참여자 화면의 선발 결과(서버 docs/api/participation.md "선발 결과 발표"): 결과를 알리는 방식(바로 알림 · 한꺼번에 발표),
 * 대기 중인 지원자를 지금 단계로 묶어 통과 · 탈락 표시(한 사람은 시트에서, 여러 명은 "여러 명 표시"로 골라 아래 막대에서),
 * 한꺼번에 발표면 단계마다 "발표하기"(트랙을 골라 그 트랙만, 누르기 전에 다음 단계 · 확정 · 탈락 수를 보이고 확인).
 * 바로 알림이고 단계가 하나뿐인 활동은 표시 없이 지금처럼 승인 · 거절로 정한다. 선발 설정이 없는 서버(404)면 아무것도 그리지 않는다
 */
export function useSelectionFlow(
  activityId: string,
  activity: ActivityRecord | undefined,
  participants: Participant[],
) {
  const permissions = useActivityPermissions(activityId).data?.permissions;
  const canEdit = permissions?.includes('activity.edit') ?? false;
  const canDecide = permissions?.includes('participant.decide') ?? false;
  const setting = useSelectionSetting(activityId);
  const setNotice = useSetResultNotice(activityId);
  const mark = useMarkStage(activityId);
  const announce = useAnnounce(activityId);
  const completion = useSetCompletion(activityId);
  const completeAll = useCompleteAll(activityId);
  const [completingAll, setCompletingAll] = useState(false);
  const [picking, setPicking] = useState<{
    stageId: string | null;
    ids: string[];
  } | null>(null);
  const [announcing, setAnnouncing] = useState<StageGroup | null>(null);
  const [tracks, setTracks] = useState<Record<string, string>>({});

  const notice = setting.data?.resultNotice ?? 'IMMEDIATE';
  const stages = setting.data?.stages ?? [];
  const pending = participants.filter(
    (participant) => participant.approvalStatus === 'PENDING',
  );
  // 단계마다 묶음. 단계를 적지 않은 활동은 이름 없는 묶음 하나
  const groups: StageGroup[] =
    stages.length > 0
      ? stages.map((stage, index) => ({
          stageId: stage.id,
          name: stage.name,
          last: index === stages.length - 1,
          people: pending.filter(
            (participant) =>
              participant.selection?.currentStage?.id === stage.id,
          ),
        }))
      : [{ stageId: null, name: null, last: true, people: pending }];
  const trackGroups = (activity?.trackGroups ?? []).filter(
    (group) => group.tracks.length > 1,
  );
  const chosenTracks = Object.values(tracks).filter(Boolean);
  const serverPreview = useAnnouncePreview(
    activityId,
    announcing?.stageId ?? null,
    chosenTracks,
    { enabled: announcing !== null },
  );
  const localPreview = announcing
    ? previewOf(announcing, chosenTracks)
    : undefined;

  const markError = mark.error ? selectionMessage(mark.error) : undefined;
  const refetchOnStale = (error: unknown) => {
    if (error instanceof ApiError && error.code === 'NOT_AT_STAGE')
      void setting.refetch();
  };

  return {
    /** 선발 설정을 받았는지(옛 서버 · 권한 없음이면 선발 도구를 그리지 않는다) */
    available: setting.data !== undefined,
    canEdit,
    canDecide,
    notice,
    setNotice: (value: ResultNotice) =>
      setNotice.mutate(value, {
        onSuccess: () =>
          toast(
            value === 'BATCH'
              ? '이제 발표하기를 눌러야 결과를 알려요'
              : '이제 표시하면 바로 알려요',
          ),
        onError: (error) =>
          toast(errorMessage(error, '바꾸지 못했어요. 다시 시도해 주세요')),
      }),
    /** 표시로 정하는지. 바로 알림이고 단계가 하나뿐이면 승인 · 거절로 정한다 */
    usesMarks: notice === 'BATCH' || stages.length > 0,
    hasStages: stages.length > 0,
    groups,
    trackGroups,
    /** 트랙 정원 줄의 이름을 찾는 모든 구분(항목 하나뿐인 구분 포함) */
    allTrackGroups: activity?.trackGroups ?? [],

    picking,
    startPick: (stageId: string | null) => {
      mark.reset();
      setPicking({ stageId, ids: [] });
    },
    togglePick: (userId: string) =>
      setPicking(
        (current) =>
          current && {
            ...current,
            ids: current.ids.includes(userId)
              ? current.ids.filter((id) => id !== userId)
              : [...current.ids, userId],
          },
      ),
    cancelPick: () => setPicking(null),
    marking: mark.isPending,
    markError,
    /** 여러 명 표시(고른 사람들) */
    markPicked: (outcome: StageMark | null) =>
      picking &&
      picking.ids.length > 0 &&
      mark.mutate(
        { stageId: picking.stageId, userIds: picking.ids, outcome },
        {
          onSuccess: () => {
            setPicking(null);
            toast(
              notice === 'IMMEDIATE' && outcome
                ? `${picking.ids.length}명에게 결과를 알렸어요`
                : `${picking.ids.length}명을 표시했어요`,
            );
          },
          onError: refetchOnStale,
        },
      ),
    /** 한 사람 표시(시트) */
    markOne: (
      participant: Participant,
      outcome: StageMark | null,
      onDone: () => void,
    ) =>
      mark.mutate(
        {
          stageId: participant.selection?.currentStage?.id ?? null,
          userIds: [participant.userId],
          outcome,
        },
        {
          onSuccess: () => {
            onDone();
            if (notice === 'IMMEDIATE' && outcome) toast('결과를 알렸어요');
          },
          onError: refetchOnStale,
        },
      ),
    resetMark: () => mark.reset(),

    /** 수료(V61): 프로그램(이벤트가 아님)에서 participant.decide가 있을 때 참여 중인 사람에게 */
    canComplete: canDecide && activity?.program.mode !== 'EVENT',
    completing: completion.isPending,
    completionError: completion.error
      ? selectionMessage(completion.error)
      : undefined,
    setCompleted: (userId: string, done: boolean, onDone: () => void) =>
      completion.mutate(
        { userId, done },
        {
          onSuccess: () => {
            onDone();
            toast(done ? '수료로 표시했어요' : '수료 표시를 지웠어요');
          },
        },
      ),
    resetCompletion: () => completion.reset(),
    /** 수료 표시하지 않은 참여 중인 사람 수(한꺼번에 표시 확인 대화상자) */
    uncompleted: participants.filter(
      (participant) =>
        participant.approvalStatus === 'APPROVED' && !participant.completedAt,
    ).length,
    completingAll,
    openCompleteAll: () => {
      completeAll.reset();
      setCompletingAll(true);
    },
    setCompletingAll,
    completeAllPending: completeAll.isPending,
    completeAllError: completeAll.error
      ? selectionMessage(completeAll.error)
      : undefined,
    completeAll: () =>
      completeAll.mutate([], {
        onSuccess: (result) => {
          setCompletingAll(false);
          toast(`${result?.totalCount ?? 0}명을 수료로 표시했어요`);
        },
      }),

    announcing,
    openAnnounce: (group: StageGroup) => {
      announce.reset();
      setTracks({});
      setAnnouncing(group);
    },
    closeAnnounce: () => setAnnouncing(null),
    tracks,
    setTrack: (groupId: string, trackId: string) =>
      setTracks((current) => ({ ...current, [groupId]: trackId })),
    /** 미리 보기: 서버가 센 수(#259), 받지 못하면 화면이 센 수. 표시하지 않은 사람 수는 화면이 센다 */
    preview:
      localPreview &&
      (serverPreview.data
        ? { ...serverPreview.data, unmarked: localPreview.unmarked }
        : {
            ...localPreview,
            overCapacity: false,
            overTrackCapacity: false,
            tracks: [],
            capacity: null,
            approvedAfter: null,
          }),
    previewLoading: announcing !== null && serverPreview.isPending,
    announcingNow: announce.isPending,
    announceError: announce.error
      ? selectionMessage(announce.error)
      : undefined,
    announce: () =>
      announcing &&
      announce.mutate(
        { stageId: announcing.stageId, trackIds: chosenTracks },
        {
          onSuccess: (result) => {
            setAnnouncing(null);
            toast(announceText(result));
          },
          onError: refetchOnStale,
        },
      ),
  };
}

export type SelectionFlow = ReturnType<typeof useSelectionFlow>;
