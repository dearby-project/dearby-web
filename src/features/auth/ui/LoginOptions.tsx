'use client';

import { useState } from 'react';
import { Button, Text } from '@dearby/design-system';
import { isDeletedAccount, signIn, useSession } from '@/entities/session';
import { AppleLogo, DiscordLogo } from '@/shared/ui';
import { DISCORD_CLIENT_ID, GOOGLE_CLIENT_ID } from '../config';
import { isProviderDisabled, signInErrorMessage } from '../model/errors';
import { startAppleSignIn, startDiscordSignIn } from '../model/redirect';
import { DeletedAccountNotice } from './DeletedAccountNotice';
import { GoogleButton } from './GoogleButton';

type Provider = 'apple' | 'google' | 'discord';

// 클라이언트 id가 없는 제공자는 처음부터 뺀다(애플은 서버가 인가 주소를 만들어 id가 필요 없다)
const CONFIGURED = (['apple', 'google', 'discord'] as const).filter(
  (p) => p === 'apple' || (p === 'google' ? GOOGLE_CLIENT_ID : DISCORD_CLIENT_ID),
);

// 제공자 버튼은 구글 버튼(GIS)과 같은 높이 40의 캡슐로 맞춘다. 색은 각 제공자 안내를 따른다(애플 검정·다크에선 흰색, 디스코드 #5865F2)
const providerButton = 'h-10 w-full rounded-full px-4 [&_svg]:size-[18px]';

/** 로그인 시트 안: 애플·구글·디스코드 버튼. 꺼진 제공자(id 없음, 서버 503 PROVIDER_DISABLED)는 숨긴다. */
export function LoginOptions({ onSignedIn }: { onSignedIn: () => void }) {
  const user = useSession((state) => state.user);
  // 서버가 꺼 둔 제공자(503 PROVIDER_DISABLED)
  const [hidden, setHidden] = useState<ReadonlySet<Provider>>(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // 구글 nonce는 한 번만 쓰므로 실패하면 버튼을 새로 그려 새 nonce를 받는다
  const [googleKey, setGoogleKey] = useState(0);

  if (isDeletedAccount(user)) return <DeletedAccountNotice />;

  const hide = (provider: Provider) => setHidden((prev) => new Set(prev).add(provider));
  const fail = (provider: Provider, e: unknown) => {
    if (isProviderDisabled(e)) hide(provider);
    else setError(signInErrorMessage(e));
  };

  // 성공하면 제공자 화면으로 떠난다. 떠나지 못하면(서버 503, 안전하지 않은 주소라 crypto.subtle이 없을 때 등) 안내한다
  const go = async (provider: 'apple' | 'discord', start: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await start();
    } catch (e) {
      setBusy(false);
      fail(provider, e);
    }
  };

  const onGoogle = async (idToken: string, nonce: string) => {
    setBusy(true);
    setError(null);
    try {
      const session = await signIn('google', { idToken, nonce });
      if (!isDeletedAccount(session.user)) onSignedIn();
    } catch (e) {
      fail('google', e);
      setGoogleKey((key) => key + 1);
    } finally {
      setBusy(false);
    }
  };

  const onGoogleUnavailable = (e: unknown) => {
    hide('google');
    if (!isProviderDisabled(e)) setError('구글 로그인을 불러오지 못했어요');
  };

  const shown = CONFIGURED.filter((p) => !hidden.has(p));

  return (
    <div className="flex flex-col gap-3 pt-2">
      {shown.includes('apple') && (
        <Button variant="plain" disabled={busy} onClick={() => go('apple', startAppleSignIn)} className={`${providerButton} bg-black text-white dark:bg-white dark:text-black`}>
          <AppleLogo />
          Apple로 계속하기
        </Button>
      )}
      {shown.includes('google') && <GoogleButton key={googleKey} onCredential={onGoogle} onUnavailable={onGoogleUnavailable} />}
      {shown.includes('discord') && (
        <Button variant="plain" disabled={busy} onClick={() => go('discord', startDiscordSignIn)} className={`${providerButton} bg-[#5865F2] text-white`}>
          <DiscordLogo />
          Discord로 계속하기
        </Button>
      )}
      {shown.length === 0 && !error && <Text variant="body" tone="muted">지금은 로그인할 수 없어요</Text>}
      {error && (
        <Text variant="caption" tone="destructive" role="alert" className="text-center">
          {error}
        </Text>
      )}
    </div>
  );
}
