import type { Program } from '@/entities/program';

// 서버 활동 응답(docs/api/activity.md). 날짜와 시각은 모두 서울(Asia/Seoul)의 달력 날짜와 벽시계 시각이다

/** 날짜 `yyyy-MM-dd`와 시각 `HH:mm`. 시각을 모르면 null(서버는 모르는 시각을 채우지 않는다) */
export type Moment = { date: string; time: string | null };

/** 범위. 모르는 쪽은 null이고 응답에는 두 칸이 늘 있다 */
export type MomentRange = { from: Moment | null; to: Moment | null };

export type Place = {
  name: string | null;
  address: string | null;
  /** 목록 행의 장소 줄("서울 관악구", "온라인") */
  short: string | null;
  lat: number | null;
  lng: number | null;
};

export type StatusOption = {
  id: string;
  kind: 'PASSED' | 'FAILED' | 'OTHER';
  label: string;
};

/** 반복 규칙(docs/api/activity.md "반복", #118). 비운 요일 · 날 · 달은 시작 날짜를 따른다 */
export type ScheduleRepeat = {
  frequency: 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY';
  interval: number;
  /** 비면 시작 날짜의 요일 */
  weekdays: ServerWeekday[] | null;
  /** 응답은 세 칸이 모두 오고 쓰지 않는 칸이 null이다(날짜 방식이면 day, n째 주 요일이면 nth · weekday) */
  monthly: {
    day?: number | null;
    nth?: number | null;
    weekday?: ServerWeekday | null;
  } | null;
  month: number | null;
  until: string | null;
  count: number | null;
  skipDates: string[];
};

export type ServerWeekday =
  | 'SUNDAY'
  | 'MONDAY'
  | 'TUESDAY'
  | 'WEDNESDAY'
  | 'THURSDAY'
  | 'FRIDAY'
  | 'SATURDAY';

/**
 * 일정. `from`과 `dateLabel`은 하나만 있다. 화면은 `phase`로 묶고 서버가 준 순서대로 그린다.
 * 장소 · 온라인 링크 · 반복과 펼친 회차(응답만)는 #118
 */
export type Schedule = {
  id: string;
  phase: 'SELECTION' | 'ACTIVITY';
  title: string;
  from: Moment | null;
  to: Moment | null;
  dateLabel: string | null;
  statusOptions: StatusOption[];
  place: Place | null;
  /**
   * 접속 링크. 볼 수 있는 사람(확정된 참가자 · 호스트, "모두에게 공개" 활동은 누구나)에게만 실린다(서버 #313).
   * 링크가 있는데 볼 수 없으면 null이고 online이 true다
   */
  onlineUrl: string | null;
  /** 접속 링크가 있는지(볼 수 없어도 true, 서버 #313). 옛 서버에는 없다: isOnline으로 읽는다 */
  online?: boolean;
  repeat: ScheduleRepeat | null;
  /** 반복 일정의 가까운 회차(오늘부터 92일, 건너뛸 날 · 쉬는 날 · 취소한 회차 빠짐). 반복이 아니면 null */
  occurrences: Occurrence[] | null;
  /** 보강 표시(반복이 아닌 일정만, 서버 #262). 옛 서버에는 없다 */
  makeup?: boolean;
  /** "이 일정만" 고치거나 취소한 회차(반복 일정만, 날짜 순, 서버 #262). 옛 서버에는 없다 */
  exceptions?: OccurrenceChange[];
  /**
   * 가리키는 선발 단계(선발 단계를 적은 활동의 선발 일정만, activity.md "선발 단계"). index는 selectionStages의 자리,
   * role은 진행(STEP) · 발표(ANNOUNCEMENT). 그 밖에는 null이고 옛 응답에는 없다
   */
  stage?: StageRef | null;
};

/** 일정이 가리키는 선발 단계. id는 응답에만 있다 */
export type StageRef = {
  id?: string;
  index: number;
  role: 'STEP' | 'ANNOUNCEMENT';
};

/** 선발 단계의 순서와 이름(activity.md "선발 단계"). 날짜는 선발 일정이 stage로 가리킨다 */
export type SelectionStageName = { id: string; name: string };

