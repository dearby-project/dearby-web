import type { Activity } from '@dearby/design-system';
import type { OrganizationSummary } from '@/entities/program';
import type { ActivitySummary } from '../model/activity';
import { dateOf, ddayAt, minuteAt } from './moment';
import { feedRow } from './rows';

/** 발견의 한 줄: 대표 회차 하나(프로그램마다 하나)와 그 줄이 든 묶음 */
export type DiscoverLine = {
  activity: ActivitySummary;
  status: 'OPEN' | 'UPCOMING';
};

/**
 * 발견의 줄(계약 "한 줄의 단위"): 같은 프로그램(계약의 시리즈)의 회차는 한 줄로 묶고 대표 회차를 남긴다.
 * 대표 회차는 모집 중인 회차 가운데 마감이 가장 가까운 것, 없으면 모집 예정인 회차 가운데 시작이 가장 가까운 것이다.
 * 서버 목록이 이미 그 순서라(OPEN은 마감순, UPCOMING은 시작순) 프로그램마다 처음 나온 활동이 대표다.
 * 모집 중인 회차가 있는 프로그램은 "곧 모집해요"에 다시 나오지 않는다
 */
export function discoverLines(
  open: ActivitySummary[],
  upcoming: ActivitySummary[],
): DiscoverLine[] {
  const seen = new Set<string>();
  const lines: DiscoverLine[] = [];
  const add = (items: ActivitySummary[], status: DiscoverLine['status']) => {
    for (const activity of items) {
      if (seen.has(activity.programId)) continue;
      seen.add(activity.programId);
      lines.push({ activity, status });
    }
  };
  add(open, 'OPEN');
  add(upcoming, 'UPCOMING');
  return lines;
}

/**
 * 발견의 행(디자인 시스템 Activity 모양, 홈의 모집 목록 행과 같은 부품에 넘긴다). 날짜 소제목이 없어 일정 줄에 남은 날을 쓴다:
 * 모집 중은 "모집 마감 D-3"(마감이 없으면 "모집 중"), 모집 예정은 "모집 시작 12월 1일 (화) D-15"
 */
export function discoverRow(
  { activity, status }: DiscoverLine,
  nowMin: number,
): Activity {
  const row = feedRow(activity, status);
  const { from, to } = activity.recruitment;
  const first =
    status === 'OPEN'
      ? to
        ? { label: '모집 마감', dday: ddayAt(minuteAt(to, 'end'), nowMin) }
        : { label: '모집 중' }
      : from
        ? {
            label: '모집 시작',
            value: dateOf(from, nowMin),
            dday: ddayAt(minuteAt(from, 'start'), nowMin),
          }
        : { label: '모집 예정' };
  return {
    ...row,
    metas: [first, ...row.metas.filter((meta) => meta.label !== '모집')],
  };
}

/** 줄에 붙은 분야(프로그램의 태그). 서버는 지금 모든 태그를 분야로 둔다(docs/api/region-field.md) */
export type DiscoverField = { id: string; name: string; count: number };

/** 줄들에 붙은 분야를 줄이 많은 순(같으면 이름 순)으로 */
export function fieldsOf(lines: DiscoverLine[]): DiscoverField[] {
  const fields = new Map<string, DiscoverField>();
  for (const { activity } of lines)
    for (const tag of activity.program.tags) {
      const field = fields.get(tag.id) ?? { ...tag, count: 0 };
      field.count += 1;
      fields.set(tag.id, field);
    }
  return [...fields.values()].sort(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name, 'ko'),
  );
}

/** 줄을 여는 조직(겹치지 않게, 줄이 많은 순 · 같으면 이름 순). 사용자가 연 프로그램은 조직이 없다 */
export function organizationsOf(lines: DiscoverLine[]): OrganizationSummary[] {
  const counts = new Map<
    string,
    { item: OrganizationSummary; count: number }
  >();
  for (const { activity } of lines) {
    const { organization } = activity.program;
    if (!organization) continue;
    const entry = counts.get(organization.id) ?? {
      item: organization,
      count: 0,
    };
    entry.count += 1;
    counts.set(organization.id, entry);
  }
  return [...counts.values()]
    .sort(
      (a, b) =>
        b.count - a.count || a.item.name.localeCompare(b.item.name, 'ko'),
    )
    .map((entry) => entry.item);
}

/** 그 분야가 붙은 줄만 */
export const inField = (lines: DiscoverLine[], fieldId: string | null) =>
  fieldId
    ? lines.filter(({ activity }) =>
        activity.program.tags.some((tag) => tag.id === fieldId),
      )
    : lines;

/** 이름 찾기: 활동 이름 · 프로그램(시리즈) 이름 · 여는 쪽 이름에 그 글자가 든 줄(대소문자 무시) */
export function searchLines(lines: DiscoverLine[], query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return lines;
  return lines.filter(({ activity }) =>
    [activity.name, activity.program.name, activity.program.host?.name]
      .filter((text) => text !== undefined && text !== null)
      .some((text) => text.toLowerCase().includes(q)),
  );
}
