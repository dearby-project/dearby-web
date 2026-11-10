import type { HomeActivity, MyActivity, QueueProgram } from '../model/types';

// 홈 · 활동 상세 · 맞춤 대기열의 예시 데이터(시안 "홈 탭" 틀 ① · ②, "맞춤 대기열" ㉒-0 · ㉒).
// 서버에 활동 API가 생기면 이 파일만 바꾼다: 화면은 아래 네 값(NOW · ACTIVITIES · MY_ACTIVITIES · QUEUE_PROGRAMS)과
// model/types의 모양만 안다. 내용은 시안의 2026년 11월 3일 운영 데이터이고, 내 활동의 상태만 예시다.

/** 예시의 지금(시안 상태 표시줄 9:41, 한국 시각). D-day · 모집 중 판정 · 정렬이 모두 이 시각을 기준으로 한다 */
export const NOW = '2026-11-03T09:41:00+09:00';

const KRAFTON = {
  programId: '42',
  kind: 'BOOTCAMP',
  host: { initial: '크', organization: '크래프톤', program: '크래프톤 정글' },
  thumb: { cover: '/img/cover-42.jpg' },
  cover: '/img/cover-42.jpg',
  recruit: { from: '2026-12-28T00:00:00+09:00' },
  placeShort: '대전 유성구',
} as const;

export const ACTIVITIES: HomeActivity[] = [
  {
    id: '1201',
    programId: '90',
    kind: 'CLUB',
    title: '디프만 19기',
    host: {
      logo: '/img/logo-depromeet.png',
      organization: '디프만',
      program: '디프만',
    },
    thumb: { color: '#04122B', logo: '/img/logo-depromeet.png' },
  },
  {
    id: '1302',
    programId: '91',
    kind: 'CONFERENCE',
    title: '파이토치 데이 코리아 2026',
    host: {
      logo: '/img/logo-pytorch.png',
      organization: '파이토치 한국 사용자 모임',
      program: '파이토치 코리아 컨퍼런스',
    },
    thumb: { color: '#1C49B4', logo: '/img/logo-pytorch.png' },
    placeShort: '서울',
  },
  {
    id: '1280',
    programId: '21',
    kind: 'BOOTCAMP',
    title: '현대자동차그룹 소프티어 부트캠프 9기',
    host: {
      initial: '현',
      organization: '현대자동차그룹',
      program: '소프티어 부트캠프',
    },
    thumb: { cover: '/img/cover-21.jpg' },
    cover: '/img/cover-21.jpg',
    recruit: { to: '2026-11-03T14:00:00+09:00' },
    placeShort: '서울 강남구',
  },
  {
    id: '1290',
    programId: '41',
    kind: 'BOOTCAMP',
    title: 'FLY AI Challenger 10기',
    host: {
      logo: '/img/logo-41.png',
      organization: 'SK텔레콤',
      program: 'SKT FLY AI Challenger',
    },
    thumb: { color: '#EAAB4A', logo: '/img/logo-41.png' },
    recruit: { to: '2026-11-08T23:59:00+09:00' },
    placeShort: '서울 관악구',
  },
  {
    id: '1287',
    programId: '13',
    kind: 'BOOTCAMP',
    title: 'SSAFY 17기',
    host: { logo: '/img/logo-13.png', organization: '삼성', program: 'SSAFY' },
    thumb: { cover: '/img/cover-13.jpg' },
    cover: '/img/cover-13.jpg',
    recruit: { to: '2026-11-09T17:00:00+09:00' },
    placeShort: '캠퍼스별로 달라요',
    placeDetail: '캠퍼스를 선택하면 볼 수 있어요',
    period: '2027년 1월 1일 (금) 교육 시작',
    picker: true,
    schedule: [
      {
        title: '선발 과정',
        items: [
          { title: '모집 마감', at: '2026-11-09T17:00:00+09:00', time: true },
          {
            title: 'SSAFY 적성진단 (SW 비전공/마이스터고)',
            at: '2026-11-14T00:00:00+09:00',
          },
          {
            title: 'SSAFY 적성진단 (SW 전공)',
            at: '2026-11-21T00:00:00+09:00',
          },
          { title: '면접', at: '2026-12-01T00:00:00+09:00' },
        ],
      },
      {
        title: '활동 일정',
        items: [{ title: '교육 시작', at: '2027-01-01T00:00:00+09:00' }],
      },
    ],
    note: '이 활동은 시간이 정해진 일정이 없어 겹침을 확인할 수 없어요',
    bundles: [
      {
        kind: 'campus',
        label: '캠퍼스',
        values: ['서울', '대전', '광주', '구미', '부울경'],
      },
      {
        kind: 'track',
        label: '트랙',
        values: ['AI 애플리케이션', '피지컬 AI'],
      },
    ],
  },
  {
    id: '1288',
    programId: '22',
    kind: 'BOOTCAMP',
    title: '카카오테크 부트캠프 5기',
    host: {
      logo: '/img/logo-22.png',
      organization: '카카오',
      program: '카카오테크 부트캠프',
    },
    thumb: { cover: '/img/cover-22.jpg' },
    cover: '/img/cover-22.jpg',
    recruit: { to: '2026-11-15T23:59:00+09:00' },
    placeShort: '성남 분당구',
    bundles: [
      {
        kind: 'track',
        label: '트랙',
        values: ['풀스택', 'AI 실무 개발', '클라우드 네이티브'],
      },
    ],
  },
  {
    id: '1295',
    programId: '43',
    kind: 'BOOTCAMP',
    title: 'SK AIGEN 1기',
    host: { logo: '/img/logo-sk.png', organization: 'SK', program: 'AIGEN' },
    thumb: { color: '#D0102A', logo: '/img/logo-sk.png' },
    recruit: { to: '2026-11-15T23:59:00+09:00' },
  },
  {
    id: '1310',
    programId: '51',
    kind: 'CONTEST',
    title: '이매진컵 2027',
    host: {
      initial: '마',
      organization: '마이크로소프트',
      program: '마이크로소프트 이매진컵',
    },
    thumb: { color: '#007F80', letter: '마' },
    recruit: { to: '2027-01-08T23:59:00+09:00' },
    placeShort: '온라인·해외',
  },
  { ...KRAFTON, id: '1321', title: 'SW-AI Lab 14기' },
  { ...KRAFTON, id: '1322', title: 'Game Lab 7기' },
  { ...KRAFTON, id: '1323', title: 'Game Tech Lab 5기' },
];