/** 항목을 둘 이상 붙인 일정그룹(activity.md "일정그룹"). 항목 하나의 일정은 그 항목의 overrides.schedules다 */
export type ScheduleGroup = {
  id: string;
  trackIds: string[];
  schedules: Schedule[];
};

/**
 * 펼친 회차 하나. "이 일정만" 고친 회차는 changed가 true이고 바꾼 시각은 from · to에 이미 들어 있으며,
 * 바꾼 제목 · 장소 · 접속 링크가 실린다(바꾸지 않은 칸은 null이라 일정의 값을 쓴다)
 */
export type Occurrence = MomentRange & {
  changed?: boolean;
  title?: string | null;
  place?: Place | null;
  onlineUrl?: string | null;
  /** 이 회차만 접속 링크를 바꿨는지(볼 수 없으면 onlineUrl은 null, 서버 #313) */
  online?: boolean;
};

/**
 * 회차 하나의 예외(docs/api/activity.md "쉬는 날과 회차 예외"): date는 그 회차의 원래 시작 날짜다.
 * 취소했으면 다른 칸은 null이고, 고쳤으면 바꾼 칸만 값이 있다(시각은 "HH:mm")
 */
export type OccurrenceChange = {
  date: string;
  cancelled: boolean;
  title: string | null;
  fromTime: string | null;
  toTime: string | null;
  place: Place | null;
  onlineUrl: string | null;
  /** 접속 링크를 바꿨는지(볼 수 없으면 onlineUrl은 null, 서버 #313) */
  online?: boolean;
};

/**
 * 온라인으로 하는지: 접속 링크가 있는지. 링크를 볼 수 없는 사람에게는 onlineUrl이 null이고 online이 true다(서버 #313).
 * 화면은 온라인이면 "온라인"을 쓰고 링크는 onlineUrl이 있을 때만 보인다
 */
export const isOnline = (value: {
  online?: boolean;
  onlineUrl?: string | null;
}) => Boolean(value.online || value.onlineUrl);

/** 항목 일정: 기본 일정과 같은 칸에 대신하는 기본 일정이 더해진다 */
export type TrackSchedule = Schedule & {
  replaces: number | null;
  replacesScheduleId: string | null;
};

/** 항목이 덮어쓰는 칸. null이면 기본값을 따른다 */
export type TrackOverrides = {
  place: Place | null;
  eligibility: string[] | null;
  /** 우대 조건 덮어쓰기(#138). 옛 응답에는 없다 */
  preferredEligibility?: string[] | null;
  fee: string | null;
  benefits: string[] | null;
  period: MomentRange | null;
  schedules: TrackSchedule[];
};

export type TrackIcon =
  'FORK' | 'LAYERS' | 'BRIEFCASE' | 'PIN' | 'SCHOOL' | 'BOOK';

type TrackGroupBase = {
  id: string;
  label: 'TRACK' | 'FIELD' | 'JOB_FAMILY' | 'REGION' | 'CUSTOM';
  /** 화면에 그대로 쓰는 이름("캠퍼스", "트랙") */
  name: string;
  icon: TrackIcon | null;
  /**
   * 참가자의 항목을 정하는 방식(서버 #248, activity.md "구분의 방식"): 골라 담기(PICK) · 지원할 때 고름(APPLY) · 호스트가 배정(ASSIGN).
   * 옛 응답에는 없고 그때는 APPLY로 본다
   */
  mode?: 'PICK' | 'APPLY' | 'ASSIGN';
};

/** 상세의 구분 묶음 */
export type TrackGroup = TrackGroupBase & {
  /**
   * 다른 트랙의 일정 가리기(서버 #272 V71, activity.md "트랙 설정"): 켜면 확정된 참가자(호스트 제외)에게 공통과 자기 트랙의 것만 보인다.
   * 골라 담기(PICK)에는 없다. 옛 응답에는 없고 그때는 꺼짐이다
   */
  hideOtherTracks?: boolean;
  tracks: {
    id: string;
    name: string;
    overrides: TrackOverrides;
    /** 트랙 정원("지원할 때 고름" 구분의 항목만, 확정된 수로 센다). 없으면 null, 옛 응답에는 없다 */
    capacity?: number | null;
    /** 정원이 찼는지(서버 #277). 옛 응답에는 없다 */
    full?: boolean;
  }[];
};

