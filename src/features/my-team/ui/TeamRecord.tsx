'use client';

import { useState } from 'react';
import {
  Button,
  Icon,
  ItemGroup,
  ListRow,
  Sheet,
  Text,
  toast,
} from '@dearby/design-system';
import { useMyActivity } from '@/entities/participation';
import {
  teamErrorMessage,
  useTeamRecord,
  type Team,
  type TeamRecordResult,
} from '@/entities/team';
import { AdaptiveSheetContent } from '@/shared/ui';

/**
 * 수집한 활동의 팀 기록(계약 02 "수집한 활동의 팀", 서버 #283): 실제 지원은 바깥 사이트에서 하고, 지원함 · 합격 · 불합격은 팀장이
 * 팀의 기록으로 남겨 팀원 모두의 내 활동에 똑같이 남는다. 팀원은 자기 기록을 활동 상세의 "내 기록"에서 따로 고친다.
 * 팀장: "지원함"(남기기 · 다시 남기기, 팀장이 고른 구분으로) → 지원함이면 선발 단계마다 결과(그 일정의 선택지, 되돌리기).
 * 단계 목록과 지금 결과는 팀장 자신의 내 활동(사본)으로 그린다. 남길 수 없어 건너뛴 팀원이 있으면 이름과 까닭을 남겨 둔다.
 * 팀원: 팀장이 남긴다는 안내만
 */
export function TeamRecord({ team, leader }: { team: Team; leader: boolean }) {
  if (!leader)
    return (
      <section className="flex flex-col gap-2">
        <Text as="h2" variant="rowTitle" className="px-1">
          팀 기록
        </Text>
        <Text as="p" variant="body" tone="muted" className="px-1">
          지원은 바깥 사이트에서 해요. 팀장이 지원함 · 합격 · 불합격을 남기면 내
          활동에도 똑같이 남고, 내 기록은 활동 상세의 &ldquo;내 기록&rdquo;에서
          따로 고칠 수 있어요
        </Text>
      </section>
    );
  return <LeaderRecord team={team} />;
}

function LeaderRecord({ team }: { team: Team }) {
  const mine = useMyActivity(team.activityId);
  const record = useTeamRecord(team.id, team.activityId);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [skipped, setSkipped] = useState<string[]>([]);
  const applied = mine.data?.saveType === 'APPLIED';
  const stages = applied
    ? mine.data!.resolved.schedules.filter(
        (schedule) => (schedule.statusOptions?.length ?? 0) > 0,
      )
    : [];
  const editing = stages.find((schedule) => schedule.id === editingId);
  const nameOf = (userId: string) => {
    const member = team.members.find((item) => item.userId === userId);
    return member?.name ?? member?.handle ?? '나간 팀원';
  };
  const after = (result: TeamRecordResult, message: string) => {
    setSkipped(result.skippedUserIds);
    toast(message);
  };
  const pending = record.applied.isPending || record.stage.isPending;

  const saveApplied = () =>
    record.applied.mutate(mine.data?.trackIds ?? [], {
      onSuccess: (result) =>
        after(
          result,
          `팀원 ${result.appliedUserIds.length}명의 기록에 지원함을 남겼어요`,
        ),
      onError: (error) =>
        toast.error(
          teamErrorMessage(error, '남기지 못했어요. 다시 시도해 주세요'),
        ),
    });
  const saveStage = (scheduleId: string, optionId: string | null) => {
    const label = editing?.statusOptions?.find(
      (option) => option.id === optionId,
    )?.label;
    record.stage.mutate(
      { scheduleId, optionId },
      {
        onSuccess: (result) => {
          setEditingId(null);
          after(
            result,
            label
              ? `팀원 ${result.appliedUserIds.length}명의 기록에 ‘${label}’을 남겼어요`
              : '팀 기록을 되돌렸어요',
          );
        },
      },
    );
  };

  return (
    <section className="flex flex-col gap-2">
      <Text as="h2" variant="rowTitle" className="px-1">
        팀 기록
      </Text>
      <Text as="p" variant="body" tone="muted" className="px-1">
        지원은 바깥 사이트에서 해요. 팀장이 남긴 기록은 팀원 모두의 내 활동에
        똑같이 남고, 팀원은 자기 기록을 따로 고칠 수 있어요
      </Text>
      <ItemGroup>
        <ListRow
          title="지원함"
          subtitle={
            applied
              ? '남겼어요. 새 팀원이 들어오면 다시 남겨 주세요'
              : '바깥 사이트에서 팀으로 지원했으면 남겨요'
          }
          trailing={
            <Button
              variant="mint"
              size="sm"
              disabled={pending || mine.isPending}
              onClick={saveApplied}
            >
              {applied ? '다시 남기기' : '남기기'}
            </Button>
          }
        />
        {stages.map((schedule) => (
          <ListRow
            key={schedule.id}
            title={schedule.title}
            subtitle={
              schedule.record
                ? `${schedule.record.label} · 팀 기록`
                : '아직 몰라요'
            }
            trailing={<Icon name="chevronRight" className="size-4" />}
            onClick={() => {
              record.stage.reset();
              setEditingId(schedule.id);
            }}
          />
        ))}
      </ItemGroup>
      {skipped.length > 0 && (
        <Text
          as="p"
          variant="caption"
          tone="muted"
          className="px-1"
          role="status"
        >
          {skipped.map(nameOf).join(', ')}님에게는 남기지 못했어요. 지원함으로
          담지 않았거나 그 단계가 고른 트랙에 없어요. 그 팀원이 자기 기록에서
          남길 수 있어요
        </Text>
      )}
      <Sheet
        open={editing !== undefined}
        onOpenChange={(open) => !open && setEditingId(null)}
      >
        <AdaptiveSheetContent title={editing ? `${editing.title} 팀 결과` : ''}>
          {editing && (
            <div className="flex flex-col gap-3 pb-1 pt-2">
              <ItemGroup aria-label="결과">
                {(editing.statusOptions ?? []).map((option) => {
                  const current = editing.record?.statusOptionId === option.id;
                  return (
                    <ListRow
                      key={option.id}
                      title={option.label}
                      selected={current}
                      trailing={
                        current && <Icon name="check" className="size-4" />
                      }
                      onClick={() =>
                        !pending && saveStage(editing.id, option.id)
                      }
                    />
                  );
                })}
                {editing.record && (
                  <ListRow
                    title="되돌리기"
                    subtitle="팀원 모두의 기록을 아직 몰라요로 되돌려요"
                    onClick={() => !pending && saveStage(editing.id, null)}
                  />
                )}
              </ItemGroup>
              {record.stage.error && (
                <Text variant="caption" tone="destructive" role="alert">
                  {teamErrorMessage(
                    record.stage.error,
                    '남기지 못했어요. 다시 시도해 주세요',
                  )}
                </Text>
              )}
              <Text as="p" variant="caption" tone="muted">
                고르면 팀원 모두의 기록에 바로 남아요. 팀원은 자기 기록을 따로
                고칠 수 있어요
              </Text>
            </div>
          )}
        </AdaptiveSheetContent>
      </Sheet>
    </section>
  );
}
