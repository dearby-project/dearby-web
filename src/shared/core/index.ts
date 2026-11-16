// 공용 코어(dearby-core, Rust → WebAssembly)의 진입점. 웹 · iOS · Android가 같은 규칙과 같은 글자를 쓰게 코어가 정한 것을 그대로 부른다.
// 묶음은 vendor/dearby-core에 넣어 커밋한 것이고(tsconfig paths의 `@dearby/core`) 손으로 고치지 않는다: 코어 저장소의 scripts/vendor.sh web으로 다시 만든다.
// 모듈을 불러올 때 WebAssembly를 한 번 준비하므로(top-level await) 부르는 쪽은 동기 함수로 쓴다. 서버 컴포넌트와 클라이언트 컴포넌트가 같은 줄로 부른다.
// 코어를 쓰는 화면의 자바스크립트에만 실리게 shared/lib의 index로 다시 내보내지 않고 이 파일을 따로 부른다. Edge 런타임에서는 부르지 않는다
// 함수를 `export { … } from '@dearby/core'`로 다시 내보내지 않고 이름 공간으로 받아 감싸 부른다: 다시 내보내면 Next 16.4(Turbopack)의 운영 빌드가
// 서버 컴포넌트 쪽 묶음에서 코어의 연결 코드(dearby_wasm.js)를 조각으로 복사해 넣고 준비(init)한 WebAssembly와 다른 빈 변수를 보게 되어
// 부르는 순간 `Cannot read properties of undefined (reading '__wbindgen_malloc')`로 죽는다(/users/{핸들}에서 확인). 감싸 부르면 한 모듈을 함께 쓴다
import * as core from '@dearby/core';

export type { DayHeading, ScheduleLine } from '@dearby/core';

export const countdownText: typeof core.countdownText = (...args) =>
  core.countdownText(...args);
export const dateText: typeof core.dateText = (...args) =>
  core.dateText(...args);
export const dayHeading: typeof core.dayHeading = (...args) =>
  core.dayHeading(...args);
export const discoverLine: typeof core.discoverLine = (...args) =>
  core.discoverLine(...args);
export const exchangeCodeFromFragment: typeof core.exchangeCodeFromFragment = (
  ...args
) => core.exchangeCodeFromFragment(...args);
export const exchangeUrl: typeof core.exchangeUrl = (...args) =>
  core.exchangeUrl(...args);
export const feedLine: typeof core.feedLine = (...args) =>
  core.feedLine(...args);
export const handleHint: typeof core.handleHint = () => core.handleHint();
export const isHandleFormat: typeof core.isHandleFormat = (...args) =>
  core.isHandleFormat(...args);

const SEOUL_OFFSET_SECONDS = 9 * 60 * 60;

/**
 * 코어에 넘기는 시각(1970-01-01T00:00:00Z부터의 초). 웹은 서버의 날짜와 시각(서울 벽시계)을 "서울 벽시계 분"으로 세므로
 * (entities/activity의 nowMinute · minuteAt) 그 분을 초로 바꾸고 서울과의 차이 9시간을 뺀다
 */
export const coreSeconds = (seoulMinute: number) =>
  seoulMinute * 60 - SEOUL_OFFSET_SECONDS;
