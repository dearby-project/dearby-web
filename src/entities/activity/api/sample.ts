import type { QueueActivity, QueueProgram } from '../model/queue';

// 맞춤 대기열의 예시 데이터(시안 "맞춤 대기열" ㉒-0 · ㉒). 서버에 대기열 API가 생기면(#104) 이 파일을 걷는다.
// 홈의 모집 목록 · 활동 상세 · 내 활동은 서버 데이터로 바뀌어(#103) 여기에 없다. 내용은 시안의 2026년 11월 3일 운영 데이터이다.

/** 예시의 지금(시안 상태 표시줄 9:41, 한국 시각). 대기열 카드의 마감 D-day가 이 시각을 기준으로 한다 */
export const NOW = '2026-11-03T09:41:00+09:00';

/**
 * 대기열 프로그램 화면의 "모집 중" 행으로 싣는 예시 활동. 서버에 없는 활동이라 행을 눌러도 홈의 상세는 "찾을 수 없어요"가 된다
 * (대기열이 서버로 바뀔 때까지 알려진 한계)
 */
export const QUEUE_ACTIVITIES: QueueActivity[] = [
  {
    id: '1280',
    kind: 'BOOTCAMP',
    title: '현대자동차그룹 소프티어 부트캠프 9기',
    host: { initial: '현', text: '현대자동차그룹 · 소프티어 부트캠프' },
    thumb: { cover: '/img/cover-21.jpg' },
    deadline: '2026-11-03T14:00:00+09:00',
    placeShort: '서울 강남구',
  },
  {
    id: '1290',
    kind: 'BOOTCAMP',
    title: 'FLY AI Challenger 10기',
    host: {
      logo: '/img/logo-41.png',
      text: 'SK텔레콤 · SKT FLY AI Challenger',
    },
    thumb: { color: '#EAAB4A', logo: '/img/logo-41.png' },
    deadline: '2026-11-08T23:59:00+09:00',
    placeShort: '서울 관악구',
  },
  {
    id: '1287',
    kind: 'BOOTCAMP',
    title: 'SSAFY 17기',
    host: { logo: '/img/logo-13.png', text: '삼성 · SSAFY' },
    thumb: { cover: '/img/cover-13.jpg' },
    deadline: '2026-11-09T17:00:00+09:00',
    placeShort: '캠퍼스별로 달라요',
  },
  {
    id: '1288',
    kind: 'BOOTCAMP',
    title: '카카오테크 부트캠프 5기',
    host: { logo: '/img/logo-22.png', text: '카카오 · 카카오테크 부트캠프' },
    thumb: { cover: '/img/cover-22.jpg' },
    deadline: '2026-11-15T23:59:00+09:00',
    placeShort: '성남 분당구',
  },
  {
    id: '1295',
    kind: 'BOOTCAMP',
    title: 'SK AIGEN 1기',
    host: { logo: '/img/logo-sk.png', text: 'SK · AIGEN' },
    thumb: { color: '#D0102A', logo: '/img/logo-sk.png' },
    deadline: '2026-11-15T23:59:00+09:00',
  },
];

/**
 * 오늘의 맞춤 대기열(프로그램 7개, 시안 ㉒-0의 카드 더미). 태그 칩과 이유 칩이 시안에 그려진 것은 SSAFY 한 장뿐이다.
 * 나머지 여섯 장은 시안의 다른 화면(홈 목록 · 발견 프로그램 행)에 있는 값만 옮기고 태그는 비워 두며,
 * 이유 칩은 시안에 적힌 문구 둘 가운데 하나를 예시로 붙였다(서버가 줄 값).
 */
