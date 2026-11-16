'use client';

import { useSyncExternalStore } from 'react';
import { ListGroup, ListRow, Switch, Text, toast } from '@dearby/design-system';
import {
  useNotificationSettings,
  useUpdateNotificationSettings,
  type NotificationSettings,
} from '@/entities/notification';
import { errorMessage } from '@/shared/api';
import { LoadError } from '@/shared/ui';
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

/** 켜고 끄는 줄(시안 ㉗-d의 묶음 · 이름). 행사 진행 중 표시(eventInProgress)는 Android 앱의 진행 중 알림이라 웹에 두지 않는다 */
const ROWS: {
  group: string;
  key: keyof NotificationSettings;
  title: string;
  hint: string;
}[] = [
  {
    group: '모집',
    key: 'newRecruitment',
    title: '새 모집 알림',
    hint: '팔로우한 곳이 새 모집을 열면 알려요',
  },
  {
    group: '내 활동',
    key: 'stageQuestion',
    title: '선발 결과 묻기',
    hint: '발표일에 결과가 어땠는지 물어봐요',
  },
];

/**
 * 알림(시안 ㉗-d, 로그인해야 열린다): 종류마다 앱 푸시를 켜고 끄는 스위치(GET · PATCH /v1/notification-settings/me, 바로 바뀌고 실패하면 되돌린다)와
 * 이 브라우저의 알림 권한. 설정은 푸시만 켜고 꺼서 꺼도 알림 목록에는 남는다. 웹 푸시(FCM)는 하지 않아 권한을 묻지 않는다
 */
export function NotificationSettingsPage() {
  const permission = useNotificationPermission();
  const settings = useNotificationSettings();
  const update = useUpdateNotificationSettings();
  return (
    <AppShell active="profile" title="알림">
      <div className="flex flex-col gap-5 pt-2">
        <Text as="p" variant="body" tone="muted">
          휴대폰 앱의 푸시 알림을 켜고 꺼요. 꺼도 알림 목록에는 남아요
        </Text>
        {settings.isError && !settings.data ? (
          <LoadError
            message="알림 설정을 불러오지 못했어요"
            onRetry={() => void settings.refetch()}
          />
        ) : (
          ROWS.map((row) => (
            <ListGroup key={row.key} title={row.group}>
              <ListRow
                title={row.title}
                subtitle={row.hint}
                trailing={
                  <Switch
                    aria-label={row.title}
                    checked={settings.data?.[row.key] ?? false}
                    disabled={!settings.data}
                    onCheckedChange={(on) =>
                      update.mutate(
                        { [row.key]: on },
                        {
                          onError: (error) =>
                            toast(
                              errorMessage(
                                error,
                                '바꾸지 못했어요. 다시 시도해 주세요',
                              ),
                            ),
                        },
                      )
                    }
                  />
                }
              />
            </ListGroup>
          ))
        )}
        <ListGroup title="이 브라우저">
          <ListRow
            icon="bell"
            title="브라우저 알림"
            trailing={permission && PERMISSION_LABEL[permission]}
          />
        </ListGroup>
        <Text as="p" variant="caption" tone="muted">
          웹에서는 푸시 알림을 보내지 않아요. 새 알림은 화면 위 종에 숫자로
          보여요
        </Text>
      </div>
    </AppShell>
  );
}
