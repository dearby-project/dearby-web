'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Text } from '@dearby/design-system';
import {
  completeGitHubConnect,
  GITHUB_RETURN_PATH,
  type GitHubConnectResult,
} from '@/features/edit-profile';

/**
 * GitHub 화면에서 돌아오는 페이지. 연결을 마치면 프로필 수정으로 돌아가고, 실패하면 안내와 돌아가기 버튼을 보인다.
 * GitHub를 다녀오면 페이지를 새로 열어 내 프로필을 다시 불러오므로 연결 결과가 수정 화면에 바로 보인다.
 */
export function GitHubCallbackPage() {
  const router = useRouter();
  const [result, setResult] = useState<GitHubConnectResult | null>(null);

  useEffect(() => {
    let active = true;
    void completeGitHubConnect().then((done) => {
      if (!active) return;
      if (done.ok) {
        router.replace(GITHUB_RETURN_PATH);
        return;
      }
      history.replaceState(null, '', location.pathname); // 다 쓴 code를 주소에서 지운다
      setResult(done);
    });
    return () => {
      active = false;
    };
  }, [router]);

  return (
    <main className="grid min-h-dvh place-items-center bg-background p-6">
      <div className="flex w-full max-w-[360px] flex-col gap-4 text-center">
        {result && !result.ok ? (
          <>
            <Text variant="body" role="alert">
              {result.message}
            </Text>
            <Button
              variant="mint"
              block
              onClick={() => router.replace(GITHUB_RETURN_PATH)}
            >
              돌아가기
            </Button>
          </>
        ) : (
          <Text variant="body" tone="muted" role="status">
            GitHub를 연결하는 중이에요
          </Text>
        )}
      </div>
    </main>
  );
}
