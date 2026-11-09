'use client';

import { useState } from 'react';
import { Button, Text } from '@dearby/design-system';
import { PROVIDER_LABEL, useUnlinkIdentity } from '@/entities/identity';
import { restoreAccount, signOut, useSession } from '@/entities/session';
import { ApiError, errorMessage } from '@/shared/api';
import { useLoginModal } from '../model/login-modal';

// 복구할 수 없는 경우(서버 409). 로그아웃한 뒤 로그인 시트에 남기는 안내
const RESTORE_CLOSED: Record<string, string> = {
  RESTORE_PERIOD_EXPIRED:
    '탈퇴한 지 30일이 지나 복구할 수 없어요. 다시 로그인하면 새 계정으로 시작해요',
  NO_SIGN_IN_METHOD:
    '로그인 연결이 모두 끊겨 복구할 수 없어요. 다시 로그인하면 새 계정으로 시작해요',
};

/**
 * 탈퇴한 계정(roles에 DELETED)으로 로그인했을 때 로그인 시트 안(서버 #22, docs/api/auth.md "탈퇴와 복구").
 * 복구하기(주 행동이라 청록 채움, #48): 복구한 뒤 refresh로 원래 역할이 되면 LoginModal이 로그인했을 때처럼 시트를 닫고 가려던 화면으로 간다.
 * 복구하지 않기: 방금 로그인한 그 연결만 끊고 로그아웃해 로그인 버튼으로 돌아간다. 같은 외부 계정으로 다시 로그인하면 새 계정이다.
 * 복구 기간이 지났거나 연결이 모두 끊겼으면(409) 로그아웃하고 로그인 시트에 알린다.
 * 세션을 연 제공자를 모르면(BFF가 제공자를 기억하기 전의 로그인) 끊을 연결을 몰라 로그아웃만 둔다
 */
export function RestoreOptions() {
  const provider = useSession((state) => state.provider);
  const unlink = useUnlinkIdentity();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (task: () => Promise<void>, fallback: string) => {
    setBusy(true);
    setError(null);
    try {
      await task();
    } catch (e) {
      setError(errorMessage(e, fallback));
    } finally {
      setBusy(false);
    }
  };

  const restore = () =>
    run(async () => {
      try {
        await restoreAccount();
      } catch (e) {
        const closed =
          e instanceof ApiError && e.code && RESTORE_CLOSED[e.code];
        if (!closed) throw e;
        await signOut();
        useLoginModal.setState({ error: closed });
      }
    }, '복구하지 못했어요. 다시 시도해 주세요');

  // 이미 끊긴 연결(404, 다른 탭에서 끊음)이면 그대로 로그아웃한다
  const leave = () =>
    run(async () => {
      if (provider)
        await unlink.mutateAsync(provider).catch((e: unknown) => {
          if (!(e instanceof ApiError && e.status === 404)) throw e;
        });
      await signOut();
    }, '연결을 끊지 못했어요. 다시 시도해 주세요');

  return (
    <div className="flex flex-col gap-3 pt-2" aria-busy={busy}>
      <Text variant="body">
        탈퇴한 계정이에요. 복구하면 프로필과 프로젝트를 그대로 다시 쓸 수
        있어요.
      </Text>
      {provider && (
        <Text variant="caption" tone="muted">
          복구하지 않으면 이 {PROVIDER_LABEL[provider]} 로그인의 연결을 끊어요.
          같은 계정으로 다시 로그인하면 새 계정으로 시작해요.
        </Text>
      )}
      <Button block disabled={busy} onClick={restore}>
        복구하기
      </Button>
      <Button
        variant={provider ? 'destructive' : 'ghost'}
        block
        disabled={busy}
        onClick={leave}
      >
        {provider ? '복구하지 않기' : '로그아웃'}
      </Button>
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
