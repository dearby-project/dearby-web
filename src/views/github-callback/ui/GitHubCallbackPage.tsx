'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Text } from '@dearby/design-system';
import {
  completeGitHubConnect,
  CONNECT_RETURN_PATH,
  type ConnectResult,
} from '@/features/edit-profile';
import {
  GITHUB_APP_INSTALLED,
  GITHUB_APP_REQUESTED,
} from '@/features/edit-project';
import { postPopupNotice, relayPopupReturn } from '@/shared/lib';

/**
 * GitHub 화면에서 돌아오는 페이지. 연결을 마치면 프로필 수정으로 돌아가고, 실패하면 안내와 돌아가기 버튼을 보인다.
 * GitHub를 다녀오면 페이지를 새로 열어 내 프로필을 다시 불러오므로 연결 결과가 수정 화면에 바로 보인다.
 * 프로젝트 폼이 팝업으로 연 인가(GitHub 연결하고 가져오기 · 비공개 저장소 가져오기)와 설치 화면(state를 실어 연다, #95)이면
 * code(설치는 setup_action도)를 연 쪽에 넘기고 창을 닫는다. 연 쪽은 자기 state일 때만 그 code를 쓴다.
 * GitHub App 설치를 마치면 GitHub가 이 주소로 code · installation_id · setup_action을 보낸다. 우리 팝업의 state가 없으면
 * (GitHub가 state를 돌려주지 않았거나 새 탭 링크로 설치함) 그 code는 쓰지 않고, 폼이 열린 탭에 설치가 끝났다고만 알린 뒤
 * 돌아가서 다시 가져오라고 안내한다. 이 창은 세션 refresh를 하므로 스스로 닫지 않는다(SessionBootstrap)
 */
export function GitHubCallbackPage() {
  const router = useRouter();
  const [result, setResult] = useState<ConnectResult | null>(null);
  // 팝업의 답을 넘겼는데 창이 닫히지 않았을 때(브라우저가 닫기를 막음)만 보인다
  const [relayed, setRelayed] = useState(false);
  const [installed, setInstalled] = useState<'install' | 'request' | null>(
    null,
  );

  useEffect(() => {
    let active = true;
    if (relayPopupReturn()) {
      const timer = setTimeout(() => setRelayed(true), 500);
      return () => clearTimeout(timer);
    }
    const query = new URLSearchParams(location.search);
    const setup = query.get('setup_action');
    // 팝업의 state가 아닌 설치 콜백(state 없음 · 남의 state)은 연결 흐름으로 보내지 않는다
    if (setup) {
      // 조직 멤버가 고르면 소유자에게 설치 요청만 간다(setup_action=request). 그때는 아직 가져올 것이 없다고 알린다
      const requested = setup === 'request';
      postPopupNotice(requested ? GITHUB_APP_REQUESTED : GITHUB_APP_INSTALLED);
      // 쓰지 않는 code만 주소에서 지운다. setup_action · installation_id는 남겨 새로 고쳐도 같은 안내가 보이게 한다
      const timer = setTimeout(() => {
        const kept = new URLSearchParams(location.search);
        kept.delete('code');
        history.replaceState(null, '', `${location.pathname}?${kept}`);
        setInstalled(requested ? 'request' : 'install');
      }, 0);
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
            {installed === 'install'
              ? 'GitHub App 설치가 끝났어요. 이 창을 닫고 돌아가 다시 가져와 주세요'
              : installed === 'request'
                ? '조직 소유자에게 설치를 요청했어요. 승인된 뒤 이 창을 닫고 돌아가 다시 가져와 주세요'
                : relayed
                  ? '이 창을 닫고 Dearby로 돌아가 주세요'
                  : 'GitHub를 연결하는 중이에요'}
          </Text>
        )}
      </div>
    </main>
  );
}
