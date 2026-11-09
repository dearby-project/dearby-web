'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Text } from '@dearby/design-system';
import {
  completeDiscordSignIn,
  DeletedAccountNotice,
  type RedirectResult,
} from '@/features/auth';
import {
  completeDiscordConnect,
  CONNECT_RETURN_PATH,
  isDiscordConnectReturn,
} from '@/features/edit-profile';

/**
 * 디스코드 화면에서 돌아오는 페이지. 로그인을 마치면 떠났던 화면(또는 가려던 화면)으로 가고, 실패하면 안내와 돌아가기 버튼을 보인다.
 * 프로필 수정의 디스코드 연결(연락처)도 같은 주소로 돌아온다(디스코드 포털·서버에 등록한 redirect URI가 하나라서).
 * 이 탭의 연결 요청에 대한 답이면 연결을 마치고 프로필 수정으로 돌아간다.
 */
export function DiscordCallbackPage() {
  const router = useRouter();
  const [result, setResult] = useState<RedirectResult | null>(null);

  useEffect(() => {
    let active = true;
    const finish: Promise<RedirectResult> = isDiscordConnectReturn()
      ? completeDiscordConnect().then((done) =>
          done.ok
            ? { ok: true, returnTo: CONNECT_RETURN_PATH, deleted: false }
            : {
                ok: false,
                returnTo: CONNECT_RETURN_PATH,
                message: done.message,
              },
        )
      : completeDiscordSignIn();
    void finish.then((done) => {
      if (!active) return;
      if (done.ok && !done.deleted) {
        router.replace(done.returnTo);
        return;
      }
      history.replaceState(null, '', location.pathname); // 다 쓴 code를 주소에서 지운다
      setResult(done);
    });
    return () => {
      active = false;
    };
  }, [router]);

  const back = () => router.replace(result?.returnTo ?? '/');

  return (
    <main className="grid min-h-dvh place-items-center bg-background p-6">
      <div className="flex w-full max-w-[360px] flex-col gap-4 text-center">
        {!result && (
          <Text variant="body" tone="muted" role="status">
            디스코드 계정을 확인하는 중이에요
          </Text>
        )}
        {result?.ok && <DeletedAccountNotice onSignedOut={back} />}
        {result && !result.ok && (
          <>
            <Text variant="body" role="alert">
              {result.message}
            </Text>
            <Button variant="mint" block onClick={back}>
              돌아가기
            </Button>
          </>
        )}
      </div>
    </main>
  );
}
