import type { ActivitySummary } from '@/entities/activity';
import type { PersonalRecord } from '@/entities/participation';
import type { PublicProfile } from '@/entities/profile';
import type { Project } from '@/entities/project';

// 명함 API(dearby-server docs/api/card.md)와 명함 건네기 API(card-exchange.md)의 모양 중 웹이 쓰는 칸

/** 명함에 담는 항목의 종류(docs/api/card.md "항목") */
export type CardItemKind =
  | 'REAL_NAME'
  | 'EMPLOYMENT_STATUS'
  | 'CURRENT_JOB'
  | 'DESIRED_JOBS'
  | 'JOB_SEEKING'
  | 'BIO'
  | 'SOCIAL_LINK'
  | 'LINK'
  | 'CONTACT'
  | 'PARTICIPATING_ACTIVITIES'
  | 'PAST_ACTIVITIES'
  | 'PROJECT';

/** 담은 항목 하나. ref는 여러 개일 수 있는 종류에서 어느 것인지(하나뿐인 종류는 null) */
export type CardItem = { kind: CardItemKind; ref: string | null };

/** 내 명함. 이름과 id는 주인만 본다. 한 사람에게 default인 명함이 늘 하나 있다 */
export type Card = {
  id: string;
  name: string;
  default: boolean;
  items: CardItem[];
  createdAt: string;
};

/** 만들기 · 고치기 본문(보낸 칸만 바뀐다. items는 통째로 바뀐다) */
export type CardBody = { name?: string; items?: CardItem[]; default?: boolean };

/** 일회용 교환 코드. code는 이 응답에 한 번만 오고 60초 동안 한 번만 쓸 수 있다 */
export type ExchangeCode = { code: string; expiresAt: string };

/** 늘 보이는 것(핸들 · 닉네임 · 사진) */
export type CardPerson = {
  handle: string;
  name: string;
  imageUrl: string | null;
};

/** 내가 가장 최근에 만든 코드의 상태. USED일 때만 찍은 사람과 두 기록의 id가 온다 */
export type ExchangeCodeStatus = {
  status: 'ACTIVE' | 'USED' | 'EXPIRED' | 'NONE';
  expiresAt: string | null;
  redeemedBy: CardPerson | null;
  /** 가입하지 않은 사람(게스트)이 받았는지. 그 게스트가 가입해 옮기면 false가 되고 redeemedBy에 그 사람이 온다 */
  redeemedByGuest?: boolean;
  receivedCardId: string | null;
  givenCardId: string | null;
};

/**
 * 명함으로 받은 활동 기록 한 줄. selfRecorded면 본인이 남긴 기록("본인이 기록함"), completion은 수료(서버 #266, 수료가 아니거나 옛 서버면 null · 없음).
 * 목록에 없는 지난 활동의 개인 기록은 kind가 PERSONAL이고 activity가 null이며 personal에 적은 값이 실린다(지난 활동 추가)
 */
export type CardActivity = {
  activity: ActivitySummary | null;
  selfRecorded: boolean;
  completion?: { completedAt: string; recordedBy: 'HOST' | 'SELF' } | null;
  kind?: 'ACTIVITY' | 'PERSONAL';
  personal?: PersonalRecord | null;
};

/** 받은 사람에게 보이는 프로필: 공개 프로필에 건넨 명함의 항목을 합친 것. 받지 못한 항목은 비어 있는 것과 구분되지 않는다 */
export type ReceivedProfile = PublicProfile & {
  realName: string | null;
  participatingActivities: CardActivity[];
  pastActivities: CardActivity[];
  projects: Project[];
};

type ReceivedCardBase = {
  /** 건넨 기록의 id(명함 id가 아니다) */
  id: string;
  /** 처음 교환한(만난) 시각 */
  metAt: string;
  source: 'QR' | 'PARTICIPANT_LIST';
  /** 만난 활동. 활동 밖에서 교환했으면 null */
  activity: ActivitySummary | null;
  /** 내 메모(나만 본다). 없으면 null */
  memo: string | null;
  /**
   * 내가 이 사람에게 지금 건넨 내 명함. 건넨 적이 없거나 거뒀으면 null(화면이 "나도 명함 주기"를 보여 준다).
   * 나에게만 나간다. 이 칸을 주기 전의 서버 응답에는 없다
   */
  givenCard?: GivenCard | null;
};

/** 내가 건넨 명함: id는 건넨 기록의 id(바꾸기 · 거두기에 쓴다), cardId · cardName은 건넨 내 명함 */
export type GivenCard = {
  id: string;
  cardId: string;
  cardName: string;
  givenAt: string;
};

/** 받은 명함(GET /v1/received-cards/{id}) */
export type ReceivedCard = ReceivedCardBase & { profile: ReceivedProfile };

/** 받은 명함 목록의 한 줄: 알아보고 찾는 데 필요한 칸만 */
export type ReceivedCardSummary = ReceivedCardBase & {
  profile: Pick<
    ReceivedProfile,
    | 'handle'
    | 'name'
    | 'imageUrl'
    | 'realName'
    | 'employmentStatus'
    | 'currentJobs'
  >;
};

/** 게스트(가입하지 않은 사람)의 받은 명함: 회원의 받은 명함에서 회원만 갖는 칸(메모, 건넨 내 명함)을 뺀 모양 */
export type GuestReceivedCard = Omit<ReceivedCard, 'memo' | 'givenCard'>;

/** 게스트의 받은 명함 목록의 한 줄 */
export type GuestReceivedCardSummary = Omit<
  ReceivedCardSummary,
  'memo' | 'givenCard'
>;

/** 건넨 명함(GET /v1/given-cards의 항목). 거둔 기록은 cardId가 null이고, 가입하지 않은 사람이 받았으면 receiver가 null · guest가 true */
export type GivenCardRecord = {
  id: string;
  receiver: {
    handle: string;
    name: string | null;
    imageUrl: string | null;
  } | null;
  guest: boolean;
  cardId: string | null;
  metAt: string;
  source: string;
  activity: ActivitySummary | null;
  givenAt: string;
};
