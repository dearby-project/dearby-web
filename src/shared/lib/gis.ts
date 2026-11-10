// Google Identity Services(https://developers.google.com/identity/gsi/web/reference/js-reference,
// https://developers.google.com/identity/oauth2/web/reference/js-reference)에서 쓰는 것만 적은 타입
export type GoogleId = {
  initialize(config: {
    client_id: string;
    callback: (response: { credential: string }) => void;
    nonce: string;
    ux_mode: 'popup';
    auto_select: boolean;
    itp_support: boolean;
  }): void;
  renderButton(
    parent: HTMLElement,
    options: {
      type: 'standard';
      theme: 'outline' | 'filled_black';
      size: 'large';
      text: 'continue_with';
      shape: 'pill';
      logo_alignment: 'center';
      locale: string;
      width: number;
    },
  ): void;
  prompt(): void;
  cancel(): void;
};

/** 인가 code 방식(로그인이 아니라 범위 동의). 팝업이면 redirect_uri는 부른 페이지의 origin이다 */
export type GoogleOAuth2 = {
  initCodeClient(config: {
    client_id: string;
    scope: string;
    ux_mode: 'popup';
    /** 동의를 마쳤거나(code) 동의 화면에서 거절했을 때(error) */
    callback: (response: { code?: string; error?: string }) => void;
    /** 팝업을 열지 못했거나(popup_failed_to_open) 사용자가 닫았을 때(popup_closed) */
    error_callback: (error: { type: string }) => void;
  }): { requestCode(): void };
};

type GoogleAccounts = { id: GoogleId; oauth2: GoogleOAuth2 };

declare global {
  interface Window {
    google?: { accounts: GoogleAccounts };
  }
}

let loading: Promise<GoogleAccounts> | null = null;

/** GIS 스크립트를 한 번만 불러온다(로그인과 범위 동의가 함께 쓴다). 실패하면 다음에 다시 시도한다. */
export function loadGoogleAccounts(): Promise<GoogleAccounts> {
  loading ??= new Promise<GoogleAccounts>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.onload = () =>
      window.google
        ? resolve(window.google.accounts)
        : reject(new Error('GIS 없음'));
    script.onerror = () => reject(new Error('GIS를 불러오지 못함'));
    document.head.append(script);
  }).catch((error: unknown) => {
    loading = null;
    throw error;
  });
  return loading;
}

/**
 * 구글 인가 code를 팝업으로 받는다. 누른 순간에 부른다(GIS를 이미 불러왔으면 바로 팝업이 열린다).
 * 사용자가 닫거나 거절하면 null, 팝업을 열지 못하면 오류다
 */
export async function requestGoogleCode(
  clientId: string,
  scope: string,
): Promise<string | null> {
  const { oauth2 } = await loadGoogleAccounts();
  return new Promise((resolve, reject) => {
    oauth2
      .initCodeClient({
        client_id: clientId,
        scope,
        ux_mode: 'popup',
        callback: ({ code }) => resolve(code ?? null),
        error_callback: ({ type }) =>
          type === 'popup_closed'
            ? resolve(null)
            : reject(new Error(`GIS ${type}`)),
      })
      .requestCode();
  });
}
