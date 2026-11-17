'use client';

import {
  Badge,
  Button,
  ItemGroup,
  ListRow,
  Switch,
  Text,
} from '@dearby/design-system';
import type { ActivitySummary } from '@/entities/activity';
import type { MyActivity } from '@/entities/participation';
import { KindText } from '@/entities/program';
import { useAttendFlow } from '../model/attend';

/**
 * 고른 활동에 "참여했어요"(시안 시트의 둘째 보기): 활동 한 줄, 수료했는지(이벤트는 없다), 남기기.
 * 수집한 활동이면 바로 참가 기록(본인 기록)으로, 호스트가 연 활동이면 호스트에게 참여 확인을 요청하고 확인하기 전까지 "확인 기다리는 중"이다.
 * 이미 남겼으면 수료를 바꾸거나 거둘 수 있고, 신청해서 정해진 기록이면 여기서 바꾸지 않는다
 */
export function AttendView({
  activity,
  mine,
  period,
  onDone,
}: {
  activity: ActivitySummary;
  mine: MyActivity | undefined;
  period?: string;
  onDone: () => void;
}) {
  const flow = useAttendFlow(activity, mine, onDone);
  const { state } = flow;
  return (
    <div className="flex flex-col gap-4 pb-1 pt-2">
      <ItemGroup>
        <ListRow
          title={activity.name}
          subtitle={
            <span className="flex flex-col gap-0.5">
              <span className="flex items-center gap-1.5">
                <KindText kind={activity.program.kind} />
                <span className="min-w-0 truncate">
                  {activity.program.host?.name ?? activity.program.name}
                </span>
              </span>
              {period && <span>{period}</span>}
            </span>
          }
        />
      </ItemGroup>

      {state === 'WAITING' && (
        <Text as="p" variant="body" tone="muted">
          호스트에게 참여 확인을 요청했어요. 호스트가 확인하면 참가 기록이 돼요
        </Text>
      )}
      {state === 'DECLINED' && (
        <Text as="p" variant="body" tone="muted">
          호스트가 이 요청을 확인하지 않았어요. 요청을 거두고 활동 기록에서 지울
          수 있어요
        </Text>
      )}
      {state === 'JOINED' && (
        <Text as="p" variant="body" tone="muted">
          이미 신청해서 참여한 활동이에요. 활동 화면에서 확인해 주세요
        </Text>
      )}
      {state === 'NONE' && (
        <Text as="p" variant="caption" tone="muted">
          호스트가 Dearby에서 연 활동이면 호스트가 확인하기 전까지 &quot;확인
          기다리는 중&quot;으로 보여요
        </Text>
      )}

      {(state === 'NONE' || state === 'RECORDED') && !flow.event && (
        <ItemGroup>
          <ListRow
            icon="check"
            title="수료했어요"
            trailing={
              <Switch
                aria-label="수료했어요"
                checked={flow.completed}
                onCheckedChange={flow.setCompleted}
              />
            }
          />
        </ItemGroup>
      )}
      {state === 'RECORDED' && (
        <Badge variant="muted" className="self-start">
          본인이 기록함
        </Badge>
      )}

      {flow.error && (
        <Text variant="caption" tone="destructive" role="alert">
          {flow.error}
        </Text>
      )}
      <div className="flex flex-col gap-2">
        {(state === 'NONE' || state === 'RECORDED') && (
          <Button
            size="lg"
            block
            disabled={flow.pending}
            aria-busy={flow.pending || undefined}
            onClick={flow.attend}
          >
            {state === 'RECORDED' ? '수료 바꾸기' : '참여했어요'}
          </Button>
        )}
        {(state === 'RECORDED' ||
          state === 'WAITING' ||
          state === 'DECLINED') && (
          <Button
            size="lg"
            variant="outline"
            block
            disabled={flow.pending}
            onClick={flow.undo}
          >
            {state === 'RECORDED' ? '기록 지우기' : '요청 거두기'}
          </Button>
        )}
      </div>
    </div>
  );
}
