// 날짜 소제목(DayHeader)이 쓰는 날짜 키 → Date. 서버의 날짜와 시각은 moment.ts가 다룬다

/** 날짜 키 'YYYY-MM-DD'의 그날 0시(기기 시간대). 디자인 시스템 DateHeader에 넘긴다 */
export function dayOf(key: string) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}
