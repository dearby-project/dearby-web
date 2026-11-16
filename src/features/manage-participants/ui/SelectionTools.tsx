'use client';

import {
  Button,
  ButtonGroup,
  Field,
  FieldGroup,
  FieldLabel,
  ItemGroup,
  ListRow,
  Sheet,
  Text,
} from '@dearby/design-system';
import type { ResultNotice } from '@/entities/participation';
import { AdaptiveSheetContent, NativeSelect } from '@/shared/ui';
import { groupTitle } from '../lib/selection';
import type { SelectionFlow } from '../model/selection-flow';

const NOTICE_NAMES: Record<ResultNotice, string> = {
  IMMEDIATE: '바로 알림',
  BATCH: '한꺼번에 발표',
};

const NOTICE_HINT: Record<ResultNotice, string> = {
  IMMEDIATE: '합격 · 불합격을 표시하면 바로 지원자에게 알려요',
  BATCH: '표시는 발표하기 전까지 지원자에게 보이지 않아요',
};

/** 결과를 알리는 방식 줄(목록 위). activity.edit이 있으면 고르고, 없으면 지금 값만 */
export function ResultNoticeRow({ selection }: { selection: SelectionFlow }) {
  if (!selection.available) return null;
  return (
    <div className="flex flex-col gap-1.5">
      <ItemGroup>
        <ListRow
          icon="bell"
          title="결과 알리기"
          trailing={
            selection.canEdit ? (
              <NativeSelect
                aria-label="결과 알리기"
                value={selection.notice}
                onChange={(event) =>
                  selection.setNotice(event.target.value as ResultNotice)
                }
              >
                {Object.entries(NOTICE_NAMES).map(([value, name]) => (
                  <option key={value} value={value}>
                    {name}
                  </option>
                ))}
              </NativeSelect>
            ) : (
              <Text as="span" variant="body" tone="muted">
                {NOTICE_NAMES[selection.notice]}
              </Text>
            )
          }
        />
      </ItemGroup>
      <Text as="p" variant="caption" tone="muted" className="px-1">
        {NOTICE_HINT[selection.notice]}
      </Text>
    </div>
  );
}

/** 여러 명 표시 막대(탭 막대 위): 고른 수와 표시 지우기 · 탈락 · 통과. 바로 알림이면 불합격 · 합격(누르면 바로 알린다) */
export function PickBar({ selection }: { selection: SelectionFlow }) {
  const { picking } = selection;
  if (!picking) return null;
  const none = picking.ids.length === 0;
  const now = selection.notice === 'IMMEDIATE';
  return (
    <div className="flex flex-col gap-2">
      {selection.markError && (
        <Text
          as="p"
          variant="caption"
          tone="destructive"
          role="alert"
          className="rounded-xl bg-background px-3 py-2"
        >
          {selection.markError}
        </Text>
      )}
      <ButtonGroup
        variant="glass"
        className="h-16 w-full items-center gap-1 pl-5 pr-2"
      >
        <Text
          as="p"
          variant="body"
          weight="semibold"
          role="status"
          className="flex-1"
        >
          {picking.ids.length}명
        </Text>
        {!now && (
          <Button
            variant="plain"
            className="rounded-full"
            disabled={none || selection.marking}
            onClick={() => selection.markPicked(null)}
          >
            지우기
          </Button>
        )}
        <Button
          variant="plain"
          className="rounded-full text-destructive"
          disabled={none || selection.marking}
          onClick={() => selection.markPicked('FAILED')}
        >
          {now ? '불합격' : '탈락'}
        </Button>
        <Button
          className="rounded-full"
          disabled={none || selection.marking}
          aria-busy={selection.marking || undefined}
          onClick={() => selection.markPicked('PASSED')}
        >
          {now ? '합격' : '통과'}
        </Button>
      </ButtonGroup>
    </div>
  );
}

/** 트랙 id의 이름(구분 이름과 함께 "캠퍼스 · 서울"). 모르는 id면 빈 이름 대신 "트랙" */
function trackNameOf(selection: SelectionFlow, trackId: string) {
  for (const group of selection.allTrackGroups)
    for (const track of group.tracks)
      if (track.id === trackId) return `${group.name} · ${track.name}`;
  return '트랙';
}

