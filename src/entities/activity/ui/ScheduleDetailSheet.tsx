'use client';

import { Icon, Sheet, Text } from '@dearby/design-system';
import { PlaceMapCard } from '@/entities/place';
import { AdaptiveSheetContent } from '@/shared/ui';
import type { Place } from '../model/activity';
import { hasPlace } from '../lib/schedule-place';

/** 일정 상세 시트가 그리는 일정 하나(회차 · 시간표 칸 · 일정 줄 어느 쪽에서든 이 모양으로 만든다) */
export type ScheduleDetail = {
  title: string;
  /** 날짜와 시각 글 */
  when: string;
  /** 그 일정의 장소(물려받기까지 마친 것). 없으면 null */
  place: Place | null;
  /** 온라인으로도 하는 일정인지 */
  online: boolean;
  /** 접속 링크: 그 화면이 링크를 보여 주는 조건을 만족할 때만 넘긴다. 없으면 "온라인"만 적는다 */
  onlineUrl?: string | null;
  /** 시각 글 옆에 붙일 상태("취소", "바뀐 일정", "보강") */
  note?: string;
};

/** 장소 이름 · 주소 한 덩이(시트 · 목록이 같이 쓴다) */
export function PlaceLines({ place }: { place: Place }) {
  const name = place.name ?? place.short ?? place.address;
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <Text
        as="p"
        variant="innerTitle"
        className="flex items-center gap-1.5 [&>svg]:size-4 [&>svg]:shrink-0"
      >
        <Icon name="place" />
        {name}
      </Text>
      {place.address && place.address !== name && (
        <Text as="p" variant="caption" tone="muted">
          {place.address}
        </Text>
      )}
    </div>
  );
}

/**
 * 일정 상세 시트(계약 "일정 상세"): 일정 제목 · 날짜와 시각 · 그 일정의 장소(이름 · 주소) · 지도(좌표가 있으면 핀 하나, 장식) · "지도 앱에서 열기".
 * 온라인 일정은 장소 대신 "온라인"이고, 접속 링크는 화면이 이미 보여 주는 조건에서만 눌러 여는 줄로 둔다. 시간표 항목 시트와 같은 패턴이다
 */
export function ScheduleDetailSheet({
  detail,
  onClose,
}: {
  detail: ScheduleDetail | null;
  onClose: () => void;
}) {
  return (
    <Sheet open={detail !== null} onOpenChange={(open) => !open && onClose()}>
      <AdaptiveSheetContent title={detail?.title ?? ''} size="large">
        {detail && (
          <div className="flex flex-col gap-3 pb-1 pt-1">
            <Text as="p" variant="body">
              {detail.when}
              {detail.note && (
                <Text
                  as="span"
                  variant="caption"
                  tone="muted"
                  className="ml-1.5"
                >
                  {detail.note}
                </Text>
              )}
            </Text>
            {hasPlace(detail.place) && (
              <div>
                <PlaceLines place={detail.place} />
                <PlaceMapCard place={detail.place} />
              </div>
            )}
            {detail.online &&
              (detail.onlineUrl ? (
                <a
                  href={detail.onlineUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 self-start text-body font-semibold text-accent-foreground"
                >
                  <Icon name="link" className="size-4" />
                  온라인 링크
                  <span className="sr-only">, 새 창</span>
                </a>
              ) : (
                <Text as="p" variant="body" tone="muted">
                  온라인
                </Text>
              ))}
          </div>
        )}
      </AdaptiveSheetContent>
    </Sheet>
  );
}
