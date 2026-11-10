'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Text } from '@dearby/design-system';
import {
  completeGitHubConnect,
  CONNECT_RETURN_PATH,
  type ConnectResult,
} from '@/features/edit-profile';
import { relayPopupReturn } from '@/shared/lib';

/**
 * GitHub 화면에서 돌아오는 페이지. 연결을 마치면 프로필 수정으로 돌아가고, 실패하면 안내와 돌아가기 버튼을 보인다.
 * GitHub를 다녀오면 페이지를 새로 열어 내 프로필을 다시 불러오므로 연결 결과가 수정 화면에 바로 보인다.
 * 프로젝트 폼이 팝업으로 연 인가(GitHub 연결하고 가져오기 · 비공개 저장소 가져오기)면 code를 연 쪽에 넘기고 창을 닫는다
 */
export function GitHubCallbackPage() {
  const router = useRouter();
  const [result, setResult] = useState<ConnectResult | null>(null);
  // 팝업의 답을 넘겼는데 창이 닫히지 않았을 때(브라우저가 닫기를 막음)만 보인다
  const [relayed, setRelayed] = useState(false);

  useEffect(() => {
    let active = true;
    if (relayPopupReturn()) {
      const timer = setTimeout(() => setRelayed(true), 500);
      return () => clearTimeout(timer);
    }
    void completeGitHubConnect().then((done) => {
      if (!active) return;
      if (done.ok) {
        router.replace(CONNECT_RETURN_PATH);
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
              onClick={() => router.replace(CONNECT_RETURN_PATH)}
            >
              돌아가기
            </Button>
          </>
        ) : (
          <Text variant="body" tone="muted" role="status">
            {relayed
              ? '이 창을 닫고 Dearby로 돌아가 주세요'
              : 'GitHub를 연결하는 중이에요'}
          </Text>
        )}
      </div>
    </main>
  );
}
