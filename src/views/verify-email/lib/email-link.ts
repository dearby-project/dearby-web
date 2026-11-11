// 이메일 인증 링크(Firebase)를 이 탭에서 이어 가려고 sessionStorage에 둔다. 링크의 oobCode는 주소에 오래 두지 않으려고 읽자마자 주소에서 지우는데,
// Dearby 로그인을 먼저 해야 해서(디스코드는 다른 화면에 갔다 돌아온다) 로그인하는 동안 이 탭에서만 들고 있는다. 쓰이거나 쓸 수 없게 되면 지운다

const KEY = 'dearby-email-link';

/** Firebase 이메일 링크의 모양(mode=signIn과 oobCode). 맞는 링크인지의 판단은 SDK가 한다 */
export function looksLikeLink(url: string) {
  const query = URL.parse(url)?.searchParams;
  return !!query && query.get('mode') === 'signIn' && query.has('oobCode');
}

export function readStoredLink() {
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function storeLink(link: string) {
  try {
    sessionStorage.setItem(KEY, link);
  } catch {
    // 저장하지 못하면(비공개 창 등) 로그인하러 다른 화면에 다녀오면 링크를 잃는다: 링크를 다시 열면 된다
  }
}

export function clearLink() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // 위와 같다
  }
}
