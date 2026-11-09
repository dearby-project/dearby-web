import type { HandleProblem } from '../model/types';

// 핸들 형식(서버 HandleRules): 영문 소문자·숫자·밑줄 묶음을 마침표 하나로 잇고 3~20자. 마침표는 처음·끝에 두거나 이어 쓸 수 없다
const HANDLE = /^(?=.{3,20}$)[a-z0-9_]+(\.[a-z0-9_]+)*$/;

export const isHandleFormat = (handle: string) => HANDLE.test(handle);

/** 핸들 칸 아래 형식 안내 한 줄(시안 ㉗-c2) */
export const HANDLE_HINT = '3~20자, 영문 소문자·숫자·밑줄·마침표';

export const HANDLE_PROBLEM_MESSAGE: Record<HandleProblem, string> = {
  HANDLE_INVALID: HANDLE_HINT,
  HANDLE_RESERVED: '쓸 수 없는 핸들이에요',
  HANDLE_TAKEN: '이미 쓰고 있는 핸들이에요',
};
