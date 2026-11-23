'use client';

import Link from 'next/link';
import { Icon } from '@dearby/design-system';
import { ddayAt } from '@/entities/activity';
import { placeText, type MineEntry } from '@/entities/timetable';
import { startNavigation } from '@/shared/lib';
import {
  endMinute,
  spanOf,
  startMinute,
  type LivePlan,
} from '../model/live-plan';
import { LivePill, LiveToggleButton } from './LiveToggle';
import { timetableHref } from './TimetableSummary';

// 잠금 화면 카드(iOS 라이브 액티비티 TodayLockScreenView, 시안 ㉕-a · ㉕-b)의 값. 이 카드 안에서만 쓴다:
// 라이트 · 다크 모두 어두운 면에 글자는 흰색 고정(iOS 시스템이 잠금 화면의 라이브 액티비티를 늘 어둡게 그리는 것과 같다)
const SURFACE = 'bg-[#161A24] text-white';
const TEAL = 'text-[#5FD4D2]';

/** 남은 시간 글("35분", "1시간 4분"). 공용 남은 시간 글(ddayAt "35분 후")에서 뒤의 "후"를 뗀다. 이미 지났으면 "곧" */
function leftText(target: number | undefined, nowMin: number) {
  if (target === undefined) return null;
  const text = ddayAt(target, nowMin);
  if (!text || text.startsWith('D-')) return null;
  return text.replace(/ 후$/, '');
}

const entryTitle = (entry: MineEntry) =>
  entry.type === 'CHOICE'
    ? `고를 항목 ${entry.count ?? 0}개`
    : (entry.item?.title ?? '');

/** 다음 줄: 항목 제목(고를 항목이면 개수와 "고르기") + "→ 10:50 시작 · 장소" */
function NextLine({ next }: { next: MineEntry }) {
  const place = next.item ? placeText(next.item.place) : null;
  return (
    <div className="mt-1.5 flex flex-col gap-px">
      <p className="flex items-center gap-2 truncate text-[15px] font-semibold">
        <span className="truncate">{entryTitle(next)}</span>
        {next.type === 'CHOICE' && <Pick />}
      </p>
      <p className="truncate text-xs text-white/65">
        → {[`${next.start.time} 시작`, place].filter(Boolean).join(' · ')}
      </p>
    </div>
  );
}

/** 고를 항목이 남았다는 표시(카드 전체가 한 링크라 따로 눌리는 단추가 아니다) */
function Pick() {
  return (
    <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-white/15 py-0.5 pr-1.5 pl-2.5 text-xs font-semibold">
      고르기
      <Icon name="chevronRight" className="size-3.5" />
    </span>
  );
}

/**
 * 홈 맨 위의 Live 카드(계약 02 "Live 카드", iOS 잠금 화면 카드와 같은 모양): 켜진 활동 하나.
 * 위 줄은 켜진 LIVE 알약(누르면 끈다)과 오른쪽에 남은 시간. 진행 중이면 지금 항목 제목(17/700) · 활동 이름(흰 70%) · 다음 항목과 시작 시각 · 진행 막대.
 * 항목 사이 빈 시간(지금 항목이 없고 다음만 있을 때)은 이동 모드: 청록 "○○(으)로 이동"과 시작까지 남은 시간, 막대는 지난 항목의 끝부터 다음 시작까지.
 * 미리 켜서 아직 시작 전이면 알약 옆에 "시작 전", 첫 항목 · 시작 시각과 장소 · 시작까지 남은 시간(iOS TodayLockScreenView의 시작 전 모양).
 * 카드를 누르면 그 활동의 오늘 "내 일정". 알약은 링크 안에 넣을 수 없어(링크 안의 단추) 링크 위에 따로 얹고, 링크 안에는 같은 크기의 빈 자리만 둔다
 */
