import type { ActivityRecord } from '@/entities/activity';
import type { TimetableItem } from '@/entities/timetable';

/** 격자의 가로 한 칸(트랙) */
export type TrackColumn = { id: string; name: string; place: string | null };

/**
 * 격자의 트랙 칸: 그 장의 항목이 쓰는 구분 항목을 활동의 구분 순서대로(활동 응답의 trackGroups, 서버 "격자의 가로는 trackGroups로").
 * 아무 항목도 트랙이 없으면 빈 목록이고 화면은 목록으로만 그린다
 */
export function columnsOf(
  activity: ActivityRecord,
  items: TimetableItem[],
): TrackColumn[] {
  const used = new Set(items.flatMap((item) => item.trackIds));
  return activity.trackGroups.flatMap((group) =>
    group.tracks
      .filter((track) => used.has(track.id))
      .map((track) => ({
        id: track.id,
        name: track.name,
        place: track.overrides?.place?.name ?? null,
      })),
  );
}

/** 트랙 id → 이름 */
export const trackNamesOf = (activity: ActivityRecord) =>
  new Map(
    activity.trackGroups.flatMap((group) =>
      group.tracks.map((track) => [track.id, track.name] as const),
    ),
  );

/** 항목의 앞 글: 트랙 이름들(없으면 표시 이름, 그것도 없으면 "공통") */
export function itemTrackText(item: TimetableItem, names: Map<string, string>) {
  const tracks = item.trackIds.flatMap((id) => names.get(id) ?? []);
  return tracks.length > 0 ? tracks.join(' · ') : (item.label ?? '공통');
}

/** 발표자 이름들("김디어 · 이하나") */
export const speakerText = (item: TimetableItem) =>
  item.speakers.map((speaker) => speaker.name).join(' · ');
