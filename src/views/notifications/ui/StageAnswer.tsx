'use client';

import { useState } from 'react';
import { Button, Text, toast } from '@dearby/design-system';
import { useMarkRead, type AppNotification } from '@/entities/notification';
import { useRecordStage } from '@/entities/participation';
import { errorMessage } from '@/shared/api';

/**
 * 선발 결과 묻기(STAGE_QUESTION, 서버 #270) 행 안의 통과 · 탈락 · 아직 몰라요. 통과 · 탈락은 활동 상세의 "내 기록"과 같은 요청
 * (PUT /v1/stage-records/{data.scheduleId} {statusOptionId})이고, 셋 모두 읽음을 부른다(아직 몰라요는 요청 없이 읽음만).
 * 탈락 선택지가 없는 일정이면 탈락이 없다. 남기면 "통과로 남겼어요"처럼 바뀐다
 */
export function StageAnswer({
  notification,
}: {
  notification: AppNotification;
}) {
  const { data } = notification;
  const record = useRecordStage(notification.activityId ?? '');
  const read = useMarkRead();
  const [done, setDone] = useState<string | null>(null);
  if (!data.scheduleId || !data.passedStatusOptionId) return null;
  if (done)
    return (
      <Text as="p" variant="caption" tone="muted" className="pb-3 pl-14">
        {done}
      </Text>
    );
  const answer = (optionId: string | null, label: string) => {
    const finish = () => {
      if (notification.readAt === null) read.mutate(notification.id);
      setDone(label);
    };
    if (!optionId) return finish();
    record.mutate(
      { scheduleId: data.scheduleId, optionId },
      {
        onSuccess: () => {
          finish();
          toast('결과를 남겼어요. 다른 사람에게는 보이지 않아요');
        },
        onError: (error) =>
          toast(errorMessage(error, '남기지 못했어요. 다시 시도해 주세요')),
      },
    );
  };
  return (
    <div className="flex flex-wrap gap-2 pb-3 pl-14">
      <Button
        size="sm"
        variant="mint"
        disabled={record.isPending}
        onClick={() => answer(data.passedStatusOptionId, '통과로 남겼어요')}
      >
        통과
      </Button>
      {data.failedStatusOptionId && (
        <Button
          size="sm"
          variant="outline"
          disabled={record.isPending}
          onClick={() => answer(data.failedStatusOptionId, '탈락으로 남겼어요')}
        >
          탈락
        </Button>
      )}
      <Button
        size="sm"
        variant="plain"
        disabled={record.isPending}
        onClick={() => answer(null, '아직 모른다고 했어요. 내일 다시 물어요')}
      >
        아직 몰라요
      </Button>
    </div>
  );
}
