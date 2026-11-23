/**
 * 맞춤 대기열의 반응(dearby-server docs/api/recommendation.md "신호", 계약 "맞춤 대기열의 추천"). 활동 id(카드의 대표 활동, item.activity.id)로 보낸다.
 * 직접 누르는 것: 관심 없어요 · 분야 덜 보기 · 시리즈 숨기기 · 자격 안 됨. 화면이 저절로 남기는 것: 끝까지 봄 · 일찍 넘김 · 자세히 봄
 */
export const QUEUE_SIGNAL = {
  /** 관심 없어요(행동 줄 · ⋯): 서버가 그 시리즈 전체를 다시 보이지 않는다(2026-11-23부터 시리즈 숨기기와 같은 결과) */
  DISMISS: 'DISMISS',
  /** ⋯ 분야 덜 보기(+ 그 카드 fields의 id). 카드는 묶음에 남고 다음 카드로 넘어간다 */
  LESS_FIELD: 'LESS_FIELD',
  /** 시리즈 숨기기: 그 활동의 시리즈 전체가 빠진다. 지금 화면에는 단추가 없다(관심 없어요가 같은 결과) */
  HIDE_PROGRAM: 'HIDE_PROGRAM',
  /** ⋯ 자격이 안 돼요: 대표 활동만 빠지고 시리즈에 다른 후보가 있으면 카드는 다음 대표로 남는다 */
  INELIGIBLE: 'INELIGIBLE',
  /** 아래 카드로 넘김: 카드를 본 지 SKIP_EARLY_WITHIN 뒤(끝까지 봄) */
  COMPLETE: 'COMPLETE',
  /** 아래 카드로 넘김: 카드를 본 지 SKIP_EARLY_WITHIN 안 */
  SKIP_EARLY: 'SKIP_EARLY',
  /** 카드나 ⓘ를 눌러 프로그램 화면을 봄. 본 수에 세지 않는다 */
  OPEN_DETAIL: 'OPEN_DETAIL',
} as const;

export type QueueSignal = (typeof QUEUE_SIGNAL)[keyof typeof QUEUE_SIGNAL];

/** 카드를 묶음에서 빼는 반응(서버가 다음에 읽을 때 거른다). 뺀 카드는 본 수에도 세지 않는다 */
export type RemovingSignal = 'DISMISS' | 'HIDE_PROGRAM' | 'INELIGIBLE';

/** 건너뛰기를 SKIP_EARLY로 보는 시간(ms) */
export const SKIP_EARLY_WITHIN = 3000;
