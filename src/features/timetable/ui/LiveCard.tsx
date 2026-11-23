'use client';

import Link from 'next/link';
import { Icon } from '@dearby/design-system';
import { ddayAt, minuteAt } from '@/entities/activity';
import {
  minuteOf,
  placeText,
  type MineBlock,
  type MineEntry,
  type TodayCard,
} from '@/entities/timetable';
import { startNavigation } from '@/shared/lib';
import { timetableHref } from './TimetableSummary';

// 잠금 화면 카드(iOS 라이브 액티비티 TodayLockScreenView, 시안 ㉕-a · ㉕-b)의 값. 이 카드 안에서만 쓴다:
// 라이트 · 다크 모두 어두운 면에 글자는 흰색 고정(iOS 시스템이 잠금 화면의 라이브 액티비티를 늘 어둡게 그리는 것과 같다)
const SURFACE = 'bg-[#161A24] text-white';
const LIVE_DOT = 'bg-[#30D158] text-[#30D158]';
const TEAL = 'text-[#5FD4D2]';

/** 항목의 절대 시각(서울 벽시계 분). 날짜를 모르면 칸의 시작 날짜에서 며칠째를 센다 */
function startMinute(entry: MineEntry, block: MineBlock) {
  if (entry.startAt) return minuteAt(entry.startAt, 'start');
  const from = block.from?.date;
  return from === undefined
    ? undefined
    : minuteAt({ date: from, time: '00:00' }, 'start') + minuteOf(entry.start);
}
function endMinute(entry: MineEntry, block: MineBlock) {
  if (entry.endAt) return minuteAt(entry.endAt, 'start');
  const from = block.from?.date;
  return from === undefined
    ? undefined
    : minuteAt({ date: from, time: '00:00' }, 'start') + minuteOf(entry.end);
}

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
 * 홈 맨 위의 Live 카드(계약 02 "Live 카드", iOS 잠금 화면 카드와 같은 모양): 지금 진행 중(LIVE)인 활동 하나.
 * 위 줄은 초록 점과 "LIVE", 오른쪽에 남은 시간. 지금 항목 제목(17/700) · 활동 이름(흰 70%) · 다음 항목과 시작 시각 · 진행 막대.
 * 항목 사이 빈 시간(지금 항목이 없고 다음만 있을 때)은 이동 모드: 청록 "○○(으)로 이동"과 시작까지 남은 시간, 막대는 지난 항목의 끝부터 다음 시작까지.
 * 카드를 누르면 그 활동의 오늘 "내 일정". 웹에는 잠금 화면에 띄우는 단추가 없어 켜고 끄는 알약은 없다(LIVE 표시만)
 */
export function LiveCard({
  card,
  nowMin,
}: {
  card: TodayCard;
  nowMin: number;
}) {
  const { block, current, next } = card;
  const href = timetableHref(block.activityId);
  const moving = !current && next;
  if (!current && !next) return null;

  const place = (entry: MineEntry) =>
    entry.item ? placeText(entry.item.place) : null;

  let left: string | null;
  let leftTone = '';
  let range: [number, number] | null = null;
  if (current) {
    const start = startMinute(current, block);
    const end = endMinute(current, block);
    left = leftText(end, nowMin);
    if (start !== undefined && end !== undefined && end > start)
      range = [start, end];
  } else {
    const start = next ? startMinute(next, block) : undefined;
    left = leftText(start, nowMin);
    leftTone = TEAL;
    // 이동 모드의 막대: 이미 끝난 항목 가운데 가장 늦게 끝난 시각부터 다음 시작까지
    const previous = block.entries
      .map((entry) => endMinute(entry, block))
      .filter((end): end is number => end !== undefined && end <= nowMin);
    if (start !== undefined)
      range = [previous.length > 0 ? Math.max(...previous) : nowMin - 1, start];
  }
  const ratio = range
    ? Math.min(1, Math.max(0, (nowMin - range[0]) / (range[1] - range[0])))
    : null;
  const suffix = current ? '남음' : '후 시작';

  return (
    <Link
      href={href}
      onNavigate={() => startNavigation(href)}
      className={`relative block rounded-xl p-4 outline-none transition-[filter] ${SURFACE} active:brightness-125 focus-visible:ring-2 focus-visible:ring-ring`}
    >
      <div className="flex items-center gap-1.5">
        <span aria-hidden className={`size-2 rounded-full ${LIVE_DOT}`} />
        <span className="text-xs font-bold text-[#30D158]">LIVE</span>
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
              {place(next) ? `${place(next)}(으)로 이동` : '다음 항목으로 이동'}
            </span>
          </p>
          <p className="mt-1.5 flex items-center gap-2 truncate text-[15px] font-semibold">
            <span className="truncate">{entryTitle(next)}</span>
            {next.type === 'CHOICE' && <Pick />}
          </p>
        </>
      ) : (
        current && (
          <p className="mt-1.5 flex items-center gap-2 text-[17px] leading-snug font-bold">
            <span className="line-clamp-2 min-w-0">{entryTitle(current)}</span>
            {current.type === 'CHOICE' && <Pick />}
          </p>
        )
      )}
      <p className="mt-1 truncate text-xs text-white/70">
        {block.activityName}
        {current && place(current) ? ` · ${place(current)}` : ''}
      </p>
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
  );
}
