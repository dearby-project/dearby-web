'use client';

import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import { authorizedFetch, useSession } from '@/entities/session';
import { ApiError } from '@/shared/api';
import type { AnswerInput } from '@/entities/participation';
import type {
  Team,
  TeamInvitation,
  TeamRecordResult,
  TeamSettings,
  TeamSettingsBody,
} from '../model/types';

// 팀 API(dearby-server docs/api/team.md). 볼 수 없는 팀 · 초대는 없는 것과 같은 404다

const useUserId = () =>
  useSession((state) =>
    state.status === 'signedIn' ? (state.user?.id ?? null) : null,
  );
const activityPath = (id: string) =>
  `/v1/activities/${encodeURIComponent(id)}` as const;
const teamPath = (id: string) => `/v1/teams/${encodeURIComponent(id)}` as const;

const settingsKey = (activityId: string) => ['team-settings', activityId];
const myTeamKey = (activityId: string, userId: string | null) => [
  'teams',
  'mine',
  activityId,
  userId,
];
const invitationsKey = (userId: string | null) => [
  'teams',
  'invitations',
  userId,
];

/** 팀 쪽이 바뀐 뒤 다시 받을 것: 팀 · 초대함 · 내 활동(팀으로 지원하면 내 신청이 생긴다) · 신청자 목록 */
function refreshTeams(queryClient: QueryClient) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: ['teams'] }),
    queryClient.invalidateQueries({ queryKey: ['my-activities'] }),
    queryClient.invalidateQueries({ queryKey: ['participants'] }),
  ]);
}

/** 팀 설정(누구나). 팀 설정이 없는 옛 서버(404)면 개인 지원으로 본다 */
export function useTeamSettings(
  activityId: string,
  { enabled = true }: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: settingsKey(activityId),
    queryFn: async (): Promise<TeamSettings> => {
      try {
        return await authorizedFetch<TeamSettings>(
          `${activityPath(activityId)}/team-settings`,
        );
      } catch (error) {
        if (error instanceof ApiError && error.status === 404)
          return {
            applyMode: 'INDIVIDUAL',
            minMembers: null,
            maxMembers: null,
            inActivity: false,
            formation: { from: null, to: null },
          };
        throw error;
      }
    },
    enabled: enabled && activityId !== '',
  });
}

/** 팀 설정 바꾸기(PUT …/team-settings, activity.edit, 통째로 바꾸기) */
export function useSaveTeamSettings(activityId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: TeamSettingsBody) =>
      authorizedFetch<TeamSettings>(
        `${activityPath(activityId)}/team-settings`,
        { method: 'PUT', body },
      ),
    onSuccess: (settings) =>
      queryClient.setQueryData(settingsKey(activityId), settings),
  });
}

/** 활동의 팀 목록(호스트, 활동 안 팀 꾸리기 기간의 확정된 참가자) */
export function useActivityTeams(
  activityId: string,
  { enabled = true }: { enabled?: boolean } = {},
) {
  const userId = useUserId();
  return useQuery({
    queryKey: ['teams', 'activity', activityId, userId],
    queryFn: async () =>
      (
        await authorizedFetch<{ items: Team[] }>(
          `${activityPath(activityId)}/teams`,
        )
      ).items,
    enabled: enabled && userId !== null,
  });
}

/** 팀 단위 승인 · 거절(PUT /v1/teams/{id}/approval, participant.decide). 그 팀으로 낸 신청이 모두 바뀐다 */
export function useDecideTeam() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      teamId,
      status,
    }: {
      teamId: string;
      status: 'APPROVED' | 'REJECTED';
    }) =>
      authorizedFetch<unknown>(`${teamPath(teamId)}/approval`, {
        method: 'PUT',
        body: { status },
      }),
    onSuccess: () => refreshTeams(queryClient),
  });
}

/** 그 활동에서 내가 든 팀(없으면 null) */
export function useMyTeam(
  activityId: string,
  { enabled = true }: { enabled?: boolean } = {},
) {
  const userId = useUserId();
  return useQuery({
    queryKey: myTeamKey(activityId, userId),
    queryFn: async () => {
      try {
        return await authorizedFetch<Team>(
          `/v1/my-teams/${encodeURIComponent(activityId)}`,
        );
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) return null;
        throw error;
      }
    },
    enabled: enabled && userId !== null && activityId !== '',
  });
}

/** 팀 하나(팀원, 기다리는 초대를 받은 사람, 호스트) */
export function useTeam(teamId: string | null) {
  const userId = useUserId();
  return useQuery({
    queryKey: ['teams', 'one', teamId, userId],
    queryFn: () => authorizedFetch<Team>(teamPath(teamId ?? '')),
    enabled: teamId !== null && userId !== null,
  });
}

/** 팀 만들기(POST …/teams). 만든 사람이 팀장이다 */
export function useCreateTeam(activityId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { name: string; intro: string | null }) =>
      authorizedFetch<Team>(`${activityPath(activityId)}/teams`, {
        method: 'POST',
        body,
      }),
    onSuccess: () => refreshTeams(queryClient),
  });
}

