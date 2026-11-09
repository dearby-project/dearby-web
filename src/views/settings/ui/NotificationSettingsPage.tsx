'use client';

import { useSyncExternalStore } from 'react';
import { ListGroup, ListRow } from '@dearby/design-system';
import { AppShell } from '@/widgets/app-shell';

type Permission = NotificationPermission | 'unsupported';

const PERMISSION_LABEL: Record<Permission, string> = {
  granted: '허용됨',
  denied: '차단됨',
  default: '아직 묻지 않음',
  unsupported: '지원하지 않음',
};

// 주소창의 사이트 설정에서 바꾸면 바로 따라간다(Permissions API가 있는 브라우저)
function subscribe(onChange: () => void) {
  let status: PermissionStatus | undefined;
  let active = true;
  navigator.permissions
    ?.query({ name: 'notifications' })
    .then((result) => {
      if (!active) return;
      status = result;
      status.addEventListener('change', onChange);
    })
    .catch(() => {});
  return () => {
    active = false;
    status?.removeEventListener('change', onChange);
  };
}

/** 이 브라우저의 알림 권한. 서버가 그릴 때는 모른다(null). iOS Safari는 홈 화면에 추가한 웹 앱에서만 알림이 있다 */
function useNotificationPermission() {
  return useSyncExternalStore<Permission | null>(
    subscribe,
    () =>
      typeof Notification === 'undefined'
        ? 'unsupported'
        : Notification.permission,
    () => null,
  );
}

/**
 * 알림(시안 ㉗-d, 로그인해야 열린다): 지금은 브라우저 알림 권한 상태만 보인다.
 * 웹 푸시(FCM, 서버 #53) 구독·시험 알림·화면 안 알림과 알림 종류별 켜고 끄기는 서버 API와 Firebase 웹 설정이 생긴 뒤 붙인다(#39).
 * 권한을 미리 묻지 않는다(구독 없이 물으면 한 번뿐인 허락을 쓸데없이 쓴다)
 */
export function NotificationSettingsPage() {
  const permission = useNotificationPermission();
  return (
    <AppShell active="profile" title="알림">
      <ListGroup className="pt-2">
        <ListRow
          icon="bell"
          title="브라우저 알림"
          trailing={permission && PERMISSION_LABEL[permission]}
        />
      </ListGroup>
    </AppShell>
  );
}
