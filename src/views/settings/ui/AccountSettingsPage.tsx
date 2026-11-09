'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import { Icon, ListGroup, ListRow, Text } from '@dearby/design-system';
import { isProfileMissing, useMyProfile } from '@/entities/profile';
import { deleteAccount, signOut } from '@/entities/session';
import { HandleSheet } from '@/features/edit-profile';
import { errorMessage } from '@/shared/api';
import { ConfirmSheet, LoadError, LoadingRegion } from '@/shared/ui';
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
 * 계정 삭제 줄(시안 ㉗-c .prow.del: 로그아웃 줄처럼 가운데, 빨강 글자)과 확인 시트(탈퇴라 빨강 채움, 서버 #22).
 * 안내는 30일 안 복구와, 탈퇴한 계정의 핸들을 2년 동안 다시 쓸 수 없다는 것(#48 사용자 결정).
 * 지우면 홈으로 옮기고 이 화면이 사라질 때 로그아웃한다. 먼저 로그아웃하면 이 화면의 로그인 막기가 로그인 시트를 띄운다(설정의 로그아웃과 같다)
 */
function DeleteAccountRow() {
  const router = useRouter();
  const remove = useMutation({ mutationFn: deleteAccount });
  const [confirming, setConfirming] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (leaving) return () => void signOut();
  }, [leaving]);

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
      <ConfirmSheet
        open={confirming}
        onOpenChange={close}
        title="계정 삭제"
        message={
          '프로필과 프로젝트가 더 이상 보이지 않아요. 30일 안에 다시 로그인하면 복구할 수 있고, 그 뒤에는 모두 지워져요\n' +
          '탈퇴해도 지금 핸들은 2년 동안 다시 쓸 수 없어요'
        }
        action="계정 삭제"
        variant="destructive-fill"
        pending={remove.isPending || leaving}
        error={
          remove.error
            ? errorMessage(
                remove.error,
                '계정을 삭제하지 못했어요. 다시 시도해 주세요',
              )
            : undefined
        }
        onConfirm={() =>
          remove.mutate(undefined, {
            onSuccess: () => {
              setLeaving(true);
              router.replace('/');
            },
          })
        }
      />
    </>
  );
}