export function LiveCard({
  plan,
  nowMin,
  onToggle,
}: {
  plan: LivePlan;
  nowMin: number;
  onToggle: () => void;
}) {
  const { card } = plan;
  const { block, current } = card;
  const href = timetableHref(block.activityId);
  if (card.state === 'ENDED') return null;
  // 한 활동의 칸이 둘로 나뉜 날, 첫 칸이 끝나고 다음 칸이 시작되기 전 사이 시간: 그날은 이미 시작했으니(plan.phase 'live') "시작 전"이 아니라
  // 항목 사이 빈 시간과 같은 이동 모드로 그린다(iOS는 한 활동의 항목을 합쳐 같게 그린다)
  const upcoming = card.next ?? block.entries[0] ?? null;
  const between =
    card.state === 'BEFORE' && plan.phase === 'live' && upcoming !== null;
  const before = card.state === 'BEFORE' && !between;
  const next = between ? upcoming : card.next;
  const span = spanOf(card);
  const moving = !before && !current && next;
  const bare = !before && !current && !next;
  if (bare && !span) return null;

  const place = (entry: MineEntry | null) =>
    entry?.item ? placeText(entry.item.place) : null;

  let left: string | null;
  let leftTone = '';
  let range: [number, number] | null = null;
  let suffix = '후 시작';
  // 시작 전: 첫 항목(서버가 준 다음, 없으면 맨 앞 항목)과 그 시작
  const first = before ? upcoming : null;
  if (before) {
    const start = first ? startMinute(first, block) : span?.[0];
    left = leftText(start, nowMin);
  } else if (current) {
    const start = startMinute(current, block);
    const end = endMinute(current, block);
    left = leftText(end, nowMin);
    suffix = '남음';
    if (start !== undefined && end !== undefined && end > start)
      range = [start, end];
  } else if (next) {
    const start = startMinute(next, block);
    left = leftText(start, nowMin);
    leftTone = TEAL;
    // 이동 모드의 막대: 이미 끝난 항목 가운데 가장 늦게 끝난 시각부터 다음 시작까지
    const previous = block.entries
      .map((entry) => endMinute(entry, block))
      .filter((end): end is number => end !== undefined && end <= nowMin);
    const from = Math.max(plan.passedEnd ?? -Infinity, ...previous);
    if (start !== undefined)
      range = [Number.isFinite(from) ? from : nowMin - 1, start];
  } else {
    // 시간표가 없는 칸: 전체 시간만 보인다
    left = leftText(span?.[1], nowMin);
    suffix = '남음';
    range = span;
  }
  if (before) leftTone = '';
  const ratio = range
    ? Math.min(1, Math.max(0, (nowMin - range[0]) / (range[1] - range[0])))
    : null;
  const startAt = first?.start.time ?? block.from?.time ?? null;
  const startLine = [
    startAt && `${startAt} 시작`,
    place(first) ?? placeText(block.place),
  ]
    .filter(Boolean)
    .join(' · ');
  const wholeTitle = block.title ?? '오늘 일정';

  return (
    <div className="relative">
      <Link
        href={href}
        onNavigate={() => startNavigation(href)}
        className={`block rounded-xl p-4 outline-none transition-[filter] ${SURFACE} active:brightness-125 focus-visible:ring-2 focus-visible:ring-ring`}
      >
        <div className="flex h-7 items-center gap-1.5">
          {/* 알약 자리(켜진 알약과 같은 크기). 단추는 링크 밖에서 이 자리 위에 얹는다 */}
          <span aria-hidden className="invisible inline-flex">
            <LivePill on />
          </span>
          {before && (
            <span className="text-xs font-bold text-white/60">시작 전</span>
          )}
          <span className="min-w-0 flex-1" />
          {left && (
            <span
              className={`text-[13px] font-semibold tabular-nums ${leftTone}`}
            >
              {left} {suffix}
            </span>
          )}
        </div>
        {moving ? (
          <>
            <p
              className={`mt-1.5 flex items-center gap-2 text-[17px] font-bold ${TEAL}`}
            >
              <Icon name="place" className="size-5 shrink-0" />
              <span className="truncate">
                {place(next)
                  ? `${place(next)}(으)로 이동`
                  : '다음 항목으로 이동'}
              </span>
            </p>
            <p className="mt-1.5 flex items-center gap-2 truncate text-[15px] font-semibold">
              <span className="truncate">{entryTitle(next)}</span>
              {next.type === 'CHOICE' && <Pick />}
            </p>
          </>
        ) : before ? (
          <p className="mt-1.5 flex items-center gap-2 text-[17px] leading-snug font-bold">
            <span className="line-clamp-2 min-w-0">
              {first ? entryTitle(first) : wholeTitle}
            </span>
            {first?.type === 'CHOICE' && <Pick />}
          </p>
        ) : current ? (
          <p className="mt-1.5 flex items-center gap-2 text-[17px] leading-snug font-bold">
            <span className="line-clamp-2 min-w-0">{entryTitle(current)}</span>
            {current.type === 'CHOICE' && <Pick />}
          </p>
        ) : (
          <p className="mt-1.5 line-clamp-2 text-[17px] leading-snug font-bold">
            {wholeTitle}
          </p>
        )}
        <p className="mt-1 truncate text-xs text-white/70">
          {block.activityName}
          {current && place(current) ? ` · ${place(current)}` : ''}
        </p>
        {before && startLine && (
          <p className="mt-1.5 truncate text-xs text-white/65">{startLine}</p>
        )}
        {current && next && <NextLine next={next} />}
        {ratio !== null && (
          <div
            aria-hidden
            className="mt-3 h-1 overflow-hidden rounded-full bg-white/20"
          >
            <div
              className="h-full rounded-full bg-[#5FD4D2]"
              style={{ width: `${ratio * 100}%` }}
            />
          </div>
        )}
      </Link>
      <LiveToggleButton
        on
        onToggle={onToggle}
        className="absolute top-2 left-1 px-3"
      />
    </div>
  );
}