/** 내 활동(시안 틀 ①: 참여 중 1, 대기 중 2, 선발 중 2). 비우면 틀 ②의 "담은 활동이 없어요"가 된다 */
export const MY_ACTIVITIES: MyActivity[] = [
  {
    activityId: '1287',
    status: 'selecting',
    next: { label: '마감', at: '2026-11-09T17:00:00+09:00' },
    placeShort: '서울 관악구',
    steps: [
      { name: '지원', state: 'cur' },
      { name: '적성진단', state: 'up' },
      { name: '인터뷰', state: 'up' },
      { name: '교육 시작', state: 'up' },
    ],
  },
  {
    activityId: '1288',
    status: 'waiting',
    next: { label: '교육 시작', at: '2026-12-28T09:00:00+09:00' },
    placeShort: '성남 분당구',
    steps: [
      { name: '지원', state: 'past' },
      { name: '1차 발표', state: 'past' },
      { name: '면접', state: 'past' },
      { name: '교육 시작', state: 'up' },
    ],
    more: 1,
  },
  {
    activityId: '1201',
    status: 'participating',
    next: { label: '종료', at: '2027-03-06T18:00:00+09:00' },
    steps: [
      { name: '지원', state: 'past' },
      { name: '면접', state: 'past' },
      { name: 'OT', state: 'past' },
      { name: '활동', state: 'cur' },
    ],
    more: 1,
  },
  {
    activityId: '1290',
    status: 'selecting',
    next: { label: '마감', at: '2026-11-08T23:59:00+09:00' },
    placeShort: '서울 관악구',
    steps: [
      { name: '지원', state: 'cur' },
      { name: '면접·코딩평가', state: 'up' },
      { name: '발표', state: 'up' },
      { name: '교육기간', state: 'up' },
    ],
    more: 1,
  },
  {
    activityId: '1302',
    status: 'waiting',
    next: { label: '행사', at: '2026-11-21T10:00:00+09:00' },
    placeShort: '서울',
    steps: [
      { name: '등록', state: 'past' },
      { name: '행사', state: 'up' },
    ],
    timetable: true,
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
