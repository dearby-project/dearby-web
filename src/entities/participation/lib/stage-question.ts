import { minuteAt } from '@/entities/activity';
import type { MyActivity } from '../model/types';

/** 날짜만 있는 발표는 그날 이 시각에 났다고 본다(앱과 같은 규칙) */
const ANNOUNCE_TIME = '18:00';

/** 선발 결과 묻기(시안 ㉖-b): 발표가 지났는데 결과를 남기지 않은 지금 선발 단계와 그 통과 · 탈락 선택지 id */
export type StageQuestion = {
  scheduleId: string;
  title: string;
  passedOptionId: string;
  failedOptionId: string;
};

/**
 * 행 아래 · 활동 상세 첫 카드의 선발 결과 질문. 선발 중이고 승인 대기 · 거절이 아닌 활동의 지금 선발 단계가 발표 시각(날짜만 있으면 그날 18:00)을 지났고
 * 내 결과가 없고 통과(`PASSED`) · 탈락(`FAILED`) 선택지가 모두 있을 때만 있다(그 밖의 상태 `OTHER`는 상세의 "내 기록"에서 고른다).
 * nowMin은 지금의 서울 벽시계 분. 결과는 내가 남기는 기록이고 주최 측이 확인한 것이 아니다
 */
export function stageQuestionOf(
  mine: MyActivity,
  nowMin: number,
): StageQuestion | null {
  if (
    mine.status !== 'SELECTING' ||
    mine.approvalStatus === 'PENDING' ||
    mine.approvalStatus === 'REJECTED'
  )
    return null;
  const stage = mine.resolved.schedules.find(
    (schedule) => schedule.id === mine.currentStageId,
  );
  if (!stage || stage.phase !== 'SELECTION' || stage.record) return null;
  const passed = stage.statusOptions?.find(
    (option) => option.kind === 'PASSED',
  );
  const failed = stage.statusOptions?.find(
    (option) => option.kind === 'FAILED',
  );
  if (!passed || !failed || !stage.from) return null;
  const announced = minuteAt(
    { date: stage.from.date, time: stage.from.time ?? ANNOUNCE_TIME },
    'start',
  );
  if (nowMin < announced) return null;
  return {
    scheduleId: stage.id,
    title: stage.title,
    passedOptionId: passed.id,
    failedOptionId: failed.id,
  };
}
