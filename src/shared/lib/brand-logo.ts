const CLIENT_ID = process.env.NEXT_PUBLIC_BRANDFETCH_CLIENT_ID;

/**
 * 홈페이지 도메인의 회사 로고(Brandfetch Logo API hotlink, 서버 docs/api/organization.md "썸네일" 2단계).
 * 모르는 도메인은 대체 그림 대신 404를 받게 해(`fallback/404`) 이미지가 실패하고 Avatar의 대체 글자로 넘어간다.
 * 내려받거나 저장하지 않고 img로만 쓴다(Brandfetch 약관). Referer를 지우면(no-referrer) 안내 문서로 넘어가니 img의 기본 정책을 둔다. 대체 글자가 없는 디자인 시스템 Thumbnail에는 쓰지 않는다.
 * client id나 도메인이 없으면 undefined
 */
export function brandLogoUrl(domain: string | null | undefined) {
  if (!CLIENT_ID || !domain) return undefined;
  return `https://cdn.brandfetch.io/${encodeURIComponent(domain)}/fallback/404/icon?c=${encodeURIComponent(CLIENT_ID)}`;
}
