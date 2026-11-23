import type { ActivitySummary } from '@/entities/activity';
import type { Program } from '@/entities/program';

/**
 * 대기열의 카드 한 장(dearby-server docs/api/recommendation.md "대기열"): 활동 하나. 같은 시리즈의 활동이 둘까지 들 수 있다.
 * program은 activity.program과 같은 값이다
 */
export type QueueItem = {
  activity: ActivitySummary;
  program: Program;
  /** 그 시리즈의 분야(붙인 순서). 분야 덜 보기는 여기서 고른 id를 보낸다 */
  fields: { id: string; name: string }[];
  /** 고른 이유 0~3개. 받은 그대로 칩으로 그린다(모르는 글도 그대로) */
  reasons: string[];
  /** 내가 찜했는지(참가 기록이 BOOKMARKED, 북마크 "찜") */
  bookmarked: boolean;
  /**
   * 이 자리에 넣은 뒤 본 것으로 세는 반응(찜 포함)을 남겼는지. 다음 묶음으로 다시 넣은 카드는 다시 false가 된다.
   * 이어 보기는 false인 첫 카드부터다
   */
  seen: boolean;
};

/** 오늘(서울)의 묶음 */
export type QueueBundle = {
  date: string;
  items: QueueItem[];
  /** items의 수 */
  totalCount: number;
  /** items 가운데 seen인 수. totalCount와 같으면 고를 것이 없다 */
  seen: number;
  /** 프로필이나 기록을 썼는지. false면 마감이 가까운 순이다 */
  personalized: boolean;
};
