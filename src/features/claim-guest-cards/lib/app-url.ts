// "앱에서 이어받기"가 여는 앱 주소. 같은 사이트 안에서 https 주소(/claim#코드)로 옮겨 가면 iOS Safari · Android Chrome이 앱으로 넘기지 않아
// (유니버설 링크 · 앱 링크는 다른 앱이나 다른 사이트에서 연 주소만 앱이 받는다) 앱 전용 주소로 연다. 코드는 서버로 가는 자리에 넣지 않는다

/** 앱의 사용자 정의 스킴과 Android 패키지(app/.well-known/app-links.ts의 패키지와 같다) */
const SCHEME = 'dearby';
const ANDROID_PACKAGE = 'io.wid.dearby';

export type Platform = 'ios' | 'android' | 'other';

/** 이 기기가 어느 쪽인지. iPadOS의 Safari는 데스크톱 Mac처럼 보이므로 터치가 되는 Mac을 iPad로 본다 */
export function platformOf(nav: Navigator): Platform {
  const ua = nav.userAgent;
  if (/Android/i.test(ua)) return 'android';
  if (/iPhone|iPad|iPod/i.test(ua)) return 'ios';
  if (/Macintosh/i.test(ua) && nav.maxTouchPoints > 1) return 'ios';
  return 'other';
}

/**
 * 앱을 여는 주소.
 * - iOS: `dearby://claim#<코드>`. 코드는 주소의 조각이다(iOS 앱이 URL의 fragment로 읽는다)
 * - Android: `intent://claim#Intent;scheme=dearby;package=io.wid.dearby;S.claim_code=<코드>;S.browser_fallback_url=<웹 /claim>;end`.
 *   intent 주소에서는 `#` 뒤가 Intent 설정 자리라 코드를 조각에 넣을 수 없다: 코드는 intent의 문자열 extra `claim_code`로 넘긴다
 *   (Android 앱은 `intent.getStringExtra("claim_code")`로 읽는다. 앱이 연 데이터 주소는 `dearby://claim`이다).
 *   앱이 없으면 Chrome이 대체 주소(웹의 /claim 안내, 코드 없음)로 간다
 */
export function appClaimUrl(platform: Platform, code: string, origin: string) {
  if (platform === 'android') {
    const fallback = encodeURIComponent(`${origin}/claim?from=app`);
    return `intent://claim#Intent;scheme=${SCHEME};package=${ANDROID_PACKAGE};S.claim_code=${encodeURIComponent(code)};S.browser_fallback_url=${fallback};end`;
  }
  return `${SCHEME}://claim#${code}`;
}
