import type { Auth, User } from 'firebase/auth';

// Firebase 인증(이메일 링크 · 문자 코드)의 얇은 감쌈. 인증 화면에서만 SDK를 동적으로 불러온다(첫 화면 번들에 넣지 않는다).
// firebase/app · firebase/auth만 쓰고 Analytics는 쓰지 않는다. Firebase 로그인 상태는 브라우저에 남기지 않는다(inMemoryPersistence):
// Dearby 로그인과 따로이고, 서버가 ID 토큰을 확인해 준 뒤에는 Firebase 사용자를 지운다(dispose).

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? '',
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? '',
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? '',
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? '',
};

/** 공개 설정 네 값이 모두 있는지. 없으면 인증 화면은 시작하지 않고 막는다 */
export const firebaseConfigured = () => Object.values(config).every(Boolean);

/** 설정이 없어 Firebase를 쓸 수 없다 */
export class FirebaseDisabled extends Error {
  constructor() {
    super('Firebase is not configured');
    this.name = 'FirebaseDisabled';
  }
}

type Sdk = typeof import('firebase/auth');
let loading: Promise<{ auth: Auth; sdk: Sdk }> | undefined;

/** SDK를 불러와 앱 하나에 인증 하나만 만든다(HMR이 모듈을 다시 읽어도 이미 만든 것을 쓴다). 불러오지 못하면 다음에 다시 시도한다 */
function load() {
  if (!firebaseConfigured()) return Promise.reject(new FirebaseDisabled());
  loading ??= (async () => {
    const [{ getApp, getApps, initializeApp }, sdk] = await Promise.all([
      import('firebase/app'),
      import('firebase/auth'),
    ]);
    const app = getApps().length ? getApp() : initializeApp(config);
    let auth: Auth;
    try {
      // popupRedirectResolver를 주지 않는다: 이메일 링크 · 문자에는 필요 없고, 빼면 authDomain의 iframe과 apis.google.com을 부르지 않는다
      auth = sdk.initializeAuth(app, { persistence: sdk.inMemoryPersistence });
    } catch {
      auth = sdk.getAuth(app);
    }
    auth.languageCode = 'ko';
    return { auth, sdk };
  })().catch((error) => {
    loading = undefined;
    throw error;
  });
  return loading;
}

/** Firebase 오류의 code(`auth/invalid-verification-code` 등). Firebase 오류가 아니면 undefined */
export const firebaseErrorCode = (error: unknown) => {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === 'string' && code.startsWith('auth/')
    ? code
    : undefined;
};

/** 인증을 마친 Firebase 사용자: 서버에 보낼 ID 토큰과, 다 쓴 뒤 사용자를 지우고 로그아웃하는 함수(실패해도 던지지 않는다) */
export type FirebaseSession = {
  token: string;
  /** 토큰의 주소(이메일 링크 로그인) */
  email: string | null;
  dispose: () => Promise<void>;
};

async function sessionOf(
  user: User,
  auth: Auth,
  sdk: Sdk,
): Promise<FirebaseSession> {
  return {
    token: await user.getIdToken(),
    email: user.email,
    dispose: async () => {
      await user.delete().catch(() => {});
      await sdk.signOut(auth).catch(() => {});
    },
  };
}

/** 이메일 링크를 보낸다. 링크는 같은 사이트의 returnPath로 돌아온다(Firebase 콘솔의 승인된 도메인에 이 사이트가 있어야 한다) */
export async function sendEmailLink(email: string, returnPath: string) {
  const { auth, sdk } = await load();
  await sdk.sendSignInLinkToEmail(auth, email, {
    url: location.origin + returnPath,
    handleCodeInApp: true,
  });
}

/** 이 주소가 Firebase 이메일 로그인 링크인지 */
export async function isEmailLink(href: string) {
  const { auth, sdk } = await load();
  return sdk.isSignInWithEmailLink(auth, href);
}

/** 링크로 로그인해 인증을 마친다. 주소가 링크를 보낸 주소와 다르면 Firebase가 오류를 준다 */
export async function signInWithLink(email: string, href: string) {
  const { auth, sdk } = await load();
  const { user } = await sdk.signInWithEmailLink(auth, email, href);
  return sessionOf(user, auth, sdk);
}

/** 문자를 보내는 요청(이미지 확인 포함)을 기다리는 가장 긴 시간 */
const SEND_TIMEOUT_MS = 2 * 60_000;

/** 문자로 보낸 코드를 기다리는 중 */
export type PhoneChallenge = {
  confirm: (code: string) => Promise<FirebaseSession>;
};

/**
 * 문자 코드를 보낸다(E.164 번호). reCAPTCHA는 보이지 않는 방식이라 누른 순간에 만들고(effect 안에서 만들면 이중 실행에서 겹친다)
 * 보낸 뒤 바로 지운다. 이미지 확인이 필요하면 reCAPTCHA가 스스로 띄운다
 */
export async function startPhone(phone: string): Promise<PhoneChallenge> {
  const { auth, sdk } = await load();
  const holder = document.createElement('div');
  document.body.append(holder);
  const verifier = new sdk.RecaptchaVerifier(auth, holder, {
    size: 'invisible',
  });
  try {
    // 이미지 확인을 풀지 않고 두면 끝나지 않을 수 있다: 시간이 지나면 실패로 끝낸다(진행 중 표시가 영영 남지 않게)
    const confirmation = await Promise.race([
      sdk.signInWithPhoneNumber(auth, phone, verifier),
      new Promise<never>((_, reject) =>
        setTimeout(
          () =>
            reject(
              Object.assign(new Error('timeout'), { code: 'auth/timeout' }),
            ),
          SEND_TIMEOUT_MS,
        ),
      ),
    ]);
    return {
      confirm: async (code) => {
        const { user } = await confirmation.confirm(code);
        return sessionOf(user, auth, sdk);
      },
    };
  } finally {
    verifier.clear();
    holder.remove();
  }
}
