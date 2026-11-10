import { useEffect, useState } from 'react';
import { authorizeInPopup, type PopupCode } from '@/shared/lib';
import { GITHUB_AUTHORIZE_URL, GITHUB_CALLBACK_PATH } from '../config';

/**
 * GitHub 인가를 팝업으로 받는다(GitHub 연결의 OAuth 앱, 저장소 가져오기의 GitHub App이 주소 · PKCE는 같고 client id만 다르다).
 * waiting인 동안 화면은 GitHub 창에서 계속하라고 알리고 그만두기를 둔다(창을 그냥 닫은 것은 알 수 없다).
 * 시트를 닫아 사라지면 창도 닫는다
 */
export function useGitHubPopup() {
  const [controller, setController] = useState<AbortController | null>(null);
  useEffect(() => () => controller?.abort(), [controller]);

  /** 누른 순간에 부른다. 거절 · 그만두기면 null, 창을 열지 못하면 오류 */
  const authorize = async (
    clientId: string,
    params?: Record<string, string>,
  ): Promise<PopupCode | null> => {
    const next = new AbortController();
    setController(next);
    try {
      return await authorizeInPopup({
        authorizeUrl: GITHUB_AUTHORIZE_URL,
        clientId,
        params,
        callbackPath: GITHUB_CALLBACK_PATH,
        signal: next.signal,
      });
    } finally {
      setController(null);
    }
  };

  return {
    waiting: controller !== null,
    cancel: () => controller?.abort(),
    authorize,
  };
}
