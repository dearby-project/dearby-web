'use client';

import { useState } from 'react';
import { Button, Card, Text, toast } from '@dearby/design-system';
import {
  joinsInApp,
  nowMinute,
  type ActivityRecord,
} from '@/entities/activity';
import {
  stageQuestionOf,
  useMyActivity,
  useRecordStage,
  type StageQuestion,
} from '@/entities/participation';
import { useSession } from '@/entities/session';
import { errorMessage } from '@/shared/api';
import { useNow } from '@/shared/lib';

/** 결과를 남기는 세 버튼(시안 ㉖-b): 통과(청록 채움) · 탈락(흰 면) · 아직 몰라요(글자). 아직 몰라요는 이 화면을 보는 동안만 질문을 접는다 */
function useAnswer(activityId: string, question: StageQuestion) {
  const record = useRecordStage(activityId);
  const [later, setLater] = useState(false);
  const answer = (passed: boolean) =>
    record.mutate(
      {
        scheduleId: question.scheduleId,
        optionId: passed ? question.passedOptionId : question.failedOptionId,
      },
      {
        onSuccess: () =>
          toast(`${question.title} ${passed ? '통과' : '탈락'}으로 남겼어요`),
        onError: (error) =>
          toast.error(
            errorMessage(error, '남기지 못했어요. 다시 시도해 주세요'),
          ),
      },
    );
  return { later, setLater, answer, busy: record.isPending };
}

function AnswerButtons({
  busy,
  onPass,
  onFail,
  onLater,
}: {
  busy: boolean;
  onPass: () => void;
  onFail: () => void;
  onLater: () => void;
}) {
  return (
    <div className="flex items-center gap-2" aria-busy={busy || undefined}>
      <Button
        type="button"
        size="sm"
        // disabled로 하면 누른 순간 초점을 잃는다
        aria-disabled={busy || undefined}
        onClick={() => !busy && onPass()}
      >
        통과
      </Button>
      <Button
        type="button"
        size="sm"
        variant="outline"
        aria-disabled={busy || undefined}
        onClick={() => !busy && onFail()}
      >
        탈락
      </Button>
      <Button
        type="button"
        size="sm"
        variant="plain"
        className="text-muted-foreground"
        onClick={onLater}
      >
        아직 몰라요
      </Button>
    </div>
  );
}

/**
 * 홈 · 내 활동 · 프로필 행 아래 선발 결과 질문(시안 ㉖-b · ㉖-b2): 민트 면에 "○○ 결과를 남겨 주세요"와 통과 · 탈락 · 아직 몰라요. 모달 없이 행 아래에 놓인다.
 * 결과는 내가 남기는 기록이고(PUT /v1/stage-records/{scheduleId}) 주최 측이 확인한 것이 아니다
 */
export function StageQuestionBox({
  activityId,
  question,
}: {
  activityId: string;
  question: StageQuestion;
}) {
  const { later, setLater, answer, busy } = useAnswer(activityId, question);
  if (later) return null;
  return (
    <section
      aria-label={`${question.title} 결과`}
      className="flex flex-col gap-2.5 rounded-lg bg-mint px-3.5 py-3"
    >
      <Text as="p" variant="innerTitle">
        {question.title} 결과를 남겨 주세요
      </Text>
      <AnswerButtons
        busy={busy}
        onPass={() => answer(true)}
        onFail={() => answer(false)}
        onLater={() => setLater(true)}
      />
    </section>
  );
}

/**
 * 활동 상세의 첫 질문 카드(시안 ㉖-b3, 일정 카드 위): 단계 이름 라벨 → "○○ 결과를 남겨 주세요" → 통과 · 탈락 · 아직 몰라요.
 * 바깥에서 신청한 활동(수집한 활동)을 지원함으로 담았을 때만이고 조건은 행 아래 질문과 같다(`stageQuestionOf`)
 */
export function StageQuestionCard({ activity }: { activity: ActivityRecord }) {
  const signedIn = useSession((state) => state.status === 'signedIn');
  const mine = useMyActivity(activity.id, {
    enabled: signedIn && !joinsInApp(activity),
  });
  const nowMin = nowMinute(useNow(60_000));
  const question =
    mine.data?.saveType === 'APPLIED'
      ? stageQuestionOf(mine.data, nowMin)
      : null;
  if (!question) return null;
  return <CardBody activityId={activity.id} question={question} />;
}

function CardBody({
  activityId,
  question,
}: {
  activityId: string;
  question: StageQuestion;
}) {
  const { later, setLater, answer, busy } = useAnswer(activityId, question);
  if (later) return null;
  return (
    <Card className="mt-4">
      <Text as="p" variant="caption" weight="semibold" tone="accent">
        {question.title}
      </Text>
      <Text as="h3" variant="subtitle" className="mb-3 mt-1">
        {question.title} 결과를 남겨 주세요
      </Text>
      <AnswerButtons
        busy={busy}
        onPass={() => answer(true)}
        onFail={() => answer(false)}
        onLater={() => setLater(true)}
      />
      <Text as="p" variant="caption" tone="muted" className="mt-2">
        결과는 내가 남겨요. 주최 측이 확인한 것은 아니에요
      </Text>
    </Card>
  );
}
