import type { ActivitySummary } from '@/entities/activity';
import type { Program } from '@/entities/program';

/**
 * 대기열의 카드 한 장(dearby-server docs/api/recommendation.md "대기열"): 시리즈(프로그램) 하나(2026-11-23 계약 "카드 하나는 시리즈 하나입니다").
 * program은 카드의 시리즈이고 activity는 그 시리즈의 대표 활동(모집 중 → 모집 예정 → 가장 최근 기수)이다. 대표는 읽을 때마다 다시 골라 바뀔 수 있다.
 * 후보는 모든 공개 활동이라 activity.recruitmentStatus가 모집 중 · 모집 예정 · 모집 마감(끝남) 모두일 수 있다
 */
export type QueueItem = {
  activity: ActivitySummary;
  program: Program;
  /** 그 시리즈의 후보 활동 수(대표 포함, 1 이상). 2 이상이면 카드에 "기수 n개"를 보인다. 받을 때 없으면 1로 채운다 */
  activityCount: number;
  /** 그 시리즈의 분야(붙인 순서). 분야 덜 보기는 여기서 고른 id를 보낸다 */
  fields: { id: string; name: string }[];
  /** 고른 이유 0~3개. 받은 그대로 칩으로 그린다(모르는 글도 그대로) */
  reasons: string[];
  /** 내가 대표 활동을 찜했는지(참가 기록이 BOOKMARKED, 북마크 "찜") */
  bookmarked: boolean;
  /**
   * 이 자리에 넣은 뒤 그 시리즈의 어느 활동에든 본 것으로 세는 반응(찜 포함)을 남겼는지. 다음 묶음으로 다시 넣은 카드는 다시 false가 된다.
   * 이어 보기는 false인 첫 카드부터다
   */
  seen: boolean;
  /**
   * 내가 대표 활동에 "열리면 알림"을 걸었는지(모집 예정 카드의 단추, 2026-11-23 서버가 더함).
   * 아직 배포되지 않은 서버는 주지 않아 없으면 걸지 않은 것으로 본다
   */
  recruitmentAlert?: boolean;
  /** 내가 이 시리즈를 팔로우했는지(모집 마감 · 끝난 카드의 단추, 2026-11-23 서버가 더함). 없으면 하지 않은 것으로 본다 */
  programFollowed?: boolean;
};

/** 오늘(서울)의 묶음 */
export type QueueBundle = {
  date: string;
  items: QueueItem[];
  /** items의 수(시리즈 수) */
  totalCount: number;
  /** items 가운데 seen인 수. totalCount와 같으면 고를 것이 없다 */
  seen: number;
  /** 프로필이나 기록을 썼는지. false면 모집 중(마감 순) → 모집 예정(시작 순) → 모집 마감 · 끝남(최근 순)이다 */
  personalized: boolean;
};
