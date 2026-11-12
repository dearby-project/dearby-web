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
  useApply,
  useCancelMyActivity,
  useMyActivity,
} from '@/entities/participation';
import { isProfileMissing, useMyProfile } from '@/entities/profile';
import { useSession } from '@/entities/session';
import { openLogin } from '@/features/auth';
import { openCreateProfile } from '@/features/create-profile';
import { ApiError, errorMessage } from '@/shared/api';

/**
 * 막대에 그릴 것(서버 docs/api/participation.md "앱 참여 신청"):
 * join(참여 · 신청) · closed(모집 예정 · 마감, 누를 수 없음) · pending · approved · rejected(다시 신청할 수 있으면 retry) · none(그리지 않음)
 */
export type JoinView =
  | { type: 'none' }
  | { type: 'join'; label: string }
  | { type: 'closed'; label: string }
  | { type: 'pending' }
  | { type: 'approved' }
  | { type: 'rejected'; retry: boolean };

/** 신청 실패 문장. 서버가 준 문장(detail)이 있으면 그것 */
function applyMessage(error: unknown) {
  if (error instanceof ApiError)
    switch (error.code) {
      case 'FULL':
        return '정원이 찼어요';
      case 'RECRUITMENT_NOT_OPEN':
        return '모집 중이 아니에요';
      case 'APPLICATION_REJECTED':
        return '이 활동에는 다시 참여할 수 없어요';
    }
  return errorMessage(error, '참여하지 못했어요. 다시 시도해 주세요');
}

/**
 * 앱 참여 활동(바로 참여 · 개설자 승인)의 참여 흐름(시안 ㉙-d · ㉙-e). 내 기록(GET /v1/my-activities/{id})과 내 권한으로 막대를 정한다:
 * 개설자(activity.edit)에게는 막대를 그리지 않는다(화면 머리 ⋯가 개설자 도구다). 로그인하지 않았으면 참여하기가 로그인 시트를 연다.
 * 참여 · 신청은 확인 시트에서 한 번 더 누른다. 프로필이 없으면 시트 대신 프로필 만들기를 연다(개설자에게 이름 · 핸들 · 사진이 가서).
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
  const [confirming, setConfirming] = useState(false);
  const [canceling, setCanceling] = useState(false);

  const instant = activity?.joinMode === 'INSTANT';
  const open = activity?.recruitmentStatus === 'OPEN';
  const host = permissions.data?.permissions.includes('activity.edit');
  const approval = mine.data?.approvalStatus ?? null;

  const view: JoinView =
    !inApp ||
    status === 'loading' ||
    (status === 'signedIn' && (mine.isPending || permissions.isPending)) ||
    host
      ? { type: 'none' }
      : approval === 'PENDING'
        ? { type: 'pending' }
        : approval === 'APPROVED'
          ? { type: 'approved' }
          : approval === 'REJECTED'
            ? // 바로 참여는 거절을 우회하지 못한다(서버 409 APPLICATION_REJECTED)
              { type: 'rejected', retry: open && !instant }
            : open
              ? { type: 'join', label: instant ? '참여하기' : '참여 신청' }
              : {
                  type: 'closed',
                  label:
                    activity?.recruitmentStatus === 'UPCOMING'
                      ? '모집 예정'
                      : '모집 마감',
                };

  const start = () => {
    if (status !== 'signedIn') return openLogin(pathname);
    // 프로필이 있는지 모르는 동안은 기다린다(없이 신청하면 개설자에게 이름이 비어 간다)
    if (profile.isPending) return;
    if (isProfileMissing(profile.error)) return openCreateProfile();
    apply.reset();
    setConfirming(true);
  };

  return {
    view,
    instant,
    start,
    confirming,
    setConfirming,
    applying: apply.isPending,
    applyError: apply.error ? applyMessage(apply.error) : undefined,
    confirm: () =>
      apply.mutate(undefined, {
        onSuccess: () => setConfirming(false),
        onError: (error) => {
          if (
            error instanceof ApiError &&
            error.code === 'RECRUITMENT_NOT_OPEN'
          )
            void queryClient.invalidateQueries({ queryKey: ['activity', id] });
        },
      }),
    canceling,
    openCancel: () => {
      cancel.reset();
      setCanceling(true);
    },
    setCanceling,
    removing: cancel.isPending,
    cancelError: cancel.error
      ? errorMessage(cancel.error, '취소하지 못했어요. 다시 시도해 주세요')
      : undefined,
    confirmCancel: () =>
      cancel.mutate(undefined, { onSuccess: () => setCanceling(false) }),
  };
}

export type JoinFlow = ReturnType<typeof useJoinFlow>;
