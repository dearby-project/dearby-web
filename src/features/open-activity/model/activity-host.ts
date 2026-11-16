'use client';

import { toast } from '@dearby/design-system';
import {
  joinsInApp,
  useActivityPermissions,
  useCloseActivity,
  type ActivityRecord,
} from '@/entities/activity';
import { useState } from 'react';
import { useContactShare, useSetContactShare } from '@/entities/contact-share';
import { useParticipants } from '@/entities/participation';
import { errorMessage } from '@/shared/api';

/**
 * 회차 상세의 개설자 보기(시안 ㉙-d ⋯, 받는 동안은 activity가 없다): activity.edit이 있으면 모집 닫기 · 다시 열기
 * (PUT · DELETE /v1/activities/{id}/closed, 다시 열 수 있어 묻지 않고 바로 하고 토스트로 알린다).
 * activity.edit이 있으면 연락처 공유 켜기 · 끄기(GET · PUT …/contact-share)와 관련 활동 고르기(시트), 트랙 정원 · 가리기(시트). 앱 참여 활동에서 activity.edit이 있으면 지원서 질문 화면으로 가는 메뉴, participant.view가 있으면 참여자 화면으로 가는 메뉴와, 정원 줄에 쓸 승인된 수(#127 "n / m명")
 */
export function useActivityHost(activity: ActivityRecord | undefined) {
  const id = activity?.id ?? '';
  const { data } = useActivityPermissions(id);
  const permissions = data?.permissions ?? [];
  const canView =
    activity !== undefined &&
    joinsInApp(activity) &&
    permissions.includes('participant.view');
  const participants = useParticipants(id, { enabled: canView });
  const close = useCloseActivity(id);
  const closed = activity?.closedAt != null;
  const canEdit = permissions.includes('activity.edit');
  // 연락처 공유(contact-share.md): 호스트가 켜야 확정된 참가자끼리 목록을 본다
  const share = useContactShare(id, { enabled: canEdit });
  const setShare = useSetContactShare(id);
  const [relating, setRelating] = useState(false);
  const [trackSetting, setTrackSetting] = useState(false);
  const [teamSetting, setTeamSetting] = useState(false);
  return {
    contactShareOn: share.data?.enabled ?? false,
    toggleContactShare: () =>
      setShare.mutate(!(share.data?.enabled ?? false), {
        onSuccess: (setting) =>
          toast(
            setting.enabled
              ? '연락처 공유를 켰어요. 참가자가 켜면 서로 보여요'
              : '연락처 공유를 껐어요',
          ),
        onError: (error) =>
          toast(errorMessage(error, '바꾸지 못했어요. 다시 시도해 주세요')),
      }),
    /** 관련 활동 고르기 시트 */
    relating,
    setRelating,
    /** 트랙 정원 · 가리기 시트(서버 #272). 참가자가 트랙에 속하는 구분(지원할 때 고름 · 호스트가 배정)이 있어야 둔다 */
    trackSetting,
    setTrackSetting,
    /** 팀 설정 시트(서버 team.md "팀 설정"). 앱에서 신청받는 활동만 팀을 받는다 */
    teamSetting,
    setTeamSetting,
    canSetTeams: activity !== undefined && joinsInApp(activity) && canEdit,
    /** 팀 나누기 화면(participant.decide) */
    canManageTeams:
      activity !== undefined &&
      joinsInApp(activity) &&
      permissions.includes('participant.decide'),
    canSetTracks:
      canEdit &&
      (activity?.trackGroups ?? []).some(
        (group) =>
          (group.mode ?? 'APPLY') !== 'PICK' && group.tracks.length > 0,
      ),
    canEdit,
    // 지원서 질문은 앱에서 신청받는 활동에만 둔다(바깥 링크 활동은 서버 409 NOT_APP_JOIN)
    // 챕터와 과제는 프로그램에만(이벤트는 없다). 챕터는 activity.edit, 과제는 assignment.manage
    canManageAssignments:
      activity !== undefined &&
      activity.program.mode !== 'EVENT' &&
      (canEdit || permissions.includes('assignment.manage')),
    canEditQuestions: activity !== undefined && joinsInApp(activity) && canEdit,
    canViewParticipants: canView,
    approved: participants.data?.filter(
      (participant) => participant.approvalStatus === 'APPROVED',
    ).length,
    closed,
    toggling: close.isPending,
    toggleClosed: () =>
      close.mutate(!closed, {
        onSuccess: () =>
          toast(closed ? '모집을 다시 열었어요' : '모집을 닫았어요'),
        onError: (error) =>
          toast(errorMessage(error, '바꾸지 못했어요. 다시 시도해 주세요')),
      }),
  };
}

export type ActivityHost = ReturnType<typeof useActivityHost>;