/** 팀이 하는 일(팀장 · 팀원): 이름 · 소개, 해체, 팀장 넘기기, 내보내기 · 나가기, 초대, 팀으로 지원 · 취소 */
export function useTeamActions(teamId: string) {
  const queryClient = useQueryClient();
  const done = () => refreshTeams(queryClient);
  return {
    update: useMutation({
      mutationFn: (body: { name: string; intro: string | null }) =>
        authorizedFetch<Team>(teamPath(teamId), { method: 'PUT', body }),
      onSuccess: done,
    }),
    disband: useMutation({
      mutationFn: () =>
        authorizedFetch<void>(teamPath(teamId), { method: 'DELETE' }),
      onSuccess: done,
    }),
    transfer: useMutation({
      mutationFn: (userId: string) =>
        authorizedFetch<Team>(`${teamPath(teamId)}/leader`, {
          method: 'PUT',
          body: { userId },
        }),
      onSuccess: done,
    }),
    /** 내보내기(팀장) · 나가기(본인). 마감 뒤 팀장이 나가면 successor로 넘긴다 */
    remove: useMutation({
      mutationFn: ({
        userId,
        successor,
      }: {
        userId: string;
        successor?: string;
      }) =>
        authorizedFetch<void>(
          `${teamPath(teamId)}/members/${encodeURIComponent(userId)}${
            successor ? `?successor=${encodeURIComponent(successor)}` : ''
          }`,
          { method: 'DELETE' },
        ),
      onSuccess: done,
    }),
    invite: useMutation({
      mutationFn: (body: { handle: string; message: string | null }) =>
        authorizedFetch<TeamInvitation>(`${teamPath(teamId)}/invitations`, {
          method: 'POST',
          body,
        }),
      onSuccess: done,
    }),
    /** 팀으로 지원(팀장). 다시 부르면 구분 · 답 바꾸기 */
    apply: useMutation({
      mutationFn: (body: { trackIds?: string[]; answers?: AnswerInput[] }) =>
        authorizedFetch<Team>(`${teamPath(teamId)}/application`, {
          method: 'POST',
          body,
        }),
      onSuccess: done,
    }),
    withdraw: useMutation({
      mutationFn: () =>
        authorizedFetch<Team>(`${teamPath(teamId)}/application`, {
          method: 'DELETE',
        }),
      onSuccess: done,
    }),
  };
}

/** 내 초대함: 나에게 온 기다리는 초대 · 내 팀에 온 합류 요청(received)과 내가 보낸 것(sent) */
export function useMyInvitations({
  enabled = true,
}: { enabled?: boolean } = {}) {
  const userId = useUserId();
  return useQuery({
    queryKey: invitationsKey(userId),
    queryFn: () =>
      authorizedFetch<{ received: TeamInvitation[]; sent: TeamInvitation[] }>(
        '/v1/team-invitations/me',
      ),
    enabled: enabled && userId !== null,
  });
}

/** 초대에 답하기(수락 · 거절, 답 메시지 한 번) · 보낸 초대 거두기 */
export function useInvitationActions() {
  const queryClient = useQueryClient();
  const done = () => refreshTeams(queryClient);
  return {
    answer: useMutation({
      mutationFn: ({
        id,
        status,
        reply,
      }: {
        id: string;
        status: 'ACCEPTED' | 'DECLINED';
        reply: string | null;
      }) =>
        authorizedFetch<TeamInvitation>(
          `/v1/team-invitations/${encodeURIComponent(id)}`,
          { method: 'PUT', body: { status, reply } },
        ),
      onSuccess: done,
    }),
    cancel: useMutation({
      mutationFn: (id: string) =>
        authorizedFetch<void>(
          `/v1/team-invitations/${encodeURIComponent(id)}`,
          { method: 'DELETE' },
        ),
      onSuccess: done,
    }),
  };
}

/** 팀 찾기 목록의 한 사람(활동 안 팀 꾸리기). optedOut은 호스트에게만 실린다 */
export type TeamCandidate = {
  userId: string;
  handle: string | null;
  name: string | null;
  imageUrl: string | null;
  bio: string | null;
  teamId: string | null;
  teamName: string | null;
  optedOut: boolean | null;
};

/** 팀 찾기 목록(GET …/team-candidates): 기간 안의 확정된 참가자, 호스트는 언제나 */
export function useTeamCandidates(
  activityId: string,
  { enabled = true }: { enabled?: boolean } = {},
) {
  const userId = useUserId();
  return useQuery({
    queryKey: ['teams', 'candidates', activityId, userId],
    queryFn: async () =>
      (
        await authorizedFetch<{ items: TeamCandidate[] }>(
          `${activityPath(activityId)}/team-candidates`,
        )
      ).items,
    enabled: enabled && userId !== null,
  });
}

