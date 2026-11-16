'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CurrentJob, EmploymentStatus } from '@/entities/profile';
import { authorizedFetch, useSession } from '@/entities/session';
import { ApiError } from '@/shared/api';

// 참가자 목록에서 공유(dearby-server docs/api/contact-share.md, V65)

/** 활동의 연락처 공유(호스트가 켬). closesOn(서울 날짜)부터 목록이 닫힌다 */
export type ContactShareSetting = { enabled: boolean; closesOn: string | null };

/** 내 공유 상태: 확정된 참가자인지 · 목록에 나 보이기를 켰는지 · 닫혔는지 */
export type MyContactShare = ContactShareSetting & {
  participant: boolean;
  shown: boolean;
  closed: boolean;
  /** "처음 들어가면 묻기"를 이미 물었는지(서버 #268). 옛 서버에는 없다 */
  asked?: boolean;
};

/** 목록의 한 줄. 명함의 항목은 싣지 않는다 */
export type ContactListItem = {
  handle: string;
  name: string | null;
  imageUrl: string | null;
  /** 바깥 신청 활동이라 참가가 본인 기록이다 */
  selfRecorded: boolean;
  /** 내가 그 사람에게 지금 건넨 기록(없거나 거뒀으면 null) */
  givenCardId: string | null;
  /** 그 사람에게서 받은 기록(있으면 받은 명함으로) */
  receivedCardId: string | null;
  /** 공개 프로필 요약(서버 #265, 주인이 공개로 켰을 때만). 옛 서버에는 없다 */
  bio?: string | null;
  employmentStatus?: EmploymentStatus | null;
  currentJobs?: CurrentJob[];
  jobSeeking?: boolean;
  /** 내가 지금 건넨 내 명함의 이름(서버 #265) */
  givenCardName?: string | null;
};

const useUserId = () => useSession((state) => state.user?.id ?? null);
const activityPath = (activityId: string) =>
  `/v1/activities/${encodeURIComponent(activityId)}` as const;
const mineKey = (activityId: string, userId: string | null) => [
  'contact-share',
  activityId,
  'mine',
  userId,
];

/** 활동의 연락처 공유 설정(누구나). 없는 서버(404)면 꺼짐 */
export function useContactShare(activityId: string, { enabled = true } = {}) {
  return useQuery({
    queryKey: ['contact-share', activityId, 'setting'],
    queryFn: async () => {
      try {
        return await authorizedFetch<ContactShareSetting>(
          `${activityPath(activityId)}/contact-share`,
        );
      } catch (error) {
        if (error instanceof ApiError && error.status === 404)
          return { enabled: false, closesOn: null };
        throw error;
      }
    },
    enabled,
  });
}

/** 호스트가 켜고 끄기(PUT …/contact-share {enabled}, activity.edit) */
export function useSetContactShare(activityId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (enabled: boolean) =>
      authorizedFetch<ContactShareSetting>(
        `${activityPath(activityId)}/contact-share`,
        { method: 'PUT', body: { enabled } },
      ),
    onSuccess: (setting) => {
      queryClient.setQueryData(
        ['contact-share', activityId, 'setting'],
        setting,
      );
      return queryClient.invalidateQueries({
        queryKey: ['contact-share', activityId],
      });
    },
  });
}

/** 내 공유 상태(로그인) */
export function useMyContactShare(activityId: string, { enabled = true } = {}) {
  const userId = useUserId();
  return useQuery({
    queryKey: mineKey(activityId, userId),
    queryFn: () =>
      authorizedFetch<MyContactShare>(
        `/v1/my-activities/${encodeURIComponent(activityId)}/contact-share`,
      ),
    enabled: enabled && userId !== null,
  });
}

/** 목록에 나 보이기 켜기 · 끄기(PUT · DELETE /v1/my-activities/{id}/contact-share). 확정된 참가자만 켠다(409 NOT_PARTICIPANT) */
export function useSetMyContactShare(activityId: string) {
  const userId = useUserId();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (shown: boolean) =>
      authorizedFetch<MyContactShare>(
        `/v1/my-activities/${encodeURIComponent(activityId)}/contact-share`,
        { method: shown ? 'PUT' : 'DELETE' },
      ),
    onSuccess: (mine) => {
      queryClient.setQueryData(mineKey(activityId, userId), mine);
      return queryClient.invalidateQueries({
        queryKey: ['contact-share', activityId, 'list'],
      });
    },
  });
}

/** "처음 들어가면 묻기"를 물었다고 남긴다(PATCH …/contact-share {asked: true}): "나중에"로 닫았을 때. 켜기 · 끄기는 서버가 함께 남긴다 */
export function useMarkContactShareAsked(activityId: string) {
  const userId = useUserId();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      authorizedFetch<MyContactShare>(
        `/v1/my-activities/${encodeURIComponent(activityId)}/contact-share`,
        { method: 'PATCH', body: { asked: true } },
      ),
    onSuccess: (mine) =>
      queryClient.setQueryData(mineKey(activityId, userId), mine),
  });
}

/** 참가자 목록(나도 켰거나 호스트). 켜지 않았으면 409 CONTACT_SHARE_OFF */
export function useContactList(activityId: string, { enabled = true } = {}) {
  const userId = useUserId();
  return useQuery({
    queryKey: ['contact-share', activityId, 'list', userId],
    queryFn: async () =>
      (
        await authorizedFetch<{ items: ContactListItem[] }>(
          `${activityPath(activityId)}/contact-list`,
        )
      ).items,
    enabled: enabled && userId !== null,
  });
}

/** 목록에서 명함 건네기(POST …/card-gifts {handle, cardId?}). cardId를 빼면 서버가 먼저 골라 둔 명함 */
export function useGiftCard(activityId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { handle: string; cardId?: string }) =>
      authorizedFetch<ContactListItem>(
        `${activityPath(activityId)}/card-gifts`,
        {
          method: 'POST',
          body,
        },
      ),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['contact-share', activityId, 'list'],
        }),
        queryClient.invalidateQueries({ queryKey: ['given-cards'] }),
      ]),
  });
}
