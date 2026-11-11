import { useEffect, useState } from 'react';
import { GITHUB_OAUTH } from '@/entities/profile';
import {
  authorizeInPopup,
  installInPopup,
  type InstallResult,
  type PopupCode,
} from '@/shared/lib';
import {
  GITHUB_APP_INSTALL_URL,
  GITHUB_APP_INSTALLED,
  GITHUB_APP_REQUESTED,
} from '../config';

/**
 * GitHub 인가를 팝업으로 받는다(GitHub 연결의 OAuth 앱, 저장소 가져오기의 GitHub App이 주소 · PKCE는 같고 client id만 다르다).
 * GitHub App 설치 화면도 같은 팝업으로 열어, 설치 뒤 GitHub가 돌려준 code를 바로 받는다(install, #95).
 * waiting인 동안 화면은 GitHub 창에서 계속하라고 알리고 그만두기를 둔다(창을 그냥 닫은 것은 알 수 없다).
 * 시트를 닫아 사라지면 창도 닫는다
 */
export function useGitHubPopup() {
  const [controller, setController] = useState<AbortController | null>(null);
  useEffect(() => () => controller?.abort(), [controller]);

  const run = async <T>(open: (signal: AbortSignal) => Promise<T>) => {
    const next = new AbortController();
    setController(next);
    try {
      return await open(next.signal);
    } finally {
      setController(null);
    }
  };

  /** 누른 순간에 부른다. 거절 · 그만두기면 null, 창을 열지 못하면 오류 */
  const authorize = (
    clientId: string,
    params?: Record<string, string>,
  ): Promise<PopupCode | null> =>
    run((signal) =>
      authorizeInPopup({
        authorizeUrl: GITHUB_OAUTH.authorizeUrl,
        clientId,
        params,
        callbackPath: GITHUB_OAUTH.callbackPath,
        signal,
      }),
    );

  /** Dearby GitHub App 설치 화면. 누른 순간에 부른다. 그만두기면 null, 창을 열지 못하면 오류 */
  const install = (): Promise<InstallResult | null> =>
    run((signal) =>
      installInPopup({
        installUrl: GITHUB_APP_INSTALL_URL,
        callbackPath: GITHUB_OAUTH.callbackPath,
        notices: {
          installed: GITHUB_APP_INSTALLED,
          requested: GITHUB_APP_REQUESTED,
        },
        signal,
      }),
    );

  return {
    waiting: controller !== null,
    cancel: () => controller?.abort(),
    authorize,
    install,
  };
}