export const QUEUE_PROGRAMS: QueueProgram[] = [
  {
    id: '22',
    kind: 'BOOTCAMP',
    title: '카카오테크 부트캠프',
    organization: '카카오',
    logo: '/img/logo-22.png',
    cover: '/img/cover-22.jpg',
    tags: [],
    reasons: [{ kind: 'similar', text: '관심 표시한 프로그램과 비슷해요' }],
    deadline: '2026-11-15T23:59:00+09:00',
    fields: [],
    desc: '카카오 현업 멘토와 6개월 풀스택·AI·클라우드 집중 과정, 수료 뒤 채용 연계',
    counts: [1, 0, 0],
    activityIds: ['1288'],
  },
  {
    id: '42',
    kind: 'BOOTCAMP',
    title: '크래프톤 정글',
    organization: '크래프톤',
    cover: '/img/cover-42.jpg',
    tags: [],
    reasons: [{ kind: 'similar', text: '관심 표시한 프로그램과 비슷해요' }],
    opensAt: '2026-12-28T00:00:00+09:00',
    fields: [],
    desc: '크래프톤이 만든 5개월 합숙 SW 개발자 양성 과정, 대전 유성 캠퍼스',
    counts: [0, 3, 0],
    activityIds: ['1321', '1322', '1323'],
  },
  {
    id: '13',
    kind: 'BOOTCAMP',
    title: 'SSAFY',
    organization: '삼성',
    logo: '/img/logo-13.png',
    cover: '/img/cover-13.jpg',
    tags: [
      { icon: 'eligibility', label: '자격', text: '전공 무관' },
      { icon: 'period', label: '활동', text: '2027년 1월 · 1년' },
      { icon: 'free', text: '무료' },
      { icon: 'benefit', text: '월 지원금' },
      { icon: 'field', text: '데이터·AI' },
    ],
    reasons: [
      { kind: 'follow', text: '삼성을 팔로우해요' },
      { kind: 'similar', text: '관심 표시한 프로그램과 비슷해요' },
    ],
    deadline: '2026-11-09T17:00:00+09:00',
    fields: ['데이터·AI', '웹·앱'],
    desc: '삼성 청년 SW·AI 아카데미, 1년 무료 교육과 월 지원금, 수료 뒤 취업 지원까지',
    counts: [1, 0, 16],
    activityIds: ['1287'],
  },
  {
    id: '62',
    kind: 'CONFERENCE',
    title: '삼성 AI 포럼',
    organization: '삼성전자',
    cover: '/img/cover-62.jpg',
    tags: [],
    reasons: [{ kind: 'follow', text: '삼성을 팔로우해요' }],
    fields: [],
    desc: '',
    counts: [0, 0, 0],
    activityIds: [],
  },
  {
    id: '21',
    kind: 'BOOTCAMP',
    title: '현대자동차그룹 소프티어 부트캠프',
    organization: '현대자동차그룹',
    cover: '/img/cover-21.jpg',
    tags: [],
    reasons: [{ kind: 'similar', text: '관심 표시한 프로그램과 비슷해요' }],
    deadline: '2026-11-03T14:00:00+09:00',
    fields: [],
    desc: '현대자동차그룹 SW 인재 양성 부트캠프, 수료 뒤 현대차그룹 채용 전형 연계',
    counts: [1, 0, 0],
    activityIds: ['1280'],
  },
  {
    id: '41',
    kind: 'BOOTCAMP',
    title: 'SKT FLY AI Challenger',
    organization: 'SK텔레콤',
    logo: '/img/logo-41.png',
    color: '#EAAB4A',
    tags: [],
    reasons: [{ kind: 'similar', text: '관심 표시한 프로그램과 비슷해요' }],
    deadline: '2026-11-08T23:59:00+09:00',
    fields: [],
    desc: 'SK텔레콤 AI 인재 양성 10주 집중 과정, 이론·실습과 해커톤',
    counts: [1, 0, 0],
    activityIds: ['1290'],
  },
  {
    id: '43',
    kind: 'BOOTCAMP',
    title: 'AIGEN',
    organization: 'SK',
    logo: '/img/logo-sk.png',
    color: '#D0102A',
    tags: [],
    reasons: [{ kind: 'similar', text: '관심 표시한 프로그램과 비슷해요' }],
    deadline: '2026-11-15T23:59:00+09:00',
    fields: [],
    desc: 'SK가 키우는 AI 전문가 2년 과정, 교육비 전액 지원',
    counts: [1, 0, 0],
    activityIds: ['1295'],
  },
];

/** 오늘 본 카드 수. 보고 있던 카드까지 센다(시안 틀 ①의 "7개 중 3개 봤어요", ㉒의 3 / 7) */
export const QUEUE_SEEN = 3;