/** 트랙 설정 바꾸기 본문(PUT …/track-settings, 통째로 바꾸기): 빠진 묶음은 가리기를 끄고 빠진 항목은 정원을 비운다 */
export type TrackSettingsBody = {
  trackGroups: {
    id: string;
    hideOtherTracks: boolean;
    tracks?: { id: string; capacity: number | null }[];
  }[];
};

/** 목록의 구분 묶음: 항목은 이름과 덮어쓴 장소뿐이다 */
export type TrackGroupSummary = TrackGroupBase & {
  tracks: { id: string; name: string; place: Place | null }[];
};

/** 모집 상태. 서버가 모집 기간과 응답을 만든 시각으로 정한다 */
export type RecruitmentStatus = 'OPEN' | 'UPCOMING' | 'CLOSED';

type ActivityBase = {
  id: string;
  programId: string;
  name: string;
  recruitment: MomentRange;
  period: MomentRange;
  place: Place | null;
  recruitmentStatus: RecruitmentStatus;
  program: Program;
};

/**
 * 관련 활동(activity.md "관련 활동", V64): 회차 하나(ACTIVITY) 또는 시리즈 전체(SERIES, activity는 그 시리즈의 지금 회차).
 * sameHost가 false면 "회원이 연 활동"이고 이 활동의 호스트가 운영하지 않는다
 */
export type RelatedActivity = {
  kind: 'ACTIVITY' | 'SERIES';
  series: Program;
  activity: ActivitySummary | null;
  eligibility:
    'NONE' | 'PARTICIPATING' | 'COMPLETED' | 'PARTICIPATING_OR_COMPLETED';
  sameHost: boolean;
};

/** 이 활동(이나 이 활동의 시리즈)을 관련 활동으로 고른 활동 하나 */
export type RelatingActivity = {
  activity: ActivitySummary;
  kind: 'ACTIVITY' | 'SERIES';
  sameHost: boolean;
};

/** 활동 한 건(GET /v1/activities/{id}) */
export type ActivityRecord = ActivityBase & {
  /** 이 활동이 고른 관련 활동(없거나 옛 서버면 null · 없음) */
  related?: RelatedActivity | null;
  applyUrl: string | null;
  officialUrl: string | null;
  eligibility: string[];
  preferredEligibility: string[];
  fee: string | null;
  benefits: string[];
  schedules: Schedule[];
  trackGroups: TrackGroup[];
  /** 항목을 둘 이상 붙인 일정그룹(2026-11-16). 옛 응답에는 없다 */
  scheduleGroups?: ScheduleGroup[];
  /** 선발 단계의 순서와 이름. 옛 응답에는 없다 */
  selectionStages?: SelectionStageName[];
  /** 참여 방식(docs/api/activity.md "참여 방식"). 모르는 값은 EXTERNAL처럼 다룬다 */
  joinMode: 'EXTERNAL' | 'INSTANT' | 'APPROVAL';
  capacity: number | null;
  minParticipants: number | null;
  /** 개설자가 닫은 시각(UTC ISO). 닫으면 모집 상태가 CLOSED다 */
  closedAt: string | null;
};

/** 공개 목록의 항목(GET /v1/activities): 행에 보이는 만큼만 */
export type ActivitySummary = ActivityBase & {
  trackGroups: TrackGroupSummary[];
};

export type ActivityListPage = { items: ActivitySummary[]; totalCount: number };

/**
 * 발견 목록의 한 줄(GET /v1/discover/activities): 프로그램 하나의 대표 회차. 공개 목록의 항목과 같은 칸에
 * 내가 "열리면 알림"을 걸었는지를 더했다(토큰 없이 받으면 null)
 */
