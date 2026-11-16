'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from '@dearby/design-system';
import {
  claimGuestCards,
  CONTACTS_PATH,
  contactPath,
  hasGuestSession,
} from '@/entities/card';
import { useMyProfile } from '@/entities/profile';
import { useSession } from '@/entities/session';

// 옮기기를 이미 시도한 사용자(개발 모드에서 효과가 두 번 돌아도, 화면을 오가도 한 번만 부른다)
let claimedFor: string | null = null;

/**
 * 가입 · 로그인 직후 옮기기(계약 "회원이 아닌 사람도 웹에서 받을 수 있습니다", docs/api/card-exchange.md "가입한 뒤 옮기기").
 * 이 브라우저에 게스트로 받아 둔 명함이 있으면(표시 쿠키) 로그인하고 프로필이 있는 순간 계정의 받은 명함으로 옮긴다.
 * 프로필이 아직 없으면 기다렸다가 만든 뒤에 옮긴다(내 프로필이 생기면 다시 돈다). 옮겨졌으면 알리고 받은 명함 목록을 새로 받는다.
 * 게스트의 받은 명함 화면(/guest/…)이나 이어받기 안내(/claim)에 있었으면 받은 명함으로 데려간다. 앱 공급자에 한 번 둔다. 그리는 것은 없다
 */
export function GuestClaim() {
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const userId = useSession((state) =>
    state.status === 'signedIn' ? (state.user?.id ?? null) : null,
  );
  // 표시 쿠키는 브라우저에서만 읽는다. 로그인하지 않았으면 볼 것이 없다
  const pending = userId !== null && hasGuestSession();
  const profile = useMyProfile({ enabled: pending });
  const ready = pending && profile.data !== undefined;

  useEffect(() => {
    if (!ready || userId === null || claimedFor === userId) return;
    claimedFor = userId;
    claimGuestCards().then(
      (ids) => {
        if (ids.length === 0) return;
        toast(`받아 둔 명함 ${ids.length}장을 연락처함으로 옮겼어요`);
        void queryClient.invalidateQueries({ queryKey: ['received-cards'] });
        queryClient.removeQueries({ queryKey: ['guest-cards'] });
        if (pathname.startsWith('/guest/') || pathname === '/claim')
          router.replace(
            ids.length === 1 ? contactPath(ids[0]) : CONTACTS_PATH,
          );
      },
      // 옮길 수 없는 세션(이미 옮겼거나 지남)은 서버 쪽이 쿠키를 버린다. 그 밖의 실패는 다음에 로그인할 때 다시 한다
      () => {
        claimedFor = null;
      },
    );
  }, [ready, userId, pathname, queryClient, router]);

  return null;
}