/** 초대 받지 않기(GET · PUT · DELETE /v1/team-opt-outs/{activityId}) */
export function useTeamOptOut(
  activityId: string,
  { enabled = true }: { enabled?: boolean } = {},
) {
  const userId = useUserId();
  const queryClient = useQueryClient();
  const key = ['teams', 'opt-out', activityId, userId];
  const path = `/v1/team-opt-outs/${encodeURIComponent(activityId)}` as const;
  const query = useQuery({
    queryKey: key,
    queryFn: async () =>
      (await authorizedFetch<{ optedOut: boolean }>(path)).optedOut,
    enabled: enabled && userId !== null,
  });
  const set = useMutation({
    mutationFn: async (optedOut: boolean) =>
      (
        await authorizedFetch<{ optedOut: boolean }>(path, {
          method: optedOut ? 'PUT' : 'DELETE',
        })
      ).optedOut,
    onSuccess: (optedOut) => {
      queryClient.setQueryData(key, optedOut);
      return queryClient.invalidateQueries({
        queryKey: ['teams', 'candidates', activityId],
      });
    },
  });
  return { query, set };
}

/** 합류 요청(POST /v1/teams/{id}/join-requests): 팀이 없는 확정된 참가자가 팀장에게 */
export function useJoinRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      teamId,
      message,
    }: {
      teamId: string;
      message: string | null;
    }) =>
      authorizedFetch<TeamInvitation>(`${teamPath(teamId)}/join-requests`, {
        method: 'POST',
        body: { message },
      }),
    onSuccess: () => refreshTeams(queryClient),
  });
}

/** 호스트가 팀을 나누기(participant.decide): 만들기 · 넣기(옮기기) · 빼기 · 팀장 정하기 · 이름 · 해체 */
export function useHostTeamActions(activityId: string) {
  const queryClient = useQueryClient();
  const done = () => refreshTeams(queryClient);
  return {
    create: useMutation({
      mutationFn: (body: {
        name: string;
        intro: string | null;
        leaderId: string | null;
        memberIds: string[];
      }) =>
        authorizedFetch<Team>(`${activityPath(activityId)}/host-teams`, {
          method: 'POST',
          body,
        }),
      onSuccess: done,
    }),
    put: useMutation({
      mutationFn: ({ teamId, userId }: { teamId: string; userId: string }) =>
        authorizedFetch<Team>(
          `${teamPath(teamId)}/members/${encodeURIComponent(userId)}`,
          { method: 'PUT' },
        ),
      onSuccess: done,
    }),
    remove: useMutation({
      mutationFn: ({ teamId, userId }: { teamId: string; userId: string }) =>
        authorizedFetch<void>(
          `${teamPath(teamId)}/members/${encodeURIComponent(userId)}`,
          { method: 'DELETE' },
        ),
      onSuccess: done,
    }),
    leader: useMutation({
      mutationFn: ({
        teamId,
        userId,
      }: {
        teamId: string;
        userId: string | null;
      }) =>
        authorizedFetch<Team>(`${teamPath(teamId)}/leader`, {
          method: 'PUT',
          body: userId ? { userId } : {},
        }),
      onSuccess: done,
    }),
    rename: useMutation({
      mutationFn: ({
        teamId,
        name,
        intro,
      }: {
        teamId: string;
        name: string;
        intro: string | null;
      }) =>
        authorizedFetch<Team>(teamPath(teamId), {
          method: 'PUT',
          body: { name, intro },
        }),
      onSuccess: done,
    }),
    disband: useMutation({
      mutationFn: (teamId: string) =>
        authorizedFetch<void>(teamPath(teamId), { method: 'DELETE' }),
      onSuccess: done,
    }),
  };
}

/**
 * 수집한 활동의 팀 기록(팀장, 서버 #283 "수집한 활동의 팀"): 지원함(PUT …/record {trackIds})과 단계 결과(PUT …/stage-records
 * {scheduleId, statusOptionId}, 되돌리기는 DELETE …/stage-records?scheduleId=). 팀장과 지금 팀원 모두의 내 활동에 사본으로 남고,
 * 남길 수 없는 팀원은 건너뛴다(skippedUserIds). 그 뒤 내 활동 · 타임라인 · 팀을 다시 받는다
 */
export function useTeamRecord(teamId: string, activityId: string) {
  const queryClient = useQueryClient();
  const done = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['my-activities'] }),
      queryClient.invalidateQueries({
        queryKey: ['activity', activityId, 'timeline'],
      }),
      queryClient.invalidateQueries({ queryKey: ['teams'] }),
    ]);
  return {
    applied: useMutation({
      mutationFn: (trackIds: string[]) =>
        authorizedFetch<TeamRecordResult>(`${teamPath(teamId)}/record`, {
          method: 'PUT',
          body: { trackIds },
        }),
      onSuccess: done,
    }),
    stage: useMutation({
      mutationFn: ({
        scheduleId,
        optionId,
      }: {
        scheduleId: string;
        optionId: string | null;
      }) =>
        authorizedFetch<TeamRecordResult>(
          optionId
            ? `${teamPath(teamId)}/stage-records`
            : `${teamPath(teamId)}/stage-records?scheduleId=${encodeURIComponent(scheduleId)}`,
          optionId
            ? { method: 'PUT', body: { scheduleId, statusOptionId: optionId } }
            : { method: 'DELETE' },
        ),
      onSuccess: done,
    }),
  };
}
