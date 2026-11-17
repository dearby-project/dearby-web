import type { Thumb } from '@dearby/design-system';
import { brandLogoUrl } from '@/shared/lib';
import type { OrganizationSummary, Program } from '../model/types';

// 로고도 색도 없을 때의 바탕(앱 기본색, docs/api/program.md "썸네일과 커버")
export const DEFAULT_COLOR = '#007F80';

/**
 * 조직의 썸네일 로고(서버 docs/api/organization.md "썸네일" 순서): 보여 줄 로고, 없으면 서버가 받은 자동 아이콘, 없으면 회사의 Brandfetch 로고.
 * 없으면 undefined이고 그리는 쪽이 첫 글자로 넘어간다. Brandfetch는 못 받으면 이미지가 실패하므로 대체 글자가 있는 Avatar 자리에만 쓴다
 */
export function organizationLogoOf(organization: OrganizationSummary) {
  return (
    organization.logoUrl ??
    organization.autoIconUrl ??
    brandLogoUrl(organization)
  );
}

/** 여는 쪽의 로고: 조직이 열었으면 위의 순서, 연 사람이면 프로필 사진. 사용자 프로그램은 조직이 없어 Brandfetch를 부르지 않는다 */
export function hostLogoOf({ host, organization }: Program) {
  return (
    host?.logoUrl ??
    (organization ? organizationLogoOf(organization) : undefined)
  );
}

/**
 * 행의 썸네일 · 대기열 카드의 로고와 바탕. 로고는 프로그램의 것, 없으면 여는 쪽(조직의 보여 줄 로고 · 연 사람의 프로필 사진), 없으면 조직의 자동 아이콘, 없으면 바탕색 위에 여는 쪽의 첫 글자.
 * 로고 이미지가 실패하면 대체 글자가 없는 Thumbnail이라 Brandfetch는 쓰지 않는다.
 * 바탕색은 프로그램의 브랜드 색, 없으면 조직의 색, 없으면 앱 기본색이다. 여는 쪽이 없으면(연 사람 탈퇴) 프로그램 이름의 첫 글자
 */
export function markOf({
  name,
  logo,
  brandColor,
  host,
  organization,
}: Program): { logo?: string; color: string; letter: string } {
  return {
    logo: logo?.url ?? host?.logoUrl ?? organization?.autoIconUrl ?? undefined,
    color: brandColor ?? host?.brandColor ?? DEFAULT_COLOR,
    letter: host?.initial ?? name.slice(0, 1),
  };
}

/** 디자인 시스템 행의 썸네일(markOf 그대로) */
export const thumbOf = (program: Program): Thumb => markOf(program);

/**
 * 조직 줄: "여는 쪽 · 프로그램". 로고는 hostLogoOf, 없거나 못 받으면 첫 글자.
 * 여는 쪽이 없으면 프로그램 이름만
 */
export function hostOf(program: Program) {
  const { name, host } = program;
  return {
    logo: hostLogoOf(program),
    initial: host?.initial ?? name.slice(0, 1),
    text: host ? `${host.name} · ${name}` : name,
  };
}
