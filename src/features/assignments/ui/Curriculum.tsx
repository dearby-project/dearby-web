'use client';

import type { ActivityRecord } from '@/entities/activity';
import { useCurriculum } from '../model/curriculum';
import { CurriculumCards } from './CurriculumCards';

/** 활동 상세의 챕터와 과제 자리(흐름과 그림을 함께 둔다). route를 주면 연 과제를 주소(?assignment=)에 둔다 */
export function Curriculum({
  activity,
  route,
}: {
  activity: ActivityRecord;
  route?: { openId: string | null; setOpenId: (id: string | null) => void };
}) {
  const curriculum = useCurriculum(activity, route);
  return <CurriculumCards activity={activity} curriculum={curriculum} />;
}
