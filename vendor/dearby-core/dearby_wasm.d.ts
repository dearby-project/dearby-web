/* tslint:disable */
/* eslint-disable */

/** 서버가 주는 날짜(`YYYY-MM-DD`)와 시각(`HH:mm`). 서울 기준이고 시각은 모르면 null이다. */
export type Moment = { date: string; time?: string | null };
/** 서버가 주는 모집 구분. */
export type RecruitmentStatus = 'UPCOMING' | 'OPEN' | 'CLOSED';
/** 일정 줄의 종류. 색이나 아이콘을 가를 때 쓴다(글자는 `label`에 있다). */
export type LineKind = 'CLOSING' | 'OPEN' | 'OPENING' | 'UPCOMING' | 'ENDED' | 'CLOSED';
/** 목록 행의 일정 줄. `label`(굵게) · `value` · `remaining`(강조)을 차례로 놓는다. 글자를 고쳐 쓰지 않는다. */
export type ScheduleLine = {
    kind: LineKind;
    /** `모집 마감` · `모집 중` · `모집 시작` · `모집 예정` · `모집` · `활동 종료` */
    label: string;
    /** 발견 목록은 시작 날짜(`12월 1일 (화)`), 홈 목록은 시각(`17:00 마감`) */
    value?: string;
    /** `D-8` · `4시간 19분 후` · `35분 후`. 발견 목록에만 있다 */
    remaining?: string;
    /** 화면 읽기에 넘기는 한 줄: `모집 마감, 마감까지 8일` */
    spoken: string;
    /** 남은 분. 24시간 이하로 남았을 때만 있다 */
    minutesLeft?: number;
};
/** 날짜 소제목: `day`(`11월 19일`) + `weekday`(`목요일`), `text`는 둘을 이은 글 */
export type DayHeading = { day: string; weekday: string; text: string };



/**
 * D-day 글자. 24시간 넘게 남으면 서울 달력의 날 수 `D-6`, 이하면 `4시간 19분 후`(분이 0이면 `4시간 후`),
 * 1시간 미만이면 `35분 후`, 그 분이 됐으면 `0분 후`, 지났으면 `undefined`.
 */
export function countdownText(now: number, target: number): string | undefined;

/**
 * 줄 안에 쓰는 날짜 `12월 1일 (화)`. 올해가 아니면 `2027년 1월 5일 (화)`. 읽을 수 없는 날짜면 `undefined`.
 */
export function dateText(day: string, now: number): string | undefined;

/**
 * 날짜 소제목 `11월 19일 목요일`. 올해(`now`의 서울 날짜의 해)가 아니면 앞에 해를 붙인다.
 * 읽을 수 없는 날짜면 `undefined`.
 */
export function dayHeading(day: string, now: number): DayHeading | undefined;

/**
 * 한국 시간의 날짜로 센 남은 날 수. 같은 날이면 0, 지났으면 음수.
 */
export function daysUntil(now: number, target: number): number;

/**
 * D-day 글자. 당일은 `D-DAY`, 남았으면 `D-3`, 지났으면 `undefined`.
 */
export function ddayLabel(now: number, target: number): string | undefined;

/**
 * 발견 · 검색 결과처럼 날짜 소제목이 없는 목록의 일정 줄: `모집 마감` + `D-8`,
 * `모집 시작` + `12월 1일 (화)` + `D-15`. `period_end`는 활동 기간의 끝 날짜(`YYYY-MM-DD`), `now`는 초다.
 * 줄을 두지 않을 때와 읽을 수 없는 값을 넘겼을 때는 `undefined`.
 */
export function discoverLine(status: RecruitmentStatus, from: Moment | null | undefined, to: Moment | null | undefined, period_end: string | null | undefined, now: number): ScheduleLine | undefined;

/**
 * 주소의 조각(`location.hash`)에서 교환 코드를 읽는다. 코드 모양이 아니면 `undefined`.
 */
export function exchangeCodeFromFragment(fragment: string): string | undefined;

/**
 * 찍은 글에서 교환 코드를 꺼낸다. `web_origin`과 호스트가 같은 `/x#<코드>` 주소일 때만이다.
 */
export function exchangeCodeFromUrl(scanned: string, web_origin: string): string | undefined;

/**
 * 명함 교환 QR에 넣는 주소 `https://<웹 주소>/x#<코드>`.
 */
export function exchangeUrl(web_origin: string, code: string): string;

/**
 * 홈 · 전체 목록처럼 날짜 소제목 아래에 놓이는 행의 일정 줄: `모집` + `17:00 마감` · `00:00 시작`.
 * 줄을 두지 않을 때와 읽을 수 없는 값을 넘겼을 때는 `undefined`.
 */
