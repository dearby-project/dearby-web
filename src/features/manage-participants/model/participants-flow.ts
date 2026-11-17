'use client';

import { useState } from 'react';
import {
  useDecide,
  useDecideConfirmation,
  useParticipant,
  useParticipants,
  type ApprovalStatus,
  type Participant,
} from '@/entities/participation';
import { useActivityTeams, useDecideTeam, type Team } from '@/entities/team';
import { ApiError, errorMessage } from '@/shared/api';
import { toast } from '@dearby/design-system';

/** 결정 실패 문장 */
function decideMessage(error: unknown) {
  if (error instanceof ApiError)
    switch (error.code) {
      case 'FULL':
        return '정원이 찼어요';
      case 'TEAM_NOT_APPLIED':
        return '지원하지 않은 팀이에요';
      case 'TRACK_FULL':
        return '이 사람의 트랙 정원이 찼어요. 트랙 정원을 늘리거나 트랙을 바꿔 주세요';
      case 'DECIDE_AS_TEAM':
        return '팀으로 지원한 사람은 팀 단위로 정해요. 목록의 팀 줄에서 정해 주세요';
      case 'APPLICATION_NOT_FOUND':
        return '신청을 찾지 못했어요. 취소했거나 탈퇴했어요';
      case 'USE_CONFIRMATION_REQUEST':
        return '참여 확인 요청은 확인 · 거절로 정해요. 목록을 다시 열어 주세요';
      case 'CONFIRMATION_REQUEST_NOT_FOUND':
        return '참여 확인 요청을 찾지 못했어요. 거뒀거나 탈퇴했어요';
    }
  return errorMessage(error, '바꾸지 못했어요. 다시 시도해 주세요');
}

/**
 * 참여자 화면(시안 ㉙-k · ㉙-k2)의 흐름: 신청자를 승인 상태로 나눠 탭으로 보이고(거절은 있을 때만), 줄을 누르면 시트에서 승인 · 거절 · 내보내기.
 * 결정하면 목록을 다시 받고 시트를 닫는다. 대기로 되돌리기는 서버에 없다
 */
export function useParticipantsFlow(activityId: string) {
  const list = useParticipants(activityId);
  const decide = useDecide(activityId);
  const decideConfirmation = useDecideConfirmation(activityId);
  // 팀에 든 신청자가 있을 때만 팀 이름 · 팀장을 받는다(서버 team.md "팀의 선발" · "신청자 목록의 팀")
  const hasTeams = (list.data ?? []).some(
    (participant) => participant.teamId || participant.currentTeamId,
  );
  const teams = useActivityTeams(activityId, { enabled: hasTeams });
  const decideTeam = useDecideTeam();
  const [teamRejecting, setTeamRejecting] = useState<Team | null>(null);
  const [tab, setTab] = useState<ApprovalStatus>('PENDING');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const all = list.data ?? [];
  // 참여 확인 요청(지난 활동 추가, 서버 participation.md): 회원이 이미 참여했다고 적은 것이라 선발 단계에 서지 않는다.
  // 확인을 기다리는 것과 거절한 것은 따로 보이고(위쪽 "참여 확인 요청"), 선발 표시 · 발표 · 승인 대기 목록에는 넣지 않는다
  const isWaitingRequest = (participant: Participant) =>
    participant.confirmationRequest === true &&
    participant.approvalStatus !== 'APPROVED';
  const confirmations = all.filter(isWaitingRequest);
  const items = all.filter((participant) => !isWaitingRequest(participant));
  const count = (status: ApprovalStatus) =>
    items.filter((participant) => participant.approvalStatus === status).length;
  const selected = all.find((participant) => participant.userId === selectedId);
  // 고른 사람의 지원서 답(GET …/participants/{userId}). 시트를 열 때만 받는다
  const detail = useParticipant(activityId, selected ? selectedId : null);
  return {
    loading: list.isPending,
    failed: list.isError && !list.data,
    forbidden: list.error instanceof ApiError && list.error.status === 403,
    retry: () => void list.refetch(),
    items,
    /** 확인을 기다리는(또는 거절한) 참여 확인 요청, 신청 순 */
    confirmations,
    tab,
    setTab,
    counts: {
      PENDING: count('PENDING'),
      APPROVED: count('APPROVED'),
      REJECTED: count('REJECTED'),
    },
    shown: items.filter((participant) => participant.approvalStatus === tab),
    /**
     * 줄을 묶을 팀(서버 #281 "신청자 목록의 팀"): 선발(승인 대기 · 거절)은 팀으로 지원한 묶음 teamId, 참여 중은 지금 든 팀 currentTeamId
     * (활동 안에서 꾸린 팀 · 호스트가 나눈 팀 · 옮긴 팀). currentTeamId를 모르는 옛 서버는 teamId
     */
    teamOf: (participant: Participant) =>
      tab === 'APPROVED' && participant.currentTeamId !== undefined
        ? participant.currentTeamId
        : (participant.teamId ?? null),
    selected,
    answers: detail.data?.answers,
    answersLoading: detail.isPending && selected !== undefined,
    answersFailed: detail.isError,
    select: (participant: Participant | null) => {
      decide.reset();
      decideConfirmation.reset();
      setSelectedId(participant?.userId ?? null);
    },
    deciding: decide.isPending || decideConfirmation.isPending,
    decideError:
      decide.error || decideConfirmation.error
        ? decideMessage(decide.error ?? decideConfirmation.error)
        : undefined,
    /** 참여 확인 요청 확인 · 거절. 수료는 호스트가 정한다(요청한 수료를 처음 값으로 보여 준다) */
    decideConfirmation: (
      status: 'APPROVED' | 'REJECTED',
      completed: boolean | undefined,
    ) =>
      selected &&
      decideConfirmation.mutate(
        { participantId: selected.userId, status, completed },
        {
          onSuccess: () => {
            toast(
              status === 'APPROVED'
                ? '참여를 확인했어요'
                : '참여 확인을 거절했어요',
            );
            setSelectedId(null);
          },
        },
      ),
    /** 팀 id → 팀(이름 · 팀원 · 팀장) */
    teams: new Map((teams.data ?? []).map((team) => [team.id, team])),
    decidingTeam: decideTeam.isPending,
    decideTeamError: decideTeam.error
      ? decideMessage(decideTeam.error)
      : undefined,
    /** 팀 승인은 바로, 거절은 확인 창에서 묻는다 */
    approveTeam: (team: Team) => {
      decideTeam.reset();
      decideTeam.mutate(
        { teamId: team.id, status: 'APPROVED' },
        {
          onSuccess: () => toast(`${team.name} 팀을 승인했어요`),
          onError: (error) => toast.error(decideMessage(error)),
        },
      );
    },
    teamRejecting,
    openTeamReject: (team: Team | null) => {
      decideTeam.reset();
      setTeamRejecting(team);
    },
    rejectTeam: () =>
      teamRejecting &&
      decideTeam.mutate(
        { teamId: teamRejecting.id, status: 'REJECTED' },
        {
          onSuccess: () => {
            toast(`${teamRejecting.name} 팀을 거절했어요`);
            setTeamRejecting(null);
          },
        },
      ),
    decide: (status: 'APPROVED' | 'REJECTED') =>
      selected &&
      decide.mutate(
        { participantId: selected.userId, status },
        { onSuccess: () => setSelectedId(null) },
      ),
  };
}

export type ParticipantsFlow = ReturnType<typeof useParticipantsFlow>;
