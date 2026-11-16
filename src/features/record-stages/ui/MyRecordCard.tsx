'use client';

import {
  Card,
  CardTitle,
  Icon,
  ItemGroup,
  ListRow,
  Sheet,
  Switch,
  Text,
} from '@dearby/design-system';
import type { ActivityRecord } from '@/entities/activity';
import { AdaptiveSheetContent } from '@/shared/ui';
import { useMyRecord } from '../model/my-record';

const SEOUL_DATE = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  month: 'long',
  day: 'numeric',
});

/** 본인이 남긴 것의 표시. 주최 측 확인이 아니라는 것을 늘 함께 적는다 */
const SELF = '본인이 기록함';

/**
 * 활동 상세의 "내 기록" 카드(바깥에서 신청한 활동을 지원함으로 담았을 때): 선발 단계마다 내가 남긴 결과("합격 · 본인이 기록함",
 * 없으면 "아직 몰라요"), 누르면 결과 고르기 시트(그 일정의 선택지와 "아직 몰라요"). 참가자가 되면(모든 단계 합격) 수료 스위치.
 * 결과와 수료는 본인이 남기는 것이고 주최 측이 확인한 것이 아니다(계약 02 "외부에서 수집한 활동")
 */
export function MyRecordCard({ activity }: { activity: ActivityRecord }) {
  const record = useMyRecord(activity);
  if (!record.shown) return null;
  const { editing, completion } = record;
  return (
    <Card className="mt-4">
      <CardTitle>내 기록</CardTitle>
      <Text as="p" variant="caption" tone="muted" className="-mt-1 mb-3">
        결과는 내가 남겨요. 주최 측이 확인한 것은 아니에요
      </Text>
      <ItemGroup>
        {record.stages.map((schedule) => (
          <ListRow
            key={schedule.id}
            title={schedule.title}
            subtitle={
              schedule.record
                ? `${schedule.record.label} · ${SELF}`
                : '아직 몰라요'
            }
            trailing={<Icon name="chevronRight" className="size-4" />}
            onClick={() => record.edit(schedule.id)}
          />
        ))}
        {record.canComplete && (
          <ListRow
            title="수료"
            subtitle={
              completion
                ? `${SEOUL_DATE.format(new Date(completion.completedAt))} · ${
                    completion.recordedBy === 'SELF' ? SELF : '주최 측이 표시함'
                  }`
                : '끝까지 마쳤으면 남겨요'
            }
            trailing={
              <Switch
                aria-label="수료했어요"
                checked={completion !== null}
                // 주최 측이 표시한 수료는 본인이 지우지 못한다
                disabled={
                  record.completing || completion?.recordedBy === 'HOST'
                }
                onCheckedChange={record.complete}
              />
            }
          />
        )}
      </ItemGroup>
      <Sheet
        open={editing !== undefined}
        onOpenChange={(open) => !open && record.edit(null)}
      >
        <AdaptiveSheetContent title={editing ? `${editing.title} 결과` : ''}>
          {editing && (
            <div className="flex flex-col gap-3 pb-1 pt-2">
              <ItemGroup aria-label="결과">
                {[
                  ...(editing.statusOptions ?? []),
                  { id: null, kind: null, label: '아직 몰라요' },
                ].map((option) => {
                  const current =
                    (editing.record?.statusOptionId ?? null) === option.id;
                  return (
                    <ListRow
                      key={option.id ?? 'none'}
                      title={option.label}
                      selected={current}
                      trailing={
                        current && <Icon name="check" className="size-4" />
                      }
                      onClick={() =>
                        !record.recording &&
                        record.record(editing.id, option.id)
                      }
                    />
                  );
                })}
              </ItemGroup>
              {record.recordError && (
                <Text variant="caption" tone="destructive" role="alert">
                  {record.recordError}
                </Text>
              )}
              <Text as="p" variant="caption" tone="muted">
                고르면 바로 남아요. 다른 사람에게는 보이지 않아요
              </Text>
            </div>
          )}
        </AdaptiveSheetContent>
      </Sheet>
    </Card>
  );
}
