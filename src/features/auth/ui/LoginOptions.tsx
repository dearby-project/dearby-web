'use client';

import { useState, type ReactNode } from 'react';
import { Button, Text } from '@dearby/design-system';
import { isDeletedAccount, signIn, useSession } from '@/entities/session';
import { DiscordLogo } from '@/shared/ui';
import {
  APPLE_SERVICES_ID,
  DISCORD_CLIENT_ID,
  GOOGLE_CLIENT_ID,
} from '../config';
import { appleDisplayName, type AppleSignInData } from '../lib/apple-id';
import { isProviderDisabled, signInErrorMessage } from '../model/errors';
import { useLoginModal } from '../model/login-modal';
import { startDiscordSignIn } from '../model/redirect';
import { AppleButton } from './AppleButton';
import { DeletedAccountNotice } from './DeletedAccountNotice';
import { GoogleButton } from './GoogleButton';

type Provider = 'apple' | 'google' | 'discord';

// 버튼 순서·문구·크기는 여기서만 정한다(시안이 없어 사용자 확인 중). 모두 높이 40 캡슐이고 같은 폭이다.
// 애플·구글 버튼은 각 회사 스크립트가 그리고(문구는 "Apple로 계속하기"·"Google 계정으로 계속하기"), 디스코드만 직접 그린다
const ORDER: readonly Provider[] = ['apple', 'google', 'discord'];
const CLIENT_IDS: Record<Provider, string> = {
  apple: APPLE_SERVICES_ID,
  google: GOOGLE_CLIENT_ID,
  discord: DISCORD_CLIENT_ID,
};
const DISCORD_LABEL = 'Discord로 계속하기';
const discordButton =
  'h-10 w-full rounded-full bg-[#5865F2] px-4 text-white [&_svg]:size-[18px]';

// 클라이언트 id가 없는 제공자는 처음부터 뺀다
const CONFIGURED = ORDER.filter((p) => CLIENT_IDS[p]);
// 애플 팝업을 사용자가 닫거나 취소했을 때 오는 오류 코드
const APPLE_CANCEL = new Set([
  'popup_closed_by_user',
  'user_cancelled_authorize',
]);

/** 로그인 시트 안: 애플·구글·디스코드 버튼. 꺼진 제공자(id 없음, 서버 503 PROVIDER_DISABLED)는 숨긴다. */
export function LoginOptions({ onSignedIn }: { onSignedIn: () => void }) {
  const user = useSession((state) => state.user);
  // 서버가 꺼 둔 제공자(503 PROVIDER_DISABLED)
  const [hidden, setHidden] = useState<ReadonlySet<Provider>>(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // 애플·구글 nonce는 한 번만 쓰므로 실패하면 버튼을 새로 그려 새 nonce를 받는다
  const [retry, setRetry] = useState({ apple: 0, google: 0 });

  if (isDeletedAccount(user)) return <DeletedAccountNotice />;

  const hide = (provider: Provider) =>
    setHidden((prev) => new Set(prev).add(provider));
  const unavailable = (provider: Provider, e: unknown) => {
    hide(provider);
    if (!isProviderDisabled(e)) setError('로그인 버튼을 불러오지 못했어요');
  };

  const exchange = async (provider: 'apple' | 'google', credential: object) => {
    setBusy(true);
    setError(null);
    try {
      const session = await signIn(provider, credential);
      if (!isDeletedAccount(session.user)) onSignedIn();
    } catch (e) {
      if (isProviderDisabled(e)) hide(provider);
      else setError(signInErrorMessage(e));
      setRetry((prev) => ({ ...prev, [provider]: prev[provider] + 1 }));
    } finally {
      setBusy(false);
    }
  };

  const onApple = (data: AppleSignInData, nonce: string) =>
    exchange('apple', {
      idToken: data.authorization.id_token,
      nonce,
      code: data.authorization.code,
      displayName: appleDisplayName(data.user),
    });

  const onAppleFailure = (code: string) => {
    if (!APPLE_CANCEL.has(code))
      setError('로그인하지 못했어요. 다시 시도해 주세요');
  };

  // 성공하면 디스코드 화면으로 떠난다. 떠나지 못하면(안전하지 않은 주소라 crypto.subtle이 없을 때 등) 안내한다
  const goDiscord = async () => {
    setBusy(true);
    setError(null);
    try {
      await startDiscordSignIn(useLoginModal.getState().next ?? undefined);
    } catch (e) {
      setBusy(false);
      setError(signInErrorMessage(e));
    }
  };

  const shown = CONFIGURED.filter((p) => !hidden.has(p));
  const buttons: Record<Provider, ReactNode> = {
    apple: (
      <AppleButton
        key={`apple-${retry.apple}`}
        onSignIn={onApple}
        onFailure={onAppleFailure}
        onUnavailable={(e) => unavailable('apple', e)}
      />
    ),
    google: (
      <GoogleButton
        key={`google-${retry.google}`}
        onCredential={(idToken, nonce) =>
          exchange('google', { idToken, nonce })
        }
        onUnavailable={(e) => unavailable('google', e)}
      />
    ),
    discord: (
      <Button
        key="discord"
        variant="plain"
        disabled={busy}
        onClick={goDiscord}
        className={discordButton}
      >
        <DiscordLogo />
        {DISCORD_LABEL}
      </Button>
    ),
  };

  return (
    <div className="flex flex-col gap-3 pt-2" aria-busy={busy}>
      {shown.map((p) => buttons[p])}
      {shown.length === 0 && !error && (
        <Text variant="body" tone="muted">
          지금은 로그인할 수 없어요
        </Text>
      )}
      {error && (
        <Text
          variant="caption"
          tone="destructive"
          role="alert"
          className="text-center"
        >
          {error}
        </Text>
      )}
    </div>
  );
}
