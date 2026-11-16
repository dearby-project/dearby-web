'use client';

import Link from 'next/link';
import {
  Badge,
  Button,
  ButtonGroup,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  type IconName,
} from '@dearby/design-system';
import { useUnreadCount } from '@/entities/notification';
import { useSession } from '@/entities/session';
import { startNavigation } from '@/shared/lib';
import { openLogin } from '../model/login-modal';
import { SESSION_ACTION_ID } from './LoginModal';

/**
 * 화면 머리 오른쪽 끝의 고정 자리(시안 ㉗-a: 설정·알림은 모든 탭에서 같은 자리). 첫 refresh가 끝나기 전에는 그리지 않는다.
 * 로그인했으면 설정 · 알림(디자인 시스템 GlassGroup과 같은 유리 캡슐, 이름은 툴팁), 아니면 로그인 버튼이다.
 * 알림 버튼에는 안 읽은 수 배지(빨강, 99개 넘으면 "99+")를 겹친다. 로그아웃은 설정 안에서만 한다
 */
export function AuthAction() {
  const status = useSession((state) => state.status);
  if (status === 'loading') return null;
  return status === 'signedIn' ? (
    <ButtonGroup variant="glass">
      <GlassLink
        id={SESSION_ACTION_ID}
        href="/settings"
        icon="settings"
        label="설정"
      />
      <NotificationLink />
    </ButtonGroup>
  ) : (
    <Button id={SESSION_ACTION_ID} size="sm" onClick={() => openLogin()}>
      로그인
    </Button>
  );
}

/** 알림 버튼과 안 읽은 수 배지. 읽기 이름에 수를 넣는다("알림, 안 읽음 3개") */
function NotificationLink() {
  const { data: unread = 0 } = useUnreadCount();
  return (
    <span className="relative">
      <GlassLink
        href="/notifications"
        icon="bell"
        label="알림"
        spoken={unread > 0 ? `알림, 안 읽음 ${unread}개` : undefined}
      />
      {unread > 0 && (
        <Badge
          variant="count"
          aria-hidden
          className="pointer-events-none absolute -right-1 -top-1 h-[18px] min-w-[18px] px-1 text-[11px] tabular-nums"
        >
          {unread > 99 ? '99+' : unread}
        </Badge>
      )}
    </span>
  );
}

function GlassLink({
  id,
  href,
  icon,
  label,
  spoken,
}: {
  id?: string;
  href: string;
  icon: IconName;
  label: string;
  /** 화면 읽기 이름(없으면 label) */
  spoken?: string;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button asChild variant="plain" size="icon-sm" icon={icon}>
          <Link
            id={id}
            href={href}
            aria-label={spoken ?? label}
            onNavigate={() => startNavigation(href)}
          />
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
