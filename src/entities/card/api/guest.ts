'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import { useSession } from '@/entities/session';
import { ApiError, apiFetch, apiPost } from '@/shared/api';
import type {
  ExchangeCode,
  GuestReceivedCard,
  GuestReceivedCardSummary,
} from '../model/types';

// 게스트(가입하지 않은 사람)의 받은 명함(docs/api/card-exchange.md "게스트"). 게스트 세션 값은 이 웹의 서버 쪽(/api/guest)이
// httpOnly 쿠키로 쥐고 API 서버에 헤더로 옮겨 싣는다. 화면은 세션 값을 보지 못하고 같은 출처의 /api/guest만 부른다

/** 게스트 세션이 있다는 표시 쿠키(app/api/guest/bff.ts의 MARKER_COOKIE와 같은 이름. 값은 비밀이 아니다) */
const MARKER = 'dearby_guest_present=1';

/** 이 브라우저에 게스트로 받아 둔 명함이 있을 수 있는지(표시 쿠키). 서버에서 그릴 때는 모른다(false) */
export const hasGuestSession = () =>
  typeof document !== 'undefined' &&
  document.cookie.split('; ').includes(MARKER);

/** 게스트 세션이 없다는 응답인지(없거나 30일이 지났거나 이미 계정으로 옮겼다). 서버 쪽이 쿠키를 버린다 */
export const isGuestSessionMissing = (error: unknown) =>
  error instanceof ApiError && error.code === 'GUEST_SESSION_NOT_FOUND';

/** 게스트로 받기(POST /v1/guest/card-exchanges {code}): 로그인 없이 QR을 띄운 사람의 명함을 받는다 */
export function useReceiveCardAsGuest() {
  return useMutation({
    mutationFn: async (code: string) =>
      (
        await apiPost<{ receivedCard: GuestReceivedCard }>(
          '/api/guest/card-exchanges',
          { code },
        )
      ).receivedCard,
  });
}

/** 게스트의 받은 명함 목록(GET /v1/guest/received-cards): 최근에 처음 만난 순 */
export function useGuestReceivedCards({ enabled = true } = {}) {
  return useQuery({
    queryKey: ['guest-cards'],
    queryFn: async () =>
      (
        await apiFetch<{ items: GuestReceivedCardSummary[] }>(
          '/api/guest/received-cards',
        )
      ).items,
    enabled,
  });
}

/** 게스트의 받은 명함 하나(GET /v1/guest/received-cards/{id}) */
export function useGuestReceivedCard(id: string, { enabled = true } = {}) {
  return useQuery({
    queryKey: ['guest-cards', id],
    queryFn: () =>
      apiFetch<GuestReceivedCard>(
        `/api/guest/received-cards/${encodeURIComponent(id)}`,
      ),
    enabled,
  });
}

/** 이관 코드(POST /v1/guest/claim-codes): "앱에서 이어받기"에 쓰는 10분짜리 일회용 코드 */
export const createGuestClaimCode = () =>
  apiPost<ExchangeCode>('/api/guest/claim-codes');

/**
 * 가입한 뒤 옮기기(POST /v1/guest/claims): 이 브라우저의 게스트 세션이 받은 명함을 로그인한 계정으로 옮긴다.
 * 옮겨진(합쳐진 것 포함) 받은 명함의 id가 온다. 옮길 세션이 없으면 빈 목록이다.
 * 프로필이 없으면 404 PROFILE_NOT_FOUND(세션은 남는다: 프로필을 만든 뒤 다시 부른다), 옮길 수 없는 세션이면 400 GUEST_CLAIM_INVALID
 */
export async function claimGuestCards() {
  const token = useSession.getState().accessToken;
  const { receivedCardIds } = await apiFetch<{ receivedCardIds: string[] }>(
    '/api/guest/claims',
    {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    },
  );
  return receivedCardIds;
}
