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

/**
 * 이 브라우저의 알림 권한(그릴 때 읽는다). 서버가 그릴 때는 모른다(null). iOS Safari는 홈 화면에 추가한 웹 앱에서만 알림이 있다.
 * 사이트 설정에서 바꾼 것을 바로 따라가는 구독은 웹 푸시를 붙일 때 권한 흐름과 함께 정한다
 */
function useNotificationPermission() {
  return useSyncExternalStore<Permission | null>(
    () => () => {},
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
