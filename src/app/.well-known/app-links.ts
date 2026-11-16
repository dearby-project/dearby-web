// 앱 링크(iOS 유니버설 링크 · Android 앱 링크)의 값. 웹 주소를 앱이 열 수 있게 두 파일로 낸다:
// /.well-known/apple-app-site-association, /.well-known/assetlinks.json. 모두 공개 값이다(비밀이 아니다)

/** iOS 앱(Team ID.번들 ID). 앱의 Associated Domains에 `applinks:dearby.wid.io.kr`가 있다 */
export const IOS_APP_ID = '4V9FVN3VQF.io.wid.dearby';

/**
 * 앱이 여는 웹 경로(iOS `applinks.details[].components`의 경로 무늬). 앱에 같은 화면이 있는 것만 적는다:
 * 명함 교환(/x. 코드는 주소의 조각이라 경로 맞추기에 쓰이지 않는다), 활동 · 프로그램 · 조직 · 프로필, 발견, QR · 연락처(받은 명함 포함), 이어받기(/claim).
 * 명함 탭을 QR · 연락처로 나눈 뒤(2026-11-17)의 주소다. 옛 주소(/cards/mine · /cards/received/{id})도 앱에서 열리게 /cards/*를 남긴다(앱은 /cards를 QR 탭으로 연다).
 * 웹에만 있는 화면(로그인 콜백 /auth/*, 개설 /open, 설정, 약관 등)은 적지 않아 웹에서 열린다
 */
export const APP_PATHS = [
  '/x',
  '/x/',
  '/activities/*',
  '/programs/*',
  '/organizations/*',
  '/users/*',
  '/discover',
  // QR 탭(내 QR)
  '/qr',
  // 연락처 탭과 받은 명함 하나(/contacts/{id})
  '/contacts',
  '/contacts/*',
  // 옛 명함 주소(/cards/mine · /cards/received/{id} · /cards/manage)와 내 명함 하나(/cards/{id})
  '/cards/*',
  // 게스트가 받아 둔 명함을 앱에서 이어받는 주소(/claim#이관 코드)
  '/claim',
  '/claim/',
  // 소속 인증 메일의 링크(Firebase 이메일 링크가 돌아오는 곳, 서버 #264). 앱이 없으면 웹 페이지가 인증을 마친다
  '/verify-affiliation',
];

/** Android 앱의 패키지 이름 */
export const ANDROID_PACKAGE = 'io.wid.dearby';

/**
 * Android 앱 서명 인증서의 SHA-256 지문(쌍점으로 나눈 대문자 16진수). 여기 있는 키로 서명한 앱만 웹 주소를 바로 연다.
 * 값을 더하려면 이 배열에 한 줄을 더한다. 비어 있으면 assetlinks.json을 내지 않는다(404)
 */
export const ANDROID_CERT_FINGERPRINTS: string[] = [
  // Debug 서명
  '91:E3:35:92:3F:21:75:61:A3:D1:7A:D0:F7:E8:5E:EA:BC:86:41:01:EA:48:96:70:DF:CA:DF:1B:9B:20:69:46',
  // Release 서명과 Play 앱 서명 키의 지문은 Play Console에서 받아 여기에 더한다
];
