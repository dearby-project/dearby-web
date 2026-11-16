'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { toast } from '@dearby/design-system';
import { joinsInApp, type ActivityRecord } from '@/entities/activity';
import {
  useCancelMyActivity,
  useMyActivity,
  useSaveMyActivity,
} from '@/entities/participation';
import { useSession } from '@/entities/session';
import { openLogin } from '@/features/auth';
import { ApiError, errorMessage } from '@/shared/api';

/** 이 기기에 기억한 트랙(활동 상세의 트랙 고르기와 같은 열쇠). 읽지 못하면 빈 목록 */
function rememberedTracks(activityId: string): string[] {
  try {
    const value: unknown = JSON.parse(
      window.localStorage.getItem(`dearby:tracks:${activityId}`) ?? 'null',
    );
    return Array.isArray(value)
      ? value.filter((item) => typeof item === 'string')
      : [];
  } catch {
    return [];
  }
}

/** 담기 실패 문장 */
function saveMessage(error: unknown) {
  if (error instanceof ApiError)
    switch (error.code) {
      case 'USE_APPLICATION':
        return '앱에서 참여하는 활동은 아래 참여 신청으로 지원해요';
      case 'APPLICATION_EXISTS':
        return '참여 신청한 활동은 참여 막대에서 취소해요';
    }
  return errorMessage(error, '담지 못했어요. 다시 시도해 주세요');
}

export type SaveType = 'APPLIED' | 'BOOKMARKED';

/**
 * 활동 상세의 "내 활동에 추가"(서버 participation.md "담은 방식과 전이", iOS features/save-activity와 같은 문구 · 선택지):
 * 담지 않았으면 "내 활동에 추가", 담았으면 "지원했어요" · "찜했어요"(민트 면). 누르면 시트: 지원함(신청했어요) · 찜(나중에 볼게요)에 지금 담긴 쪽 체크,
 * 담겼으면 "내 활동에서 빼기". 앱에서 참여하는 활동은 지원함이 참여 신청이라 찜만 두고, 신청해서 지원함이 된 기록은 상태만 보인다.
 * 남긴 선발 결과가 있으면 빼기 전에 한 번 묻는다. 로그인하지 않았으면 로그인 시트. 담을 때는 고른 구분(내 기록, 없으면 이 기기에 기억한 트랙)을 함께 보낸다
 */
export function useSaveFlow(activity: ActivityRecord) {
  const pathname = usePathname();
  const status = useSession((state) => state.status);
  const mine = useMyActivity(activity.id);
  const save = useSaveMyActivity(activity.id);
  const cancel = useCancelMyActivity(activity.id);
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const record = mine.data ?? null;
  const saveType: SaveType | null =
    record?.saveType === 'APPLIED' || record?.saveType === 'BOOKMARKED'
      ? record.saveType
      : null;
  const outside = !joinsInApp(activity);
  // 앱 참여 신청으로 지원함이 된 기록은 여기서 바꾸지 않는다
  const applied = !outside && record?.approvalStatus != null;
  const hasStageRecords =
    record?.saveType === 'APPLIED' &&
    (record.resolved.schedules ?? []).some((schedule) => schedule.record);
  const busy = save.isPending || cancel.isPending;

  const remove = () =>
    cancel.mutate(undefined, {
      onSuccess: () => {
        setOpen(false);
        setConfirming(false);
        toast('내 활동에서 뺐어요');
      },
      onError: (error) =>
        toast.error(errorMessage(error, '빼지 못했어요. 다시 시도해 주세요')),
    });

  return {
    saveType,
    label:
      saveType === 'APPLIED'
        ? '지원했어요'
        : saveType === 'BOOKMARKED'
          ? '찜했어요'
          : '내 활동에 추가',
    open,
    setOpen,
    /** 타일을 누르면: 로그인하지 않았으면 로그인 시트, 아니면 담기 시트 */
    start: () => {
      if (status === 'loading') return;
      if (status !== 'signedIn') return openLogin(pathname);
      setOpen(true);
    },
    outside,
    applied,
    busy,
    choose: (type: SaveType) => {
      if (type === saveType) return;
      save.mutate(
        {
          saveType: type,
          trackIds: record?.trackIds ?? rememberedTracks(activity.id),
        },
        {
          onSuccess: () => {
            setOpen(false);
            toast(type === 'APPLIED' ? '지원함에 담았어요' : '찜했어요');
          },
          onError: (error) => toast.error(saveMessage(error)),
        },
      );
    },
    remove: () => (hasStageRecords ? setConfirming(true) : remove()),
    confirming,
    setConfirming,
    confirmRemove: remove,
  };
}

export type SaveFlow = ReturnType<typeof useSaveFlow>;
