'use client';

import Link from 'next/link';
import {
  Button,
  ButtonGroup,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  type IconName,
} from '@dearby/design-system';
import { isDeletedAccount, useSession } from '@/entities/session';
import { startNavigation } from '@/shared/lib';
import { openLogin } from '../model/login-modal';
import { SESSION_ACTION_ID } from './LoginModal';

/**
 * 화면 머리 오른쪽 끝의 고정 자리(시안 ㉗-a: 설정·알림은 모든 탭에서 같은 자리). 첫 refresh가 끝나기 전에는 그리지 않는다.
 * 로그인했으면 설정 · 알림(디자인 시스템 GlassGroup과 같은 유리 캡슐, 이름은 툴팁), 아니면 로그인 버튼이다.
 * 로그아웃은 설정 안에서만 한다. 탈퇴 계정은 로그인 버튼이 연 시트에서 탈퇴 안내와 로그아웃을 본다
 */
export function AuthAction() {
  const status = useSession((state) => state.status);
  const signedIn = useSession(
    (state) => state.status === 'signedIn' && !isDeletedAccount(state.user),
  );
  if (status === 'loading') return null;
  return signedIn ? (
    <ButtonGroup variant="glass">
      <GlassLink
        id={SESSION_ACTION_ID}
        href="/settings"
        icon="settings"
        label="설정"
      />
      <GlassLink href="/notifications" icon="bell" label="알림" />
    </ButtonGroup>
  ) : (
    <Button id={SESSION_ACTION_ID} size="sm" onClick={() => openLogin()}>
      로그인
    </Button>
  );
}

function GlassLink({
  id,
  href,
  icon,
  label,
}: {
  id?: string;
  href: string;
  icon: IconName;
  label: string;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button asChild variant="plain" size="icon-sm" icon={icon}>
          <Link
            id={id}
            href={href}
            aria-label={label}
            onNavigate={() => startNavigation(href)}
          />
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
