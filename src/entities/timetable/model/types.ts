import type { Moment, Place } from '@/entities/activity';

// 시간표(dearby-server docs/api/timetable.md). 항목의 시각은 "며칠째의 몇 시"이고 startAt · endAt은 날짜로 옮긴 값이다

export type DayTime = { day: number; time: string };

export type Speaker = {
  name: string;
  affiliation: string | null;
  bio: string | null;
  imageUrl: string | null;
};

export type TimetableItem = {
  id: string;
  kind: 'ITEM' | 'BREAK';
  title: string;
  description: string | null;
  start: DayTime;
  end: DayTime;
  /** 전체 시간의 시작 날짜를 모르면 null */
  startAt: Moment | null;
  endAt: Moment | null;
  place: Place | null;
  online: boolean;
  /** 볼 수 있는 사람(확정된 대상 참가자 · 호스트)에게만 실린다 */
  onlineUrl: string | null;
  trackIds: string[];
  /** 골라 담는 항목인지 */
  pickable: boolean;
  picked: boolean;
  tags: string[];
  /** 공통 항목에서 트랙 이름 자리에 보일 글("KEYNOTE") */
  label: string | null;
  audience: string | null;
  speakers: Speaker[];
  parts: { title: string; description: string | null; speakers: Speaker[] }[];
  sourceUrl: string | null;
};

/** 전체 시간 하나(활동 기간이거나 일정 하나)의 항목들 */
export type TimetableSection = {
  scheduleId: string | null;
  title: string | null;
  from: Moment | null;
  to: Moment | null;
  items: TimetableItem[];
};

/** "전체" 보기(GET /v1/activities/{id}/timetable) */
export type Timetable = {
  activityId: string;
  view: 'GRID' | 'LIST';
  tags: string[];
  /** 보는 사람이 확정된 참가자인지(내 일정 · 담기가 있다) */
  participant: boolean;
  pickedCount: number;
  sections: TimetableSection[];
};

/** 내 일정의 한 줄: 내 항목(ITEM) 또는 고를 것이 남은 시간대(CHOICE, 제목 없이 개수만) */
export type MineEntry = {
  type: 'ITEM' | 'CHOICE';
  start: DayTime;
  end: DayTime;
  startAt: Moment | null;
  endAt: Moment | null;
  item: TimetableItem | null;
  overlapping: boolean | null;
  count: number | null;
};

/** 내 일정 · 내 시간표 · 오늘 카드의 칸 하나(전체 시간마다, 트랙을 나누지 않는다) */
export type MineBlock = {
  activityId: string;
  activityName: string;
  scheduleId: string | null;
  title: string | null;
  from: Moment | null;
  to: Moment | null;
  place: Place | null;
  onlineUrl: string | null;
  overlapping: boolean;
  entries: MineEntry[];
  /** 반복 일정의 이 회차만 고쳤는지(서버 #267). 바꾼 값은 title · from · to · place · onlineUrl에 이미 들어 있다. 옛 서버에는 없다 */
  changed?: boolean;
  /** 바꾼 칸의 이름(title · from · to · place · onlineUrl) */
  changedFields?: string[];
  /** 취소한 회차(내 시간표에만 온다, 오늘 카드에는 없다) */
  cancelled?: boolean;
  /** 보강으로 표시한 일정 */
  makeup?: boolean;
  /** 칸이 시작하는 날이 쉬는 날이면 그 쉬는 날(반복이 아닌 일정 · 활동 기간의 칸만) */
  holiday?: { from: string; to: string; name: string | null } | null;
};

/** 내 일정(GET …/timetable/mine) */
export type MyActivityTimetable = {
  activityId: string;
  pickedCount: number;
  blocks: MineBlock[];
};

/** 내 시간표(GET /v1/timetables/me?from=&to=) */
export type MyTimetable = { from: string; to: string; blocks: MineBlock[] };

/** 오늘 카드 하나 */
export type TodayCard = {
  block: MineBlock;
  state: 'BEFORE' | 'LIVE' | 'ENDED';
  current: MineEntry | null;
  next: MineEntry | null;
};

export type Today = { date: string; cards: TodayCard[] };
