'use client';

import { useState } from 'react';
import { Icon, ListGroup, ListRow, Text } from '@dearby/design-system';
import { isProfileMissing, useMyProfile } from '@/entities/profile';
import { HandleSheet } from '@/features/edit-profile';
import { LoadError, LoadingRegion } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';
import { LoginMethods } from './LoginMethods';
import { SettingsRowSkeleton } from './rows';

const joinedDay = new Intl.DateTimeFormat('ko-KR', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  timeZone: 'Asia/Seoul',
});

/**
 * 계정(시안 ㉗-c, 로그인해야 열린다): 핸들(누르면 바꾸기 시트 ㉗-c2) → 연결된 로그인 → 가입일(프로필을 만든 날).
 * 패스키는 서버에 없고 계정 삭제는 서버의 복구 가능한 탈퇴(#22) 뒤에 붙인다(#39). 프로필이 아직 없으면 핸들·가입일 없이 연결된 로그인만 보인다
 */
export function AccountSettingsPage() {
  const { data: profile, error, refetch } = useMyProfile();
  const [handleOpen, setHandleOpen] = useState(false);
  return (
    <AppShell active="profile" title="계정">
      <div className="flex flex-col pt-2">
        <LoadingRegion loading={!profile && !error}>
          {profile ? (
            <ListGroup>
              <ListRow
                icon="profile"
                title="핸들"
                trailing={
                  <>
                    @{profile.handle}
                    <Icon name="chevronRight" className="size-4" />
                  </>
                }
                onClick={() => setHandleOpen(true)}
              />
            </ListGroup>
          ) : !error ? (
            <div aria-hidden className="rounded-md bg-muted">
              <SettingsRowSkeleton />
            </div>
          ) : (
            !isProfileMissing(error) && (
              <LoadError
                message="프로필을 불러오지 못했어요"
                onRetry={() => void refetch()}
              />
            )
          )}
        </LoadingRegion>
        <LoginMethods />
        {profile && (
          <Text variant="caption" tone="muted" className="mt-1.5 px-4">
            {joinedDay.format(new Date(profile.joinedAt))} 가입
          </Text>
        )}
      </div>
      {profile && (
        <HandleSheet
          open={handleOpen}
          onOpenChange={setHandleOpen}
          current={profile.handle}
        />
      )}
    </AppShell>
  );
}
