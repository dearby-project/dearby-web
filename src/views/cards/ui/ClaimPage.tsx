'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { Button, Text } from '@dearby/design-system';
import { hasGuestSession } from '@/entities/card';
import { useSession } from '@/entities/session';
import { openLogin } from '@/features/auth';
import { startNavigation } from '@/shared/lib';
import { AppShell } from '@/widgets/app-shell';

const GUEST_HREF = '/guest/cards';

/**
 * 이어받기 안내(/claim#이관 코드): 게스트의 받은 명함 화면에서 "앱에서 이어받기"를 눌렀는데 앱이 열리지 않고 웹이 열렸을 때의 화면.
 * 이 주소는 앱 링크라 앱이 깔려 있으면 앱이 받는다. 웹은 코드를 쓰지 않는다: 주소에서 바로 지우고(이력 · 공유에 남지 않게) 안내만 한다.
 * 웹에서 가입 · 로그인하면 같은 브라우저의 게스트 세션으로 옮겨진다(features/claim-guest-cards)
 */
export function ClaimPage() {
  const status = useSession((state) => state.status);
  // 주소의 조각(이관 코드)을 지운다. Next가 이력에 둔 상태는 그대로 둔다
  useEffect(() => {
    if (window.location.hash)
      window.history.replaceState(
        window.history.state,
        '',
        window.location.pathname + window.location.search,
      );
  }, []);
  return (
    <AppShell title="앱에서 이어받기">
      <div className="flex flex-col items-start gap-3 py-6">
        <Text as="p" variant="body">
          앱에서 열리지 않았어요. 앱을 설치한 뒤 받은 명함 화면에서 다시 눌러
          주세요
        </Text>
        <Text as="p" variant="caption" tone="muted">
          웹에서 가입하거나 로그인해도 받아 둔 명함이 내 연락처함으로 옮겨져요
        </Text>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="mint" size="sm">
            <Link
              href={GUEST_HREF}
              onNavigate={() => startNavigation(GUEST_HREF)}
            >
              받아 둔 명함으로
            </Link>
          </Button>
          {status === 'signedOut' && (
            <Button size="sm" onClick={() => openLogin()}>
              웹에서 가입 · 로그인
            </Button>
          )}
        </div>
        {status === 'signedIn' && hasGuestSession() && (
          <Text as="p" variant="body" role="status">
            받아 둔 명함을 연락처함으로 옮기고 있어요
          </Text>
        )}
      </div>
    </AppShell>
  );
}
