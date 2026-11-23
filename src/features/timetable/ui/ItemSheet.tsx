'use client';

import {
  Avatar,
  Badge,
  Button,
  Icon,
  Sheet,
  Text,
} from '@dearby/design-system';
import {
  dateText,
  placeText,
  rangeText,
  type Speaker,
} from '@/entities/timetable';
import { PlaceMapCard } from '@/entities/place';
import { AdaptiveSheetContent } from '@/shared/ui';
import { itemTrackText } from '../lib/columns';
import type { TimetableFlow } from '../model/timetable-flow';

function SpeakerRow({ speaker }: { speaker: Speaker }) {
  return (
    <li className="flex items-start gap-3">
      <Avatar
        size="sm"
        src={speaker.imageUrl ?? undefined}
        fallback={speaker.name.slice(0, 1)}
      />
      <div className="min-w-0">
        <Text as="p" variant="innerTitle">
          {speaker.name}
        </Text>
        {speaker.affiliation && (
          <Text as="p" variant="caption" tone="muted">
            {speaker.affiliation}
          </Text>
        )}
        {speaker.bio && (
          <Text as="p" variant="caption" className="mt-0.5">
            {speaker.bio}
          </Text>
        )}
      </div>
    </li>
  );
}

/**
 * 항목 상세 시트(격자 · 목록의 칸을 누르면): 트랙 · 시각 · 장소 · 온라인, 제목, 태그, 추천 대상, 소개, 발표자, 파트, 원문 링크.
 * 접속 링크는 볼 수 있는 사람(확정된 대상 참가자)에게만 서버가 실어, 없으면 "온라인 · 참가가 확정되면 링크가 보여요".
 * 골라 담는 항목이면 아래 "내 일정에 담기" · "내 일정에서 빼기"
 */
export function ItemSheet({ flow }: { flow: TimetableFlow }) {
  const item = flow.opened;
  const place = item ? placeText(item.place) : null;
  return (
    <Sheet
      open={item !== undefined}
      onOpenChange={(open) => !open && flow.close()}
    >
      <AdaptiveSheetContent title={item?.title ?? ''} size="large">
        {item && (
          <div className="flex flex-col gap-4 pb-1 pt-1">
            <div className="flex flex-col gap-1">
              <Text
                as="p"
                variant="caption"
                weight="semibold"
                className="text-accent-foreground"
              >
                {itemTrackText(item, flow.trackNames)}
              </Text>
              <Text as="p" variant="body">
                {item.startAt ? `${dateText(item.startAt.date)} ` : ''}
                {rangeText(item.start, item.end)}
              </Text>
              {place && (
                <Text
                  as="p"
                  variant="body"
                  tone="muted"
                  className="flex items-center gap-1"
                >
                  <Icon name="place" className="size-4" />
                  {place}
                </Text>
              )}
              <PlaceMapCard place={item.place} />
              {item.online &&
                (item.onlineUrl ? (
                  <a
                    href={item.onlineUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-body font-semibold text-accent-foreground"
                  >
                    <Icon name="link" className="size-4" />
                    온라인으로 참여하기
                    <span className="sr-only">, 새 창</span>
                  </a>
                ) : (
                  <Text as="p" variant="caption" tone="muted">
                    온라인 · 참가가 확정되면 링크가 보여요
                  </Text>
                ))}
            </div>
            {item.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {item.tags.map((tag) => (
                  <Badge key={tag} variant="muted" size="sm">
                    {tag}
                  </Badge>
                ))}
              </div>
            )}
            {item.audience && (
              <Text as="p" variant="body">
                <Text as="span" variant="body" weight="semibold">
                  이런 분께 추천해요{' '}
                </Text>
                {item.audience}
              </Text>
            )}
            {item.description && (
              <Text as="p" variant="body" className="whitespace-pre-line">
                {item.description}
              </Text>
            )}
            {item.speakers.length > 0 && (
              <section className="flex flex-col gap-2">
                <Text as="h3" variant="rowTitle">
                  발표자
                </Text>
                <ul className="flex flex-col gap-3">
                  {item.speakers.map((speaker) => (
                    <SpeakerRow key={speaker.name} speaker={speaker} />
                  ))}
                </ul>
              </section>
            )}
            {item.parts.map((part, index) => (
              // 파트는 이름이 겹칠 수 있어 자리로 둔다
              <section key={index} className="flex flex-col gap-2">
                <Text as="h3" variant="rowTitle">
                  {index + 1}부 · {part.title}
                </Text>
                {part.description && (
                  <Text as="p" variant="body" className="whitespace-pre-line">
                    {part.description}
                  </Text>
                )}
                {part.speakers.length > 0 && (
                  <ul className="flex flex-col gap-3">
                    {part.speakers.map((speaker) => (
                      <SpeakerRow key={speaker.name} speaker={speaker} />
                    ))}
                  </ul>
                )}
              </section>
            ))}
            {item.sourceUrl && (
              <a
                href={item.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-caption font-semibold text-accent-foreground"
              >
                <Icon name="link" className="size-4" />
                원문 보기
                <span className="sr-only">, 새 창</span>
              </a>
            )}
            {flow.participant && item.pickable && (
              <Button
                size="lg"
                block
                variant={item.picked ? 'outline' : 'default'}
                icon={item.picked ? 'check' : 'add'}
                disabled={flow.picking === item.id}
                aria-busy={flow.picking === item.id || undefined}
                onClick={() => flow.togglePick(item)}
              >
                {item.picked ? '내 일정에서 빼기' : '내 일정에 담기'}
              </Button>
            )}
          </div>
        )}
      </AdaptiveSheetContent>
    </Sheet>
  );
}
