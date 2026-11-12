const CLIENT_ID = process.env.NEXT_PUBLIC_BRANDFETCH_CLIENT_ID;

/**
 * 회사의 홈페이지 도메인 로고(Brandfetch Logo API hotlink, 서버 docs/api/organization.md "썸네일"의 Brandfetch 단계).
 * 학교 · 정부기관은 교육청 · 기관 공용 주소를 써서 Brandfetch가 상위 도메인의 로고를 돌려주므로 종류가 COMPANY일 때만 부른다. 종류를 모르면(null) 부르지 않는다.
 * 모르는 도메인은 대체 그림 대신 404를 받게 해(`fallback/404`) 이미지가 실패하고 Avatar의 대체 글자로 넘어간다.
 * 내려받거나 저장하지 않고 img로만 쓴다(Brandfetch 약관). Referer를 지우면(no-referrer) 안내 문서로 넘어가니 img의 기본 정책을 둔다. 대체 글자가 없는 디자인 시스템 Thumbnail에는 쓰지 않는다.
 * client id나 도메인이 없거나 회사가 아니면 undefined
 */
export function brandLogoUrl(
  organization: { kind: string | null; homepageDomain: string | null } | null,
) {
  const domain = organization?.homepageDomain;
  if (!CLIENT_ID || organization?.kind !== 'COMPANY' || !domain) {
    return undefined;
  }
  return `https://cdn.brandfetch.io/${encodeURIComponent(domain)}/fallback/404/icon?c=${encodeURIComponent(CLIENT_ID)}`;
}
