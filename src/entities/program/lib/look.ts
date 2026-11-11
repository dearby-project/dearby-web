import type { Thumb } from '@dearby/design-system';
import { brandLogoUrl } from '@/shared/lib';
import type { Program } from '../model/types';

// 로고도 색도 없을 때의 바탕(앱 기본색, docs/api/program.md "썸네일과 커버")
export const DEFAULT_COLOR = '#007F80';

/**
 * 행의 썸네일. 로고는 프로그램의 것, 없으면 여는 쪽(조직의 보여 줄 로고 · 연 사람의 프로필 사진), 없으면 바탕색 위에 여는 쪽의 첫 글자.
 * 바탕색은 프로그램의 브랜드 색, 없으면 조직의 색, 없으면 앱 기본색이다. 여는 쪽이 없으면(연 사람 탈퇴) 프로그램 이름의 첫 글자
 */
export function thumbOf({ name, logo, brandColor, host }: Program): Thumb {
  return {
    logo: logo?.url ?? host?.logoUrl ?? undefined,
    color: brandColor ?? host?.brandColor ?? DEFAULT_COLOR,
    letter: host?.initial ?? name.slice(0, 1),
  };
}

/**
 * 조직 줄: "여는 쪽 · 프로그램". 로고는 여는 쪽의 것, 없으면 조직 홈페이지 도메인의 회사 로고, 그것도 없거나 못 받으면 첫 글자.
 * 여는 쪽이 없으면 프로그램 이름만
 */
export function hostOf({ name, host, organization }: Program) {
  return {
    logo: host?.logoUrl ?? brandLogoUrl(organization?.homepageDomain),
    initial: host?.initial ?? name.slice(0, 1),
    text: host ? `${host.name} · ${name}` : name,
  };
}
