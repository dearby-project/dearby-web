'use client';

import { Sheet, Text } from '@dearby/design-system';
import { PlaceMapCard } from '@/entities/place';
import { AdaptiveSheetContent } from '@/shared/ui';
import { placeUseLine } from '../lib/detail';
import { placeName, type PlaceGroup } from '../lib/schedule-place';
import { PlaceLines } from './ScheduleDetailSheet';

/**
 * 장소 시트(활동 상세의 장소 목록에서 장소를 누르면): 그 장소의 이름 · 주소 · 지도 · "지도 앱에서 열기"와
 * 그 장소에서 열리는 일정 목록(제목 · 날짜와 시각 줄)
 */
export function PlaceSheet({
  group,
  nowMin,
  onClose,
}: {
  group: PlaceGroup | null;
  nowMin: number;
  onClose: () => void;
}) {
  return (
    <Sheet open={group !== null} onOpenChange={(open) => !open && onClose()}>
      <AdaptiveSheetContent
        title={group ? placeName(group.place) : ''}
        size="large"
      >
        {group && (
          <div className="flex flex-col gap-4 pb-1 pt-1">
            <div>
              <PlaceLines place={group.place} />
              <PlaceMapCard place={group.place} />
            </div>
            <section className="flex flex-col gap-2">
              <Text as="h3" variant="rowTitle">
                이 장소의 일정
              </Text>
              <ul className="flex flex-col gap-2.5">
                {group.uses.map((use) => {
                  const line = placeUseLine(use, nowMin);
                  return (
                    <li key={use.key}>
                      <Text as="p" variant="body" weight="semibold">
                        {line.title}
                      </Text>
                      {line.when && (
                        <Text as="p" variant="caption" tone="muted">
                          {line.when}
                        </Text>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          </div>
        )}
      </AdaptiveSheetContent>
    </Sheet>
  );
}
