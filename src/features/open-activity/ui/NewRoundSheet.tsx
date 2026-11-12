'use client';

import {
  Button,
  Card,
  Field,
  FieldGroup,
  FieldLabel,
  RowList,
  Sheet,
  Switch,
} from '@dearby/design-system';
import { bundlesOf, FeedRow, feedRow } from '@/entities/activity';
import {
  AdaptiveSheetContent,
  LoadError,
  LoadingRegion,
  NativeSelect,
} from '@/shared/ui';
import type { CopyItems, NewRound } from '../model/new-round';

const ITEMS: { key: keyof CopyItems; label: string }[] = [
  { key: 'schedules', label: '일정' },
  { key: 'capacity', label: '정원' },
];

/**
 * 새 회차 열기 시트(시안 ㉙-p3, 좁으면 바텀시트 · 넓으면 대화상자): 복제할 회차 → 그 회차 미리 보기 → 포함할 항목 → 복제해서 열기(활동 만들기 폼으로).
 * 포함할 항목은 지금 서버 · 폼에 있는 일정과 정원(참여 방식 · 정원 · 최소 인원)이다. 참여 조건 · 참여 폼 · 디스코드는 서버에 없다
 */
export function NewRoundSheet({
  open,
  onOpenChange,
  round,
  today,
  onOpenRound,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  round: NewRound;
  /** 오늘의 서울 날짜 `yyyy-MM-dd`(미리 보기 행의 날짜 글) */
  today: string;
  onOpenRound: (sourceId: string, include: CopyItems) => void;
}) {
  const { source } = round;
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <AdaptiveSheetContent title="새 회차 열기">
        <div className="flex flex-col gap-4 pb-1 pt-2">
          {round.failed ? (
            <LoadError
              message="회차를 불러오지 못했어요"
              onRetry={round.retry}
            />
          ) : round.loading ? (
            <LoadingRegion loading>
              <div className="h-40" />
            </LoadingRegion>
          ) : (
            source && (
              <>
                <FieldGroup>
                  <Field orientation="horizontal">
                    <FieldLabel htmlFor="new-round-source" className="shrink-0">
                      복제할 회차
                    </FieldLabel>
                    <NativeSelect
                      id="new-round-source"
                      value={source.id}
                      onChange={(event) => round.pick(event.target.value)}
                    >
                      {round.activities.map((activity) => (
                        <option key={activity.id} value={activity.id}>
                          {activity.name}
                        </option>
                      ))}
                    </NativeSelect>
                  </Field>
                </FieldGroup>
                <Card aria-label="복제할 회차 미리 보기">
                  <RowList>
                    <FeedRow
                      row={feedRow(source, source.recruitmentStatus, today)}
                      bundles={bundlesOf(source)}
                    />
                  </RowList>
                </Card>
                <FieldGroup>
                  {ITEMS.map(({ key, label }) => (
                    <Field key={key} orientation="horizontal">
                      <FieldLabel htmlFor={`new-round-${key}`}>
                        {label}
                      </FieldLabel>
                      <Switch
                        id={`new-round-${key}`}
                        checked={round.include[key]}
                        onCheckedChange={(on) => round.setInclude(key, on)}
                      />
                    </Field>
                  ))}
                </FieldGroup>
              </>
            )
          )}
          <Button
            size="lg"
            block
            disabled={!source}
            onClick={() => source && onOpenRound(source.id, round.include)}
          >
            복제해서 열기
          </Button>
        </div>
      </AdaptiveSheetContent>
    </Sheet>
  );
}
