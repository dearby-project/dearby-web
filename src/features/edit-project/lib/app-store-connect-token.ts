// App Store Connect 확인 요청(ES256 JWT)을 브라우저 안에서 만든다(#89). 키 파일 내용은 읽자마자 꺼낼 수 없는 CryptoKey로 바꾸고
// 글자는 어디에도 두지 않는다. 서버에는 서명한 JWT만 간다(dearby-server docs/api/project.md "App Store Connect에서 불러오기")

/** 서버가 Apple에 보낼 수 있는 요청 하나로 좁힌다. 서버가 부르는 주소와 글자 그대로 같아야 Apple이 받는다 */
const APP_STORE_CONNECT_SCOPE = [
  'GET /v1/apps?limit=200&fields[apps]=name,bundleId',
];
const AUDIENCE = 'appstoreconnect-v1';
/** 한 번 확인하고 버리는 요청이라 수명은 3분이다(초). 기기 시계가 서버 · Apple보다 조금 빨라도 받게 30초 앞에서 시작한다 */
const LIFETIME = 180;
const CLOCK_SKEW = 30;

/** 개별 키는 발급자 없이 sub가 user이고, 팀 키는 Issuer ID가 iss다 */
export type KeyKind = 'individual' | 'team';

/** 키 파일을 읽지 못한 까닭: PEM이 아님(not-pem), PEM이지만 App Store Connect 키(PKCS8 · P-256)가 아님(wrong-key) */
export type KeyFileProblem = 'not-pem' | 'wrong-key';
export class KeyFileError extends Error {
  constructor(readonly problem: KeyFileProblem) {
    super(problem);
    this.name = 'KeyFileError';
  }
}

/** 키 ID의 모양: 영문 대문자 · 숫자 8~20자(팀 키는 10자, 개별 키는 12자를 실제로 봤다. 길이를 하나로 못 박지 않는다) */
export const isKeyId = (value: string) => /^[A-Z0-9]{8,20}$/.test(value);

/** 파일 이름에서 키 ID: 개별 키는 ApiKey_<키 ID>.p8, 팀 키는 AuthKey_<키 ID>.p8로 내려받아진다. 내려받으며 붙은 " (1)" 같은 꼬리는 넘기고, 못 읽으면 null */
export const keyIdFromFileName = (name: string) =>
  /^(?:ApiKey|AuthKey)_([A-Z0-9]{8,20})(?![A-Za-z0-9])/.exec(name)?.[1] ?? null;

const PEM = /-----BEGIN ([A-Z ]+)-----([\s\S]*?)-----END \1-----/;
/** .p8은 300바이트 안팎이다. 엉뚱한 큰 파일은 읽지 않는다 */
const MAX_FILE_SIZE = 10_000;

/** .p8(PKCS8 PEM, P-256) 파일을 서명만 할 수 있는 키로 읽는다. 꺼낼 수 없는(extractable false) 키라 읽은 뒤에는 글자로 되돌릴 수 없다 */
export async function readSigningKey(file: File): Promise<CryptoKey> {
  if (file.size > MAX_FILE_SIZE) throw new KeyFileError('not-pem');
  const pem = PEM.exec(await file.text());
  if (!pem) throw new KeyFileError('not-pem');
  // EC PRIVATE KEY(SEC1) · RSA PRIVATE KEY 등은 PEM이지만 App Store Connect가 주는 모양이 아니다
  if (pem[1] !== 'PRIVATE KEY') throw new KeyFileError('wrong-key');
  let der: Uint8Array<ArrayBuffer>;
  try {
    der = Uint8Array.from(atob(pem[2].replace(/\s/g, '')), (char) =>
      char.charCodeAt(0),
    );
  } catch {
    throw new KeyFileError('not-pem');
  }
  try {
    return await crypto.subtle.importKey(
      'pkcs8',
      der,
      { name: 'ECDSA', namedCurve: 'P-256' },
      false,
      ['sign'],
    );
  } catch {
    throw new KeyFileError('wrong-key');
  }
}

const base64Url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
const encode = (value: object) =>
  base64Url(new TextEncoder().encode(JSON.stringify(value)));

/**
 * 확인 요청 JWT(ES256). issuerId가 있으면 팀 키, 없으면 개별 키 모양이다. 30초 전부터 3분(지금부터 2분 30초)만 쓸 수 있고 앱 목록 한 번만 읽을 수 있다.
 * WebCrypto의 ECDSA 서명은 JWS가 쓰는 r||s 64바이트 그대로다
 */
export async function signAppStoreConnectToken(
  key: CryptoKey,
  { keyId, issuerId }: { keyId: string; issuerId?: string },
) {
  const now = Math.floor(Date.now() / 1000);
  const input = `${encode({ alg: 'ES256', kid: keyId, typ: 'JWT' })}.${encode({
    ...(issuerId ? { iss: issuerId } : { sub: 'user' }),
    aud: AUDIENCE,
    iat: now - CLOCK_SKEW,
    exp: now - CLOCK_SKEW + LIFETIME,
    scope: APP_STORE_CONNECT_SCOPE,
  })}`;
  const signature = await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' },
    key,
    new TextEncoder().encode(input),
  );
  return `${input}.${base64Url(new Uint8Array(signature))}`;
}