export type DiscoverItem = ActivitySummary & {
  recruitmentAlert: boolean | null;
  /** 기준점(내 위치 · 조직)에서 대표 회차의 가장 가까운 위치까지의 거리(km, 소수 첫째 자리). 반경으로 걸렀을 때만 온다 */
  distanceKm?: number;
};

/** 발견 목록의 쪽. nextCursor는 다음 쪽을 읽는 값(마지막 쪽이면 null)이고 뜻을 읽지 않고 그대로 돌려보낸다 */
export type DiscoverPage = {
  items: DiscoverItem[];
  nextCursor: string | null;
  totalCount: number;
};

/** 참여 방식(docs/api/activity.md "참여 방식") */
export type JoinMode = ActivityRecord['joinMode'];

/**
 * 만들기 본문(POST /v1/activities). 일정 · 구분은 id 없이 보낸다(넣으면 400).
 * 정원 · 최소 인원은 앱 참여(INSTANT · APPROVAL)에만 싣는다(EXTERNAL에 넣으면 400)
 */
export type ActivityBody = {
  programId: string;
  name: string;
  recruitment: MomentRange;
  /** 사용자가 연 프로그램의 활동은 서버가 활동 일정으로 정해 보내지 않는다(#118) */
  period?: MomentRange;
  place: Partial<Place> | null;
  applyUrl: string | null;
  /** 빼면 서버가 없음 · 빈 목록으로 본다 */
  officialUrl?: string | null;
  eligibility?: string[];
  preferredEligibility?: string[];
  fee?: string | null;
  benefits?: string[];
  schedules: (Omit<
    Schedule,
    'id' | 'statusOptions' | 'place' | 'occurrences' | 'makeup' | 'exceptions'
  > & {
    statusOptions: Omit<StatusOption, 'id'>[];
    place: Partial<Place> | null;
  })[];
  joinMode: JoinMode;
  capacity: number | null;
  minParticipants: number | null;
};

/** 고치기 본문의 일정(PUT /v1/activities/{id}). id가 있으면 그 일정을 고치고(단계 기록이 남는다) 없으면 새 일정이다 */
export type ScheduleInput = {
  id?: string;
  phase: Schedule['phase'];
  title: string;
  from: Moment | null;
  to: Moment | null;
  dateLabel: string | null;
  statusOptions: (Omit<StatusOption, 'id'> & { id?: string })[];
  place: Partial<Place> | null;
  onlineUrl: string | null;
  repeat: ScheduleRepeat | null;
  stage: Omit<StageRef, 'id'> | null;
};

/**
 * 고치기 본문(PUT /v1/activities/{id}, 전체 바꾸기). 빠진 칸은 비우므로 받은 활동의 칸을 모두 되돌려 보낸다.
 * 쉬는 날 · 회차 예외 · 보강 · 관련 활동 · 연락처 공유 · 트랙 설정 · 팀 설정 · 결과를 알리는 방식은 따로 된 주소라 이 본문에 없다
 * (서버가 본문에서 읽지 않고 그대로 둔다)
 */
export type ActivityInput = {
  programId: string;
  name: string;
  recruitment: MomentRange;
  period: MomentRange;
  place: Partial<Place> | null;
  applyUrl: string | null;
  officialUrl: string | null;
  eligibility: string[];
  preferredEligibility: string[];
  fee: string | null;
  benefits: string[];
  schedules: ScheduleInput[];
  trackGroups: {
    id?: string;
    label: TrackGroup['label'];
    name: string;
    icon: TrackIcon | null;
    mode: NonNullable<TrackGroup['mode']>;
    tracks: {
      id?: string;
      name: string;
      overrides: {
        place: Partial<Place> | null;
        eligibility: string[] | null;
        preferredEligibility: string[] | null;
        fee: string | null;
        benefits: string[] | null;
        period: MomentRange | null;
        schedules: ScheduleInput[];
      };
    }[];
  }[];
  scheduleGroups: {
    id?: string;
    trackIds: string[];
    schedules: ScheduleInput[];
  }[];
  selectionStages: { id?: string; name: string }[];
  joinMode: JoinMode;
  capacity: number | null;
  minParticipants: number | null;
};
