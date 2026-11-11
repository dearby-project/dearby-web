import type { Program, ProgramBody, ProgramKind } from '@/entities/program';
import { withScheme } from '@/shared/lib';

// 프로그램 폼 값 ↔ 서버 본문(docs/api/program.md "사용자가 여는 프로그램"). 글 길이 · 줄 수는 서버가 보고 400의 안내 문장을 그대로 보인다

/** 소개 더하기 한 칸: 줄마다 한 항목. 앞뒤 공백을 지우고 빈 줄은 뺀다(서버는 빈 줄을 400으로 받는다) */
export const toLines = (text: string) =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

/** 폼에서 고치는 값. 소개 더하기는 줄바꿈으로 이은 글이다 */
export type ProgramValues = {
  name: string;
  kind: ProgramKind;
  description: string;
  tagIds: string[];
  visibility: Program['visibility'];
  websiteUrl: string;
  recommendedFor: string;
  goodToKnow: string;
  takeaways: string;
};

/** 새 프로그램의 처음 값. 공개 범위 기본은 링크를 받은 사람만(사용자 프로그램의 서버 기본값과 같다) */
export const blankValues = (kind: ProgramKind): ProgramValues => ({
  name: '',
  kind,
  description: '',
  tagIds: [],
  visibility: 'LINK_ONLY',
  websiteUrl: '',
  recommendedFor: '',
  goodToKnow: '',
  takeaways: '',
});

/** 고칠 프로그램의 값 */
export const valuesOf = (program: Program): ProgramValues => ({
  name: program.name,
  kind: program.kind,
  description: program.description ?? '',
  tagIds: program.tags.map((tag) => tag.id),
  visibility: program.visibility,
  websiteUrl: program.websiteUrl ?? '',
  recommendedFor: program.recommendedFor.join('\n'),
  goodToKnow: program.goodToKnow.join('\n'),
  takeaways: program.takeaways.join('\n'),
});

/**
 * 서버 본문. 고치기는 전체 바꾸기라 폼에 없는 칸(로고 · 브랜드 색 · 조직)도 받은 값 그대로 싣고,
 * 만들기는 organizationId를 빼서 사용자가 여는 프로그램이 된다
 */
export const bodyOf = (
  values: ProgramValues,
  cover: ProgramBody['cover'],
  program?: Program,
): ProgramBody => ({
  ...(program && { organizationId: program.organization?.id ?? null }),
  name: values.name.trim(),
  kind: values.kind,
  description: values.description.trim() || null,
  cover,
  logo: program?.logo ?? null,
  brandColor: program?.brandColor ?? null,
  websiteUrl: withScheme(values.websiteUrl.trim()) || null,
  tagIds: values.tagIds,
  visibility: values.visibility,
  recommendedFor: toLines(values.recommendedFor),
  goodToKnow: toLines(values.goodToKnow),
  takeaways: toLines(values.takeaways),
});
