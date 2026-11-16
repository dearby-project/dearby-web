'use client';

import { useState } from 'react';
import {
  Badge,
  Button,
  ListGroup,
  ListRow,
  Sheet,
} from '@dearby/design-system';
import type { ActivityTimeline } from '@/entities/activity';
import { AdaptiveSheetContent } from '@/shared/ui';

/**
 * 트랙 고르기 시트(계약 "트랙을 골라야 일정이 보입니다"): 일정이 갈리는 구분마다 항목 하나를 고른다. 구분마다 묶음 목록 하나이고
 * 줄을 누르면 그 항목이 골라진다(고른 줄은 민트 면). 모든 구분을 골라야 "일정 보기"가 눌린다.
 * 지원자의 트랙에는 "내 트랙"을 붙인다. 열 때 지금 보고 있는 트랙이 골라져 있다
 */
export function TrackSheet({
  open,
  onOpenChange,
  choice,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  choice: ActivityTimeline['trackChoice'];
  onSubmit: (trackIds: string[]) => void;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <AdaptiveSheetContent title="트랙 고르기" size="large">
        {/* 닫으면 내용이 사라져 다시 열 때 지금 보고 있는 트랙부터 시작한다 */}
        <TrackForm
          choice={choice}
          onSubmit={(trackIds) => {
            onSubmit(trackIds);
            onOpenChange(false);
          }}
        />
      </AdaptiveSheetContent>
    </Sheet>
  );
}

function TrackForm({
  choice,
  onSubmit,
}: {
  choice: ActivityTimeline['trackChoice'];
  onSubmit: (trackIds: string[]) => void;
}) {
  // 구분 id → 고른 항목 id
  const [picked, setPicked] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      choice.groups.flatMap((group) => {
        const track = group.tracks.find((item) =>
          choice.trackIds.includes(item.id),
        );
        return track ? [[group.id, track.id]] : [];
      }),
    ),
  );
  const complete = choice.groups.every((group) => picked[group.id]);
  return (
    <div className="flex flex-col gap-2 pb-1 pt-2">
      {choice.groups.map((group) => (
        <ListGroup key={group.id} title={group.name}>
          {group.tracks.map((track) => (
            <ListRow
              key={track.id}
              title={track.name}
              selected={picked[group.id] === track.id}
              trailing={
                choice.myTrackIds?.includes(track.id) && (
                  <Badge variant="mint" size="sm">
                    내 트랙
                  </Badge>
                )
              }
              onClick={() =>
                setPicked((current) => ({ ...current, [group.id]: track.id }))
              }
            />
          ))}
        </ListGroup>
      ))}
      <Button
        type="button"
        size="lg"
        block
        className="mt-3"
        disabled={!complete}
        onClick={() => onSubmit(choice.groups.map((group) => picked[group.id]))}
      >
        일정 보기
      </Button>
    </div>
  );
}
