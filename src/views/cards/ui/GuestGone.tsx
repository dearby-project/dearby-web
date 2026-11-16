'use client';

import Link from 'next/link';
import { Button, Text } from '@dearby/design-system';
import { CONTACTS_PATH } from '@/entities/card';
import { useSession } from '@/entities/session';
import { openLogin } from '@/features/auth';
import { startNavigation } from '@/shared/lib';

/** 게스트 세션이 없을 때(받은 적이 없거나, 30일이 지났거나, 이미 계정으로 옮겼다). 서버 쪽이 쿠키를 버린 뒤다 */
export function GuestGone() {
  const status = useSession((state) => state.status);
  return (
    <div className="flex flex-col items-start gap-3 py-6">
      <Text as="p" variant="body">
        받아 둔 명함을 찾을 수 없어요. 30일이 지났거나 이미 계정으로 옮겼어요
      </Text>
      {status !== 'signedIn' && (
        <Text as="p" variant="caption" tone="muted">
          로그인하면 연락처함에서 받은 명함을 볼 수 있어요
        </Text>
      )}
      <div className="flex gap-2">
        {status === 'signedIn' ? (
          <Button asChild size="sm">
            <Link
              href={CONTACTS_PATH}
              onNavigate={() => startNavigation(CONTACTS_PATH)}
            >
              연락처 보기
            </Link>
          </Button>
        ) : (
          <Button size="sm" onClick={() => openLogin(CONTACTS_PATH)}>
            로그인
          </Button>
        )}
        <Button asChild variant="mint" size="sm">
          <Link href="/" onNavigate={() => startNavigation('/')}>
            홈으로
          </Link>
        </Button>
      </div>
    </div>
  );
}
