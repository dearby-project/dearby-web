// 활동의 쉬는 날(docs/api/activity.md "쉬는 날과 회차 예외", 서버 #262). 날짜는 서울의 yyyy-MM-dd다

/** 쉬는 날 하나: from부터 to까지(그날 포함, 하루면 같다). 이름은 선택("추석 연휴", "방학") */
export type Holiday = {
  id: string;
  from: string;
  to: string;
  name: string | null;
};

/** 쉬는 날과 겹치는 반복이 아닌 일정(그대로 남는다, 호스트에게 알려 준다) */
export type HolidayOverlap = {
  scheduleId: string;
  title: string;
  date: string;
  holidayId: string;
};

/** GET /v1/activities/{id}/holidays */
export type Holidays = { holidays: Holiday[]; overlaps: HolidayOverlap[] };