/**
 * 발표 시트(한꺼번에 발표): 트랙이 갈리는 활동은 구분마다 "모두" 또는 트랙 하나를 고르고, 발표하면 어떻게 되는지(서버 미리 보기의 다음 단계 · 확정 · 탈락 수와 정원,
 * 표시하지 않은 사람은 이 단계에 남음, 정원을 둔 트랙마다 발표 뒤 수)를 보인 뒤 "발표하기". 활동 정원이나 트랙 정원을 넘으면 막는다. 발표한 결과는 바꿀 수 없다
 */
export function AnnounceSheet({ selection }: { selection: SelectionFlow }) {
  const group = selection.announcing;
  const preview = selection.preview;
  return (
    <Sheet
      open={group !== null}
      onOpenChange={(open) => !open && selection.closeAnnounce()}
    >
      <AdaptiveSheetContent
        title={group?.name ? `${groupTitle(group)} 발표` : '결과 발표'}
      >
        {group && preview && (
          <div className="flex flex-col gap-4 pb-1 pt-2">
            {selection.trackGroups.length > 0 && (
              <FieldGroup>
                {selection.trackGroups.map((trackGroup) => (
                  <Field key={trackGroup.id} orientation="horizontal">
                    <FieldLabel htmlFor={`announce-${trackGroup.id}`}>
                      {trackGroup.name}
                    </FieldLabel>
                    <NativeSelect
                      id={`announce-${trackGroup.id}`}
                      value={selection.tracks[trackGroup.id] ?? ''}
                      onChange={(event) =>
                        selection.setTrack(trackGroup.id, event.target.value)
                      }
                    >
                      <option value="">모두</option>
                      {trackGroup.tracks.map((track) => (
                        <option key={track.id} value={track.id}>
                          {track.name}
                        </option>
                      ))}
                    </NativeSelect>
                  </Field>
                ))}
              </FieldGroup>
            )}
            <ItemGroup
              aria-label="발표하면"
              aria-busy={selection.previewLoading || undefined}
            >
              <ListRow title="다음 단계로" trailing={`${preview.advanced}명`} />
              <ListRow title="확정" trailing={`${preview.confirmed}명`} />
              <ListRow title="탈락" trailing={`${preview.rejected}명`} />
            </ItemGroup>
            {preview.overCapacity ? (
              <Text as="p" variant="caption" tone="destructive" role="alert">
                정원 {preview.capacity}명을 넘어요(발표하면{' '}
                {preview.approvedAfter}
                명). 정원을 늘리거나 통과 표시를 줄여 주세요
              </Text>
            ) : (
              preview.capacity !== null &&
              preview.approvedAfter !== null && (
                <Text as="p" variant="caption" tone="muted">
                  발표하면 참여 확정 {preview.approvedAfter} /{' '}
                  {preview.capacity}명
                </Text>
              )
            )}
            {/* 트랙 정원(서버 #272): 정원을 둔 트랙마다 발표 뒤 확정된 수, 넘는 트랙은 빨강 */}
            {(preview.tracks ?? []).length > 0 && (
              <ItemGroup aria-label="트랙 정원">
                {(preview.tracks ?? []).map((track) => (
                  <ListRow
                    key={track.trackId}
                    title={trackNameOf(selection, track.trackId)}
                    trailing={
                      <span
                        className={track.over ? 'text-destructive' : undefined}
                      >
                        {track.approvedAfter} / {track.capacity}명
                      </span>
                    }
                  />
                ))}
              </ItemGroup>
            )}
            {preview.overTrackCapacity && (
              <Text as="p" variant="caption" tone="destructive" role="alert">
                정원을 넘는 트랙이 있어요. 트랙 정원을 늘리거나 통과 표시를 줄여
                주세요
              </Text>
            )}
            <Text as="p" variant="caption" tone="muted">
              {preview.unmarked > 0
                ? `표시하지 않은 ${preview.unmarked}명은 이 단계에 남아요. `
                : ''}
              발표하면 지원자에게 알리고, 발표한 결과는 바꿀 수 없어요
            </Text>
            {selection.announceError && (
              <Text variant="caption" tone="destructive" role="alert">
                {selection.announceError}
              </Text>
            )}
            <Button
              size="lg"
              block
              disabled={
                selection.announcingNow ||
                preview.overCapacity ||
                preview.overTrackCapacity === true ||
                preview.advanced + preview.confirmed + preview.rejected === 0
              }
              aria-busy={selection.announcingNow || undefined}
              onClick={selection.announce}
            >
              발표하기
            </Button>
          </div>
        )}
      </AdaptiveSheetContent>
    </Sheet>
  );
}
