import { handleHint, isHandleFormat as isFormat } from '@/shared/core';

/**
 * 핸들 형식(서버 HandleRules): 영문 소문자·숫자·밑줄 묶음을 마침표 하나로 잇고 3~20자. 마침표는 처음·끝에 두거나 이어 쓸 수 없다.
 * 규칙은 공용 코어가 갖는다(웹 · iOS · Android가 같은 검사를 쓴다)
 */
export const isHandleFormat = (handle: string) => isFormat(handle);

/**
 * 핸들 칸 아래 형식 안내 한 줄(시안 ㉗-c2). 글자는 공용 코어가 정한다.
 * 모듈을 불러올 때가 아니라 그릴 때 부른다(코어 함수는 모듈 최상위에서 부르지 않는다)
 */
export const handleHintText = () => handleHint();
