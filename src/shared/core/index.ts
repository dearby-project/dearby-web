// 공용 코어(dearby-core, Rust → WebAssembly)의 진입점. 웹 · iOS · Android가 같은 규칙과 같은 글자를 쓰게 코어가 정한 것을 그대로 부른다.
// 묶음은 vendor/dearby-core에 넣어 커밋한 것이고(tsconfig paths의 `@dearby/core`) 손으로 고치지 않는다: 코어 저장소의 scripts/vendor.sh web으로 다시 만든다.
// 이 모듈을 불러올 때 코어의 WebAssembly를 한 번 준비하므로(top-level await) 부르는 쪽은 동기 함수로 쓴다. 서버 컴포넌트와 클라이언트 컴포넌트가 같은 줄로 부른다.
// 코어를 쓰는 화면의 자바스크립트에만 실리게 shared/lib의 index로 다시 내보내지 않고 이 파일을 따로 부른다. Edge 런타임에서는 부르지 않는다.
//
// 코어가 준비되지 못해도 화면은 그려져야 한다. WebAssembly를 못 쓰는 브라우저(iOS 잠금 모드 등)에서 코어를 정적으로 불러오면
// 코어를 쓰는 화면 전체가 "This page couldn't load"로 죽는다(홈 · 발견 · 교환 화면 모두). 그래서 코어는 여기서 한 번 동적으로 불러와 실패를 삼키고,
// 실패했으면 함수마다 대신할 값으로 넘어간다: 일정 줄 · 날짜 · 남은 시간은 없는 것(그 줄을 그리지 않는다), 교환 주소와 핸들 규칙은 같은 규칙의 짧은 대체 구현.
// 대체 구현은 코어가 못 떴을 때만 쓰이고, 규칙의 기준은 코어다.
//
// 코어의 함수는 `export { … } from '@dearby/core'`로 다시 내보내지 않고 감싸 부른다: 다시 내보내면 Next 16.4(Turbopack)의 운영 빌드가
// 서버 컴포넌트 쪽 묶음에서 코어의 연결 코드(dearby_wasm.js)를 조각으로 복사해 넣고 준비(init)한 WebAssembly와 다른 빈 변수를 보게 되어
// 부르는 순간 `Cannot read properties of undefined (reading '__wbindgen_malloc')`로 죽는다(/users/{핸들}에서 확인)
import type * as Core from '@dearby/core';

export type { DayHeading, ScheduleLine } from '@dearby/core';

let core: typeof Core | null = null;
try {
  core = await import('@dearby/core');
} catch (error) {
  // 화면은 대체 값으로 그린다. 까닭은 콘솔에 남긴다
  console.error('공용 코어를 준비하지 못했어요', error);
}

/** 코어가 준비됐는지(준비되지 못했으면 일정 줄 · 날짜 글자가 없다) */
export const coreReady = core !== null;

export const countdownText: typeof Core.countdownText = (...args) =>
  core?.countdownText(...args);
export const dateText: typeof Core.dateText = (...args) =>
  core?.dateText(...args);
export const dayHeading: typeof Core.dayHeading = (...args) =>
  core?.dayHeading(...args);
export const discoverLine: typeof Core.discoverLine = (...args) =>
  core?.discoverLine(...args);
export const feedLine: typeof Core.feedLine = (...args) =>
  core?.feedLine(...args);

// 코어가 못 떴을 때의 대체: 서버가 만드는 교환 코드는 URL에 그대로 쓸 수 있는 43자다(docs/api/card-exchange.md)
const CODE = /^#?([A-Za-z0-9_-]{43})$/;
export const exchangeCodeFromFragment: typeof Core.exchangeCodeFromFragment = (
  fragment,
) =>
  core ? core.exchangeCodeFromFragment(fragment) : CODE.exec(fragment)?.[1];
export const exchangeUrl: typeof Core.exchangeUrl = (webOrigin, code) =>
  core
    ? core.exchangeUrl(webOrigin, code)
    : `${webOrigin.replace(/\/$/, '')}/x#${code}`;

// 코어가 못 떴을 때의 대체: 영문 소문자 · 숫자 · 밑줄 묶음을 마침표 하나로 잇고 3~20자(서버 HandleRules)
const HANDLE = /^(?=.{3,20}$)[a-z0-9_]+(\.[a-z0-9_]+)*$/;
export const handleHint: typeof Core.handleHint = () =>
  core ? core.handleHint() : '3~20자, 영문 소문자·숫자·밑줄·마침표';
export const isHandleFormat: typeof Core.isHandleFormat = (handle) =>
  core ? core.isHandleFormat(handle) : HANDLE.test(handle);

const SEOUL_OFFSET_SECONDS = 9 * 60 * 60;

/**
 * 코어에 넘기는 시각(1970-01-01T00:00:00Z부터의 초). 웹은 서버의 날짜와 시각(서울 벽시계)을 "서울 벽시계 분"으로 세므로
 * (entities/activity의 nowMinute · minuteAt) 그 분을 초로 바꾸고 서울과의 차이 9시간을 뺀다
 */
export const coreSeconds = (seoulMinute: number) =>
  seoulMinute * 60 - SEOUL_OFFSET_SECONDS;
