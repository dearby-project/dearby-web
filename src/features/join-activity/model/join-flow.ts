'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import {
  joinsInApp,
  useActivityPermissions,
  type ActivityRecord,
} from '@/entities/activity';
import {
  answerProblem,
  answersBody,
  emptyAnswer,
  questionIdOf,
  useActivityQuestions,
  useApply,
  useCancelMyActivity,
  useMyActivity,
  useMyApplication,
  type AnswerValue,
} from '@/entities/participation';
import { isProfileMissing, useMyProfile } from '@/entities/profile';
import { useSession } from '@/entities/session';
import { openLogin } from '@/features/auth';
import { readRememberedTracks } from '@/features/activity-timeline';
import { openCreateProfile } from '@/features/create-profile';
import {
  teamErrorMessage,
  useMyTeam,
  useTeamActions,
  useTeamSettings,
} from '@/entities/team';
import { ApiError } from '@/shared/api';
import { toast } from '@dearby/design-system';

/**
 * 막대에 그릴 것(서버 docs/api/participation.md "앱 참여 신청"):
 * join(참여 · 신청) · closed(모집 예정 · 마감, 누를 수 없음) · pending · approved · rejected(다시 신청할 수 있으면 retry) · none(그리지 않음)
 */
export type JoinView =
  | { type: 'none' }
  | { type: 'join'; label: string }
  /** 팀으로만 받는 활동에 팀이 없음, 또는 팀장이 아닌 팀원: 팀 화면으로 */
  | { type: 'team'; label: string; note: string }
  | { type: 'closed'; label: string }
  | { type: 'pending' }
  | { type: 'approved' }
  | { type: 'rejected'; retry: boolean };

/** 신청 실패 문장. 서버가 준 문장(detail)이 있으면 그것. 칸 하나의 문제(필수 답 · 형식)는 칸 옆에 따로 보인다 */
function applyMessage(error: unknown) {
  if (error instanceof ApiError)
    switch (error.code) {
      case 'ANSWER_REQUIRED':
        return '꼭 답해야 하는 질문이 있어요';
      case 'APPLICATION_DECIDED':
        return '개설자가 결정한 신청은 답을 고칠 수 없어요';
      case 'FULL':
        return '정원이 찼어요';
      case 'TRACK_FULL':
        return typeof error.body?.trackName === 'string'
          ? `${error.body.trackName} 정원이 찼어요. 다른 트랙을 골라 주세요`
          : '고른 트랙의 정원이 찼어요. 다른 트랙을 골라 주세요';
      case 'RECRUITMENT_NOT_OPEN':
        return '모집 중이 아니에요';
      case 'APPLICATION_REJECTED':
        return '이 활동에는 다시 참여할 수 없어요';
      case 'TRACK_CHANGE_CLOSED':
        return '모집이 끝나 트랙을 바꿀 수 없어요. 개설자에게 요청해 주세요';
    }
  return teamErrorMessage(error, '참여하지 못했어요. 다시 시도해 주세요');
}

/** TRACK_FULL이 가리키는 트랙: 본문의 trackId(서버 #275), 옛 서버는 detail 끝의 id */
const fullTrackOf = (error: ApiError) => {
  const trackId = error.body?.trackId;
  if (typeof trackId === 'string') return trackId;
  return error.detail
    ?.match(
      /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\s*$/i,
    )?.[0]
    .trim();
};

/**
 * 신청 시트를 무엇으로 열었는지: 새 신청 · 다시 신청(new), 대기 중인 신청의 답 고치기(answers), 모집 마감 전 트랙만 바꾸기(tracks)
 */
type SheetMode = 'new' | 'answers' | 'tracks';

/**
 * 앱 참여 활동(바로 참여 · 개설자 승인)의 참여 흐름(시안 ㉙-d · ㉙-e). 내 기록(GET /v1/my-activities/{id})과 내 권한으로 막대를 정한다:
 * 개설자(activity.edit)에게는 막대를 그리지 않는다(화면 머리 ⋯가 개설자 도구다). 로그인하지 않았으면 참여하기가 로그인 시트를 연다.
 * 참여 · 신청은 확인 시트에서 한 번 더 누른다. 지원서 질문이 있으면 그 시트가 지원서다(칸마다 답, 필수 미답 · 형식은 칸 옆에, 서버 400 ANSWER_REQUIRED도 그 칸에).
 * 신청한 뒤에는 막대의 "지원서"로 낸 답을 보고, 대기 중이고 모집 중이면 답을 고친다(같은 신청 요청에 answers, 상태는 그대로). 프로필이 없으면 시트 대신 프로필 만들기를 연다(개설자에게 이름 · 핸들 · 사진이 가서).
 * "지원할 때 고름"(APPLY) 구분이 있으면 신청 시트 위에서 구분마다 트랙 하나를 고르고(계약 02 "참가자의 트랙을 정하는 방식") trackIds로 보낸다.
 * 처음에는 내 기록의 트랙, 없으면 상세에서 골라 기억해 둔 트랙이 골라져 있다. 정원이 찬 트랙(409 TRACK_FULL)은 이 시트에서 고를 수 없게 한다
 * (서버가 트랙마다 확정된 수를 공개하지 않아 미리 알 수 없다). 신청한 뒤 모집 중이면 "내 지원서"에서 트랙만 바꾼다(같은 신청 주소에 trackIds만, 답은 그대로).
 * 취소는 기록을 지우는 것이라 확인 대화상자로 한 번 묻는다. 모집 상태가 그 사이 바뀌어 거절되면(409 RECRUITMENT_NOT_OPEN) 활동을 다시 받는다
 */
