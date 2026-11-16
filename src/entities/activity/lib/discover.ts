import type { Activity } from '@dearby/design-system';
import type { ActivitySummary } from '../model/activity';
import { dateOf, ddayAt, minuteAt } from './moment';
import { feedRow } from './rows';

/**
 * 날짜 소제목이 없는 목록의 행(디자인 시스템 Activity 모양, 홈의 모집 목록 행과 같은 부품에 넘긴다). 일정 줄에 남은 날을 쓴다:
 * 모집 중은 "모집 마감 D-3"(마감이 없으면 "모집 중"), 모집 예정은 "모집 시작 12월 1일 (화) D-15", 모집이 끝났으면 홈 · 프로그램 화면의 지난 활동 줄.
 * 발견의 줄(대표 회차)과 검색 결과의 활동이 쓴다. today는 지난 활동의 "활동 종료"를 가르는 오늘의 서울 날짜다
 */
export function discoverRow(
  activity: ActivitySummary,
  nowMin: number,
  today?: string,
): Activity {
  const status = activity.recruitmentStatus;
  const row = feedRow(activity, status, today);
  if (status === 'CLOSED') return row;
  const { from, to } = activity.recruitment;
  const first =
    status === 'OPEN'
      ? to
        ? { label: '모집 마감', dday: ddayAt(minuteAt(to, 'end'), nowMin) }
        : { label: '모집 중' }
      : from
        ? {
            label: '모집 시작',
            value: dateOf(from, nowMin),
            dday: ddayAt(minuteAt(from, 'start'), nowMin),
          }
        : { label: '모집 예정' };
  return {
    ...row,
    metas: [first, ...row.metas.filter((meta) => meta.label !== '모집')],
  };
}
