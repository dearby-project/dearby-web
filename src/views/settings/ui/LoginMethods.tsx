'use client';

import { useState } from 'react';
import { Button, Icon, ListGroup, ListRow } from '@dearby/design-system';
import {
  PROVIDER_LABEL,
  useMyIdentities,
  useUnlinkIdentity,
  type IdentityProvider,
} from '@/entities/identity';
import { canLink, LinkLoginSheet } from '@/features/auth';
import {
  canConnectDiscord,
  startDiscordConnect,
} from '@/features/edit-profile';
import { ApiError, errorMessage } from '@/shared/api';
import { ConfirmDialog, LoadError, LoadingRegion } from '@/shared/ui';
import { LoginMethodsSkeleton, PROVIDERS } from './skeletons';

/** 디스코드 연결을 마치면 돌아올 화면 */
const RETURN_PATH = '/settings/account';

const canConnect = (provider: IdentityProvider) =>
  provider === 'discord' ? canConnectDiscord() : canLink(provider);

const unlinkErrorMessage = (error: unknown) =>
  error instanceof ApiError && error.code === 'LAST_SIGN_IN_METHOD'
    ? // 프로필 수정의 디스코드 끊기 알림과 같은 뜻(#61). 어느 제공자인지는 대화상자 제목에 있다
      '유일한 로그인 수단이라 해제할 수 없어요. 다른 로그인 수단을 먼저 연결해 주세요'
    : errorMessage(error, '해제하지 못했어요. 다시 시도해 주세요');

/**
 * 연결된 로그인(시안 ㉗-c): 연결한 제공자는 체크 · 이메일(없으면 이름) · 해제, 연결하지 않은 제공자는 연결하기 줄.
 * 애플·구글 연결은 그 회사 버튼이 있는 시트, 디스코드는 디스코드 화면을 다녀와 이 화면으로 돌아온다.
 * 연결할 수 없는 제공자(클라이언트 id 없음, 서버가 꺼 둠)의 연결하기 줄은 숨긴다.
 * 하나만 연결돼 있으면 해제를 두지 않고, 다른 탭에서 해제해 서버가 409 LAST_SIGN_IN_METHOD를 주면 확인 대화상자에 알린다.
 * 이미 해제된 것(404)이면 목록을 다시 불러오고 대화상자를 닫는다
 */
export function LoginMethods() {
  const { data: identities, error, refetch } = useMyIdentities();
  const unlink = useUnlinkIdentity();
  // 시트 · 대화상자가 닫히는 동안에도 제목이 남게 고른 제공자와 열림을 따로 둔다
  const [linkTarget, setLinkTarget] = useState<'apple' | 'google'>('apple');
  const [linking, setLinking] = useState(false);
  const [unlinkTarget, setUnlinkTarget] = useState<IdentityProvider>('apple');
  const [unlinking, setUnlinking] = useState(false);
  const unlinkName = PROVIDER_LABEL[unlinkTarget];

  const closeUnlink = (open: boolean) => {
    setUnlinking(open);
    if (!open) unlink.reset();
  };

  return (
    <>
      <LoadingRegion loading={!identities && !error}>
        {identities ? (
          <ListGroup title="연결된 로그인">
            {PROVIDERS.map((provider) => {
              const name = PROVIDER_LABEL[provider];
              const identity = identities.find(
                (item) => item.provider === provider,
              );
              if (identity)
                return (
                  <ListRow
                    key={provider}
                    icon="checkmark"
                    title={name}
                    subtitle={[identity.email ?? identity.displayName, '연결됨']
                      .filter(Boolean)
                      .join(' · ')}
                    trailing={
                      identities.length > 1 && (
                        <Button
                          variant="destructive"
                          size="sm"
                          aria-label={`${name} 연결 해제`}
                          data-sheet-skip
                          onClick={() => {
                            setUnlinkTarget(provider);
                            setUnlinking(true);
                          }}
                        >
                          해제
                        </Button>
                      )
                    }
                  />
                );
              if (!canConnect(provider)) return null;
              return (
                <ListRow
                  key={provider}
                  asChild
                  add
                  icon="addCircle"
                  title={name}
                  trailing={
                    <>
                      연결하기
                      <Icon name="chevronRight" className="size-4" />
                    </>
                  }
                >
                  {/* 해제 · 연결하기는 시트가 닫힐 때 초점을 대신 받을 곳으로 먼저 고르지 않는다(디스코드 연결은 화면을 떠난다, 다른 곳이 없을 때만) */}
                  <button
                    type="button"
                    data-sheet-skip
                    onClick={() => {
                      if (provider === 'discord')
                        return void startDiscordConnect(RETURN_PATH);
                      setLinkTarget(provider);
                      setLinking(true);
                    }}
                  />
                </ListRow>
              );
            })}
          </ListGroup>
        ) : error ? (
          <LoadError
            message="연결된 로그인을 불러오지 못했어요"
            onRetry={() => void refetch()}
          />
        ) : (
          <LoginMethodsSkeleton />
        )}
      </LoadingRegion>
      <LinkLoginSheet
        provider={linkTarget}
        open={linking}
        onOpenChange={setLinking}
      />
      <ConfirmDialog
        open={unlinking}
        onOpenChange={closeUnlink}
        title={`${unlinkName} 연결 해제`}
        message={`해제하면 ${unlinkName}로 로그인할 수 없어요`}
        action="해제"
        variant="destructive-fill"
        pending={unlink.isPending}
        error={unlink.error ? unlinkErrorMessage(unlink.error) : undefined}
        onConfirm={() =>
          unlink.mutate(unlinkTarget, {
            onSuccess: () => closeUnlink(false),
            onError: (e) => {
              if (e instanceof ApiError && e.status === 404) closeUnlink(false);
            },
          })
        }
      />
    </>
  );
}
