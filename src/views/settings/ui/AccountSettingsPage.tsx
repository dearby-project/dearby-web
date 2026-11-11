'use client';

import { useState } from 'react';
import { Icon, ListGroup, ListRow, Text } from '@dearby/design-system';
import { isProfileMissing, useMyProfile } from '@/entities/profile';
import { HandleSheet } from '@/features/edit-profile';
import { ConfirmDialog, LoadError, LoadingRegion } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';
import { useDeleteAccount } from '../model/delete-account';
import { LoginMethods } from './LoginMethods';
import { HandleRowSkeleton } from './skeletons';

const joinedDay = new Intl.DateTimeFormat('ko-KR', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  timeZone: 'Asia/Seoul',
});

/**
 * 계정(시안 ㉗-c, 로그인해야 열린다): 핸들(누르면 바꾸기 시트 ㉗-c2) → 연결된 로그인 → 계정 삭제 → 가입일(프로필을 만든 날).
 * 패스키는 서버에 없다. 프로필이 아직 없으면 핸들·가입일 없이 연결된 로그인과 계정 삭제만 보인다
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
            <HandleRowSkeleton />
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
        <DeleteAccountRow />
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

/**
 * 계정 삭제 줄(시안 ㉗-c .prow.del: 로그아웃 줄처럼 가운데, 빨강 글자)과 확인 대화상자(탈퇴라 빨강 채움).
 * 안내는 되돌릴 수 없고 로그인 연결이 모두 끊기며 30일 뒤 지워진다는 것(2026-11-10 사용자 결정, #75)과, 탈퇴한 계정의 핸들을 2년 동안 다시 쓸 수 없다는 것(#48 사용자 결정).
 * 지우는 흐름(홈으로 옮기고 화면이 사라질 때 로그아웃)은 model의 useDeleteAccount
 */
function DeleteAccountRow() {
  const remove = useDeleteAccount();
  const [confirming, setConfirming] = useState(false);

  const close = (open: boolean) => {
    setConfirming(open);
    if (!open) remove.reset();
  };

  return (
    <>
      <ListGroup className="mt-7">
        <ListRow
          title="계정 삭제"
          onClick={() => setConfirming(true)}
          className="justify-center"
        >
          <ListRow.Title className="text-destructive" />
        </ListRow>
      </ListGroup>
      <ConfirmDialog
        open={confirming}
        onOpenChange={close}
        title="계정 삭제"
        message={
          '되돌릴 수 없어요. 로그인 연결이 모두 끊기고 프로필과 프로젝트는 바로 보이지 않아요. 30일 뒤에는 모두 지워져요\n' +
          '탈퇴해도 지금 핸들은 2년 동안 다시 쓸 수 없어요'
        }
        action="계정 삭제"
        variant="destructive-fill"
        pending={remove.pending}
        error={remove.error}
        onConfirm={remove.confirm}
      />
    </>
  );
}
