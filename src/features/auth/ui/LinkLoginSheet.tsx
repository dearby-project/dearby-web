'use client';

import { useState } from 'react';
import { Sheet, Text } from '@dearby/design-system';
import { PROVIDER_LABEL, useLinkIdentity } from '@/entities/identity';
import { ApiError, errorMessage } from '@/shared/api';
import { AdaptiveSheetContent } from '@/shared/ui';
import { APPLE_SERVICES_ID, GOOGLE_CLIENT_ID } from '../config';
import { appleCredential, isAppleCancel } from '../lib/apple-id';
import { isProviderDisabled } from '../model/errors';
import { AppleButton } from './AppleButton';
import { GoogleButton } from './GoogleButton';

type LinkProvider = 'apple' | 'google';

/** 그 제공자를 연결할 수 있는지(클라이언트 id가 있는지). 없으면 연결 줄을 숨긴다 */
export const canLink = (provider: LinkProvider) =>
  (provider === 'apple' ? APPLE_SERVICES_ID : GOOGLE_CLIENT_ID) !== '';

function linkErrorMessage(name: string, error: unknown) {
  if (error instanceof ApiError) {
    if (error.code === 'IDENTITY_ALREADY_LINKED')
      return `이 ${name} 계정은 다른 Dearby 계정에 연결돼 있어요`;
    if (error.code === 'PROVIDER_ALREADY_LINKED')
      return `다른 ${name} 계정이 이미 연결돼 있어요`;
    if (isProviderDisabled(error)) return '지금은 연결할 수 없어요';
    // 증표 확인 실패, nonce 만료·이미 씀
    if (error.status === 401)
      return `${name} 계정을 확인하지 못했어요. 다시 시도해 주세요`;
  }
  return errorMessage(error, '연결하지 못했어요. 다시 시도해 주세요');
}

/**
 * 로그인 수단 연결 시트(설정 › 계정, 애플·구글): 로그인 시트와 같은 그 회사 버튼으로 증표를 받아 연결한다(POST /v1/identities/{provider}).
 * 연결하면 닫힌다. 디스코드는 디스코드 화면을 다녀오는 흐름이라 시트 없이 바로 떠난다(features/edit-profile)
 */
export function LinkLoginSheet({
  provider,
  open,
  onOpenChange,
}: {
  provider: LinkProvider;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <AdaptiveSheetContent title={`${PROVIDER_LABEL[provider]} 연결`}>
        <LinkOptions provider={provider} onLinked={() => onOpenChange(false)} />
      </AdaptiveSheetContent>
    </Sheet>
  );
}

function LinkOptions({
  provider,
  onLinked,
}: {
  provider: LinkProvider;
  onLinked: () => void;
}) {
  const link = useLinkIdentity();
  const [error, setError] = useState<string | null>(null);
  // 애플 nonce는 한 번만 쓰므로 실패하면 버튼을 새로 그려 새 nonce를 받는다(구글은 model/google이 새로 받는다)
  const [appleRetry, setAppleRetry] = useState(0);
  const name = PROVIDER_LABEL[provider];

  const send = (credential: object) => {
    setError(null);
    link.mutate(
      { provider, credential },
      {
        onSuccess: onLinked,
        onError: (e) => {
          setError(linkErrorMessage(name, e));
          if (provider === 'apple') setAppleRetry((prev) => prev + 1);
        },
      },
    );
  };
  const unavailable = (e: unknown) =>
    setError(
      isProviderDisabled(e)
        ? '지금은 연결할 수 없어요'
        : '연결 버튼을 불러오지 못했어요',
    );

  return (
    <div className="flex flex-col gap-3 pt-2" aria-busy={link.isPending}>
      {provider === 'apple' ? (
        <AppleButton
          key={appleRetry}
          onSignIn={(data, nonce) => send(appleCredential(data, nonce))}
          onFailure={(code) => {
            if (!isAppleCancel(code))
              setError('연결하지 못했어요. 다시 시도해 주세요');
          }}
          onUnavailable={unavailable}
        />
      ) : (
        <GoogleButton onCredential={send} onUnavailable={unavailable} />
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