export function useJoinFlow(activity: ActivityRecord | undefined) {
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const status = useSession((state) => state.status);
  const id = activity?.id ?? '';
  // 받는 중이거나 바깥 링크 활동이면 내 기록을 묻지 않는다(막대도 없다)
  const inApp = activity !== undefined && joinsInApp(activity);
  const mine = useMyActivity(id, { enabled: inApp });
  const permissions = useActivityPermissions(id);
  const profile = useMyProfile({ enabled: inApp && status === 'signedIn' });
  const apply = useApply(id);
  const cancel = useCancelMyActivity(id);
  // 팀(서버 team.md): 팀을 받는 활동이면 내 팀을 보고, 지원 전 팀의 팀장은 "팀으로 지원"한다
  const teamSettings = useTeamSettings(id, { enabled: inApp });
  const applyMode = teamSettings.data?.applyMode ?? 'INDIVIDUAL';
  const myTeam = useMyTeam(id, {
    enabled: inApp && status === 'signedIn' && applyMode !== 'INDIVIDUAL',
  });
  const team = myTeam.data ?? null;
  const userId = useSession((state) => state.user?.id ?? null);
  const leader = team !== null && team.leaderId === userId;
  const teamActions = useTeamActions(team?.id ?? '');
  // 팀으로 지원하는지(지원 전 팀의 팀장이 아직 지원하지 않았을 때)
  const asTeam =
    team !== null &&
    team.origin === 'PRE_APPLY' &&
    team.status === 'FORMING' &&
    leader;
  const send = asTeam ? teamActions.apply : apply;
  const questionSet = useActivityQuestions(id, { enabled: inApp });
  const questions = questionSet.data?.questions ?? [];
  const [confirming, setConfirming] = useState(false);
  const [canceling, setCanceling] = useState(false);
  const [mode, setMode] = useState<SheetMode>('new');
  const revising = mode === 'answers';
  const [viewing, setViewing] = useState(false);
  const [values, setValues] = useState<Record<string, AnswerValue>>({});
  const [tried, setTried] = useState(false);
  // 구분 id → 고른 트랙 id("지원할 때 고름" 구분만)
  const [picks, setPicks] = useState<Record<string, string>>({});
  // 이 화면에서 정원이 찼다고 들은 트랙
  const [fullTracks, setFullTracks] = useState<string[]>([]);

  const instant = activity?.joinMode === 'INSTANT';
  const open = activity?.recruitmentStatus === 'OPEN';
  const host = permissions.data?.permissions.includes('activity.edit');
  const approval = mine.data?.approvalStatus ?? null;
  // 내 신청과 답: 신청한 뒤에만 묻는다
  const application = useMyApplication(id, { enabled: approval !== null });
  const answers = application.data?.answers ?? [];
  // 지원하면서 고르는 구분(옛 응답의 mode 없음은 APPLY)
  const trackGroups = (activity?.trackGroups ?? []).filter(
    (group) => (group.mode ?? 'APPLY') === 'APPLY' && group.tracks.length > 0,
  );
  const myTrackIds = mine.data?.trackIds ?? [];
  const missingTrack = trackGroups.some((group) => !picks[group.id]);
  /** 보낼 trackIds: 고른 트랙에 내 기록의 다른 구분(호스트가 배정한 것 등)을 그대로 더한다 */
  const trackIdsBody = () => {
    const applyIds = new Set(
      trackGroups.flatMap((group) => group.tracks.map((track) => track.id)),
    );
    return [
      ...myTrackIds.filter((trackId) => !applyIds.has(trackId)),
      ...trackGroups.map((group) => picks[group.id]).filter(Boolean),
    ];
  };

  const teamPage = `/activities/${encodeURIComponent(id)}/team`;
  const notApplied = approval === null || approval === 'REJECTED';
  const view: JoinView =
    !inApp ||
    status === 'loading' ||
    (status === 'signedIn' && (mine.isPending || permissions.isPending)) ||
    host
      ? { type: 'none' }
      : notApplied &&
          open &&
          team?.origin === 'PRE_APPLY' &&
          team.status === 'FORMING' &&
          !leader
        ? {
            type: 'team',
            label: '팀 보기',
            note: '팀장이 지원하면 함께 신청돼요',
          }
        : notApplied && open && applyMode === 'TEAM' && team === null
          ? {
              type: 'team',
              label: '팀 꾸리기',
              note: '팀으로만 지원받아요',
            }
          : notApplied && open && asTeam
            ? { type: 'join', label: '팀으로 지원' }
            : approval === 'PENDING'
              ? { type: 'pending' }
              : approval === 'APPROVED'
                ? { type: 'approved' }
                : approval === 'REJECTED'
                  ? // 바로 참여는 거절을 우회하지 못한다(서버 409 APPLICATION_REJECTED)
                    { type: 'rejected', retry: open && !instant }
                  : open
                    ? {
                        type: 'join',
                        label: instant ? '참여하기' : '참여 신청',
                      }
                    : {
                        type: 'closed',
                        label:
                          activity?.recruitmentStatus === 'UPCOMING'
                            ? '모집 예정'
                            : '모집 마감',
                      };

  // 정원이 찬 트랙: 서버가 미리 알려 준 것(#277 full)과 이 시트에서 409로 들은 것. 지금 내 트랙은 그대로 둘 수 있다
  const fullIds = [
    ...fullTracks,
    ...trackGroups.flatMap((group) =>
      group.tracks
        .filter((track) => track.full && !myTrackIds.includes(track.id))
        .map((track) => track.id),
    ),
  ];

  /** 신청 시트를 연다. 낸 답이 있으면(거절 뒤 다시 · 답 고치기) 그것에서 시작한다. 트랙은 내 기록 → 기억해 둔 트랙(정원이 찼으면 빼고) */
  const openSheet = (next: SheetMode) => {
    apply.reset();
    teamActions.apply.reset();
    setTried(false);
    setMode(next);
    const start =
      myTrackIds.length > 0 ? myTrackIds : (readRememberedTracks(id) ?? []);
    setPicks(
      Object.fromEntries(
        trackGroups.flatMap((group) => {
          const picked = group.tracks.find(
            (track) => start.includes(track.id) && !fullIds.includes(track.id),
          );
          return picked ? [[group.id, picked.id]] : [];
        }),
      ),
    );
    setValues(
      Object.fromEntries(
        questions.map((question) => [
          question.id,
          emptyAnswer(
            question,
            answers.find((answer) => answer.questionId === question.id),
          ),
        ]),
      ),
    );
    setConfirming(true);
  };

  const start = () => {
    if (status !== 'signedIn') return openLogin(pathname);
    // 프로필이 있는지 모르는 동안은 기다린다(없이 신청하면 개설자에게 이름이 비어 간다).
    // 질문을 모르는 동안도 기다린다(질문 없이 열면 필수 답이 빠져 400)
    if (profile.isPending || questionSet.isPending) return;
    if (isProfileMissing(profile.error)) return openCreateProfile();
    openSheet('new');
  };

  // 칸마다 문제: 보내 보기 전에는 보이지 않고, 서버가 칸 하나를 짚으면(필수 답 · 형식) 그 칸에 붙인다
  const sendError = send.error;
  const serverField =
    sendError instanceof ApiError &&
    (sendError.code === 'ANSWER_REQUIRED' || sendError.status === 400)
      ? questionIdOf(sendError.detail)
      : undefined;
  const fieldError = (questionId: string) => {
    const question = questions.find((item) => item.id === questionId);
    if (!question) return undefined;
    const local = tried
      ? answerProblem(question, values[questionId] ?? null)
      : undefined;
    // 링크의 https 안내는 디자인 시스템 답 칸이 칸을 떠날 때 스스로 보인다(두 번 보이지 않게)
    if (local && !(question.kind === 'LINK' && local.startsWith('https')))
      return local;
    if (serverField === questionId)
      return sendError instanceof ApiError &&
        sendError.code === 'ANSWER_REQUIRED'
        ? '꼭 답해 주세요'
        : '답의 형식이 맞지 않아요';
    return undefined;
  };
  const fieldInvalid = questions.some((question) =>
    answerProblem(question, values[question.id] ?? null),
  );

  return {
    view,
    /** 개설자가 수료로 표시했는지(참여 확정 대신 "수료했어요") */
    completed: mine.data?.completion != null,
    instant,
    start,
    confirming,
    setConfirming,
    questions,
    revising,
    values,
    setValue: (questionId: string, value: AnswerValue) =>
      setValues((current) => ({ ...current, [questionId]: value })),
    fieldError,
    /** 고르는 구분과 고른 트랙, 이 시트에서 정원이 찼다고 들은 트랙 */
    trackGroups,
    picks,
    pick: (groupId: string, trackId: string) =>
      setPicks((current) => ({ ...current, [groupId]: trackId })),
    fullTracks: fullIds,
    /** 팀으로 지원하는 시트인지와 그 팀, 팀 화면 주소 */
    asTeam,
    team,
    teamPage,
    /** 고르지 않은 구분의 안내(보내 보기 전에는 없다) */
    trackError: tried && missingTrack ? '트랙을 골라 주세요' : undefined,
    /** 내 기록의 트랙 이름(구분 순서, "내 지원서"에 보인다) */
    myTracks: trackGroups.flatMap((group) => {
      const track = group.tracks.find((item) => myTrackIds.includes(item.id));
      return track ? [{ group: group.name, track: track.name }] : [];
    }),
    // 지원할 때 고른 트랙은 모집 마감 전까지 지원자가 바꾼다(계약 02). 그 뒤는 호스트만
    // 팀으로 낸 신청은 개인이 바꾸지 못한다(409 TEAM_APPLICATION)
    canChangeTracks:
      (approval === 'PENDING' || approval === 'APPROVED') &&
      open &&
      trackGroups.length > 0 &&
      !mine.data?.teamId,
    changeTracks: () => {
      setViewing(false);
      openSheet('tracks');
    },
    mode,
    applying: send.isPending,
    // 칸에 붙인 오류는 아래 줄에 되풀이하지 않는다
    applyError: sendError && !serverField ? applyMessage(sendError) : undefined,
    /** 내 지원서(낸 답) 시트. 질문이 없는 활동이면 답도 없어 열 곳이 없다 */
    answers,
    hasApplication:
      answers.length > 0 || questions.length > 0 || trackGroups.length > 0,
    viewing,
    setViewing,
    // 대기 중이고 모집 중이면 답을 바꿀 수 있다(승인 뒤 409 APPLICATION_DECIDED, 모집 끝 409 RECRUITMENT_NOT_OPEN)
    canRevise: approval === 'PENDING' && open && questions.length > 0,
    revise: () => {
      setViewing(false);
      openSheet('answers');
    },
    confirm: () => {
      setTried(true);
      if (missingTrack || (mode !== 'tracks' && fieldInvalid)) return;
      send.mutate(
        {
          // 트랙만 바꿀 때는 답을 빼서 그대로 둔다
          answers:
            mode !== 'tracks' && questions.length > 0
              ? answersBody(questions, values)
              : undefined,
          trackIds: trackGroups.length > 0 ? trackIdsBody() : undefined,
        },
        {
          onSuccess: () => {
            setConfirming(false);
            if (asTeam && mode === 'new')
              toast(`${team?.name ?? ''} 팀으로 지원했어요`);
            if (mode === 'answers') toast('지원서를 고쳤어요');
            if (mode === 'tracks') toast('트랙을 바꿨어요');
          },
          onError: (error) => {
            if (!(error instanceof ApiError)) return;
            if (error.code === 'RECRUITMENT_NOT_OPEN')
              void queryClient.invalidateQueries({
                queryKey: ['activity', id],
              });
            const full = error.code === 'TRACK_FULL' && fullTrackOf(error);
            if (full) {
              setFullTracks((current) => [...current, full]);
              // 그 트랙을 고른 구분은 다시 고르게 비운다
              setPicks((current) =>
                Object.fromEntries(
                  Object.entries(current).filter(
                    ([, trackId]) => trackId !== full,
                  ),
                ),
              );
            }
          },
        },
      );
    },
    canceling,
    /** 팀으로 낸 신청이면 팀장은 팀 지원 취소(팀원 모두), 팀원은 나만 취소(팀은 그대로) */
    cancelKind: !mine.data?.teamId
      ? ('self' as const)
      : leader
        ? ('team' as const)
        : ('member' as const),
    openCancel: () => {
      cancel.reset();
      teamActions.withdraw.reset();
      setCanceling(true);
    },
    setCanceling,
    removing: cancel.isPending || teamActions.withdraw.isPending,
    cancelError:
      (cancel.error ?? teamActions.withdraw.error)
        ? teamErrorMessage(
            cancel.error ?? teamActions.withdraw.error,
            '취소하지 못했어요. 다시 시도해 주세요',
          )
        : undefined,
    confirmCancel: () =>
      mine.data?.teamId && leader
        ? teamActions.withdraw.mutate(undefined, {
            onSuccess: () => setCanceling(false),
          })
        : cancel.mutate(undefined, { onSuccess: () => setCanceling(false) }),
  };
}

export type JoinFlow = ReturnType<typeof useJoinFlow>;