export function feedLine(status: RecruitmentStatus, from: Moment | null | undefined, to: Moment | null | undefined, period_end: string | null | undefined, now: number): ScheduleLine | undefined;

/**
 * 핸들 칸 아래에 적는 형식 안내 한 줄.
 */
export function handleHint(): string;

/**
 * 핸들이 저장할 모양(3~20자, 영문 소문자 · 숫자 · 밑줄 · 마침표)인지. 입력을 고치지 않고 본다.
 */
export function isHandleFormat(handle: string): boolean;

/**
 * 핸들을 저장할 모양(앞뒤 공백 없음, 소문자)으로 바꾼다. 형식이 틀리면 오류 이름을 던진다:
 * `LENGTH` · `CHARACTER` · `DOT`. 예약어와 사용 중인지는 서버가 본다.
 */
export function normalizeHandle(input: string): string;

/**
 * 시작 · 종료 일시가 있는 것의 진행 구분: `UPCOMING` · `ONGOING` · `PAST`.
 */
export function progressOf(starts_at: number, ends_at: number, now: number): string;

/**
 * 지금의 모집 구분: `UPCOMING`(모집 예정) · `OPEN`(모집 중) · `CLOSED`(모집 마감).
 * 비울 수 있는 값은 `undefined`로 넘긴다.
 */
export function recruitmentStatus(opens_at: number | null | undefined, closes_at: number | null | undefined, starts_at: number, capacity: number | null | undefined, confirmed: number, now: number): string;

/**
 * 반복 규칙으로 일정이 열리는 날짜(`YYYY-MM-DD`). 쉬는 날에 걸린 날짜는 빠진다.
 *
 * - `interval`: `WEEKLY` · `BIWEEKLY`
 * - `weekdays`: 월요일을 0으로 센 요일 번호
 * - `days_off`: 쉬는 날의 시작과 끝을 번갈아 적은 날짜(`[from1, to1, from2, to2]`)
 *
 * 값이 틀리면 오류 이름을 던진다: `INVALID_INTERVAL` · `INVALID_WEEKDAY` · `INVALID_DATE` ·
 * `NO_WEEKDAYS` · `END_BEFORE_START` · `TOO_MANY_SESSIONS`.
 */
export function repeatDates(interval: string, weekdays: Uint8Array | number[], starts_on: string, ends_on: string, days_off: string[]): string[];

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly countdownText: (a: number, b: number) => [number, number];
    readonly dateText: (a: number, b: number, c: number) => [number, number];
    readonly dayHeading: (a: number, b: number, c: number) => any;
    readonly daysUntil: (a: number, b: number) => number;
    readonly ddayLabel: (a: number, b: number) => [number, number];
    readonly discoverLine: (a: number, b: number, c: any, d: any, e: number, f: number, g: number) => any;
    readonly exchangeCodeFromFragment: (a: number, b: number) => [number, number];
    readonly exchangeCodeFromUrl: (a: number, b: number, c: number, d: number) => [number, number];
    readonly exchangeUrl: (a: number, b: number, c: number, d: number) => [number, number];
    readonly feedLine: (a: number, b: number, c: any, d: any, e: number, f: number, g: number) => any;
    readonly handleHint: () => [number, number];
    readonly isHandleFormat: (a: number, b: number) => number;
    readonly normalizeHandle: (a: number, b: number) => [number, number, number, number];
    readonly progressOf: (a: number, b: number, c: number) => [number, number];
    readonly recruitmentStatus: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => [number, number];
    readonly repeatDates: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number) => [number, number, number, number];
    readonly __wbindgen_malloc: (a: number, b: number) => number;
    readonly __wbindgen_realloc: (a: number, b: number, c: number, d: number) => number;
    readonly __wbindgen_free: (a: number, b: number, c: number) => void;
    readonly __wbindgen_exn_store: (a: number) => void;
    readonly __externref_table_alloc: () => number;
    readonly __wbindgen_externrefs: WebAssembly.Table;
    readonly __externref_table_dealloc: (a: number) => void;
    readonly __externref_drop_slice: (a: number, b: number) => void;
    readonly __wbindgen_start: () => void;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;

/**
 * Instantiates the given `module`, which can either be bytes or
 * a precompiled `WebAssembly.Module`.
 *
 * @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
 *
 * @returns {InitOutput}
 */
export function initSync(module: { module: SyncInitInput } | SyncInitInput): InitOutput;

/**
 * If `module_or_path` is {RequestInfo} or {URL}, makes a request and
 * for everything else, calls `WebAssembly.instantiate` directly.
 *
 * @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
 *
 * @returns {Promise<InitOutput>}
 */
export default function __wbg_init (module_or_path: { module_or_path: InitInput | Promise<InitInput> } | InitInput | Promise<InitInput>): Promise<InitOutput>;
