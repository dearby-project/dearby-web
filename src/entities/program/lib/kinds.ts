import type { Program, ProgramKind } from '../model/types';

// 종류 두 목록(docs/api/program.md "종류"). 서버의 필터 구성이 생기기 전까지 이 표의 이름 · 순서를 쓴다

export type ProgramMode = Program['mode'];

export const KIND_NAMES: Record<ProgramKind, string> = {
  BOOTCAMP: '부트캠프',
  CLUB: '동아리',
  CONTEST: '공모전',
  HACKATHON: '해커톤',
  STUDY: '스터디',
  OTHER: '기타',
  CONFERENCE: '컨퍼런스',
  MEETUP: '밋업',
  LECTURE: '강연',
  WORKSHOP: '워크숍',
};

export const MODE_KINDS: Record<ProgramMode, ProgramKind[]> = {
  PROGRAM: ['STUDY', 'CLUB', 'HACKATHON', 'CONTEST', 'BOOTCAMP', 'OTHER'],
  EVENT: ['MEETUP', 'WORKSHOP', 'LECTURE', 'CONFERENCE'],
};
