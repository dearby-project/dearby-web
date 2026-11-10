import type { Thumb } from '@dearby/design-system';
import type { Program } from '../model/types';

// 로고도 색도 없을 때의 바탕(앱 기본색, docs/api/program.md "썸네일과 커버")
export const DEFAULT_COLOR = '#007F80';

/**
 * 행의 썸네일. 로고는 프로그램의 것, 없으면 조직의 보여 줄 로고, 없으면 바탕색 위에 조직의 첫 글자.
 * 바탕색은 프로그램의 브랜드 색, 없으면 조직의 색, 없으면 앱 기본색이다
 */
export function thumbOf({ logo, brandColor, organization }: Program): Thumb {
  return {
    logo: logo?.url ?? organization.logoUrl ?? undefined,
    color: brandColor ?? organization.brandColor ?? DEFAULT_COLOR,
    letter: organization.initial,
  };
}

/** 조직 줄: "조직 · 프로그램". 로고는 조직의 것, 없으면 조직의 첫 글자 */
export function hostOf({ name, organization }: Program) {
  return {
    logo: organization.logoUrl ?? undefined,
    initial: organization.initial,
    text: `${organization.name} · ${name}`,
  };
}
