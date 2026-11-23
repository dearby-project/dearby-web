'use client';

import { useQueryClient } from '@tanstack/react-query';
import { Button, Icon, Svg, toast } from '@dearby/design-system';
import {
  periodText,
  placeLine,
  recruitDdayLabel,
  useSetRecruitmentAlert,
} from '@/entities/activity';
import { useSetFollow } from '@/entities/follow';
import { KindText, markOf } from '@/entities/program';
import { FOLLOW_LABEL } from '@/features/follow';
import { ALERT_LABEL } from '@/features/recruitment-alert';
import { ApiError, errorMessage } from '@/shared/api';
import { coreSeconds, discoverLine } from '@/shared/core';
import { markProgramFollowed, markRecruitmentAlert } from '../model/store';
import { roundName } from '../model/series';
import type { QueueItem } from '../model/types';
import { FLAG_ICON, TAG_ICON } from './icons';

// 흰 22% 유리(시안 ㉒ 한정: 커버 위 칩과 ⓘ)
const GLASS = 'bg-white/22 text-white backdrop-blur-[12px]';
const CHIP = `inline-flex h-[30px] items-center gap-[5px] whitespace-nowrap rounded-full px-[11px] text-caption [&_svg]:size-3.5 ${GLASS}`;
// 아래 줄의 캡슐(마감 D-day와 같은 크기). 모집 마감 · 끝남은 민트 대신 유리
const CAPSULE =
  'inline-flex h-8 min-w-0 items-center gap-[5px] whitespace-nowrap rounded-full px-3 text-caption font-bold [&_svg]:size-[15px] [&_svg]:shrink-0';

/**
 * 맞춤 대기열의 카드(시안 ㉒, 2026-11-04 확정 "소개팅 앱 카드식"): 카드 한 장이 시리즈(프로그램) 하나다(서버 대기열의 항목, 2026-11-23 계약).
 * 제목은 시리즈 이름이고 그 아래에 대표 활동 한 줄("11기", 시리즈 이름으로 시작하면 그 뒤만)과 기수가 둘 이상일 때 작은 유리 표시 "기수 3개"를 둔다.
 * 모집 상태와 단추는 대표 활동(item.activity)의 것이다.
 * 커버 전면 + 아래 스크림(검정 0 → 85%, 글 묶음 위 40부터), 그 위에 종류 · 여는 쪽 → 시리즈 이름 28/700 → 대표 활동 줄 → 유리 칩(활동 기간 · 장소 · 이유 칩에 없는 분야, 두 줄까지) → 모집 상태 캡슐과 ⓘ.
 * 모집 상태(2026-11-23 계약 "카드에 모집 상태를 보입니다"): 모집 중은 민트 "D-3 · 마감", 모집 예정은 민트 "D-8 · 모집 시작"("열리면 알림" 단추는 카드 아래 행동 줄, QueueToggle),
 * 모집 마감 · 끝남은 유리 캡슐 "모집 마감" · "활동 종료"(공용 코어의 글)("시리즈 팔로우" 단추는 행동 줄, 다음 기수 알림, 대상은 시리즈). 찜 · 열리면 알림은 대표 활동, 찜은 그대로 아래 행동 줄의 찜이다.
 * 커버는 프로그램의 cover, 없으면 브랜드 색 바탕 위쪽 가운데에 흰 상자의 로고 76(로고가 없으면 첫 글자)을 둔다.
 * 비율은 쇼츠처럼 세로 9:16이고 폭은 놓인 자리가 정한다(계약 "맞춤 대기열 화면"). 위아래 넘기기는 카드가 아니라 감싼 스크롤이 한다.
 * 카드를 한 번 누르면 바로 onOpen(시리즈 화면)이다. ⓘ도 onOpen이다. 두 번 누르기는 따로 뜻이 없다: 찜은 카드 아래의 찜 단추로만 한다(2026-11-18 사용자 결정).
 * 마우스로 끌어 넘긴 뒤의 누름은 감싼 스크롤이 먼저 막는다
 */
export function ProgramCard({
  item,
  nowMin,
  leaving,
  onOpen,
  onLeft,
}: {
  item: QueueItem;
  nowMin: number;
  /** 빼는 중: 위로 날아간다. 끝나면 onLeft */
  leaving: boolean;
  onOpen: () => void;
  onLeft: () => void;
}) {
  const { activity, program } = item;
  const dday = recruitDdayLabel(activity, nowMin);
  const thumb = markOf(program);
  const cover = program.cover?.url;
  const host = program.host?.name ?? program.name;
  const round = roundName(program.name, activity.name);
  const period = periodText(activity.period, nowMin);
  const place = placeLine(activity.place);
  const fields = item.fields.filter((f) => !item.reasons.includes(f.name));
  const status = activity.recruitmentStatus;
  const closedLabel =
    status === 'CLOSED'
      ? (discoverLine(
          'CLOSED',
          activity.recruitment.from,
          activity.recruitment.to,
          activity.period.to?.date,
          coreSeconds(nowMin),
        )?.label ?? '모집 마감')
      : undefined;
  return (
    <article
      // 눌러서 프로그램 화면(시트)을 열었다 닫으면 초점이 카드로 돌아오게 초점을 받을 수 있게 둔다(Tab 순서에는 넣지 않는다)
      tabIndex={-1}
      aria-label={`${program.name}, ${round}${item.activityCount > 1 ? `, 기수 ${item.activityCount}개` : ''}, ${host}`}
      className={`relative z-1 flex aspect-[9/16] w-full touch-manipulation select-none overflow-hidden rounded-xl text-white shadow-card outline-none ${leaving ? 'animate-queue-fly' : 'animate-in fade-in-0 duration-100'}`}
      style={cover ? undefined : { background: thumb.color }}
      onAnimationEnd={(event) => {
        if (leaving && event.target === event.currentTarget) onLeft();
      }}
      onClick={(event) => {
        if (!(event.target as Element).closest('button')) onOpen();
      }}
    >
      {cover ? (
        <div
          role="img"
          aria-label={`${program.name} 커버`}
          className="absolute inset-0 bg-accent bg-cover bg-center"
          style={{ backgroundImage: `url(${cover})` }}
        />
      ) : (
        <div className="absolute inset-x-0 top-[18%] grid place-items-center">
          {thumb.logo ? (
            // oxlint-disable-next-line nextjs/no-img-element -- 서버가 준 로고(바깥 주소, 크기가 정해진 작은 그림)
            <img
              src={thumb.logo}
              alt=""
              draggable={false}
              className="size-[76px] rounded-md bg-white object-contain p-2.5 shadow-[0_6px_18px_rgba(0,0,0,.18)]"
            />
          ) : (
            <span
              aria-hidden
              className="grid size-[76px] place-items-center rounded-md bg-white text-[32px] font-bold shadow-[0_6px_18px_rgba(0,0,0,.18)]"
              style={{ color: thumb.color }}
            >
              {thumb.letter}
            </span>
          )}
        </div>
      )}
      <div className="absolute inset-x-[18px] bottom-4 isolate flex flex-col items-start gap-2">
        <div
          aria-hidden
          className="absolute -inset-x-[18px] -bottom-4 -top-10 -z-1 bg-linear-to-b from-black/0 via-black/80 via-30% to-black/85"
        />
        <div className="inline-flex min-w-0 max-w-full items-center gap-[5px] text-caption font-semibold text-white/80 [&_svg]:size-3.5">
          <KindText
            kind={program.kind}
            className="text-caption text-white/80 [&_svg]:size-3.5"
          />
          <span aria-hidden>·</span>
          {thumb.logo && (
            // oxlint-disable-next-line nextjs/no-img-element -- 서버가 준 로고, 16 고정
            <img
              src={thumb.logo}
              alt=""
              draggable={false}
              className="size-4 shrink-0 rounded-[4px] bg-white object-contain dark:bg-background"
            />
          )}
          <span className="truncate">{host}</span>
        </div>
        <h2 className="line-clamp-3 text-[28px] font-bold leading-[1.15] break-keep">
          {program.name}
        </h2>
        <div className="-mt-0.5 flex min-w-0 max-w-full items-center gap-2 text-body font-semibold text-white/90">
          <span className="line-clamp-2 min-w-0 break-keep">{round}</span>
          {item.activityCount > 1 && (
            <span
              className={`inline-flex h-6 shrink-0 items-center rounded-full px-2 text-caption font-semibold ${GLASS}`}
            >
              기수 {item.activityCount}개
            </span>
          )}
        </div>
        {(period || place || fields.length > 0) && (
          <ul className="flex max-h-[66px] flex-wrap gap-1.5 overflow-hidden">
            {period && (
              <li className={CHIP}>
                <Svg src={TAG_ICON.period} />
                <b className="font-semibold">활동</b>
                {period}
              </li>
            )}
            {place && (
              <li className={CHIP}>
                <Icon name="place" />
                {place}
              </li>
            )}
            {fields.map((field) => (
              <li key={field.id} className={CHIP}>
                <Svg src={TAG_ICON.field} />
                {field.name}
              </li>
            ))}
          </ul>
        )}
        <div className="mt-1 flex w-full items-center justify-between gap-2">
          {status !== 'CLOSED' && dday ? (
            <span
              className={`${CAPSULE} bg-primary text-primary-foreground shadow-primary`}
            >
              <Svg src={FLAG_ICON} />
              <span className="truncate">{dday}</span>
            </span>
          ) : closedLabel ? (
            <span className={`${CAPSULE} ${GLASS}`}>
              <Svg src={FLAG_ICON} />
              <span className="truncate">{closedLabel}</span>
            </span>
          ) : (
            <span />
          )}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              aria-label="자세히"
              className={`grid size-9 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-white [&_svg]:size-5 ${GLASS}`}
              onClick={onOpen}
            >
              <Icon name="info" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

/**
 * 카드 아래 행동 줄의 주된 단추(iOS 맞춤 대기열의 행동 줄과 같은 자리, 2026-11-23 결정): 모집 예정이면 "열리면 알림", 모집 마감 · 끝남이면 "시리즈 팔로우",
 * 모집 중이면 없다. 켜지면 민트, 꺼지면 청록 채움이고 남는 폭을 쓴다. 화면 읽기 이름은 켜짐과 상관없이 같고 켜짐은 aria-pressed로 알린다
 */
export function QueueToggle({ item }: { item: QueueItem }) {
  const status = item.activity.recruitmentStatus;
  if (status === 'UPCOMING') return <AlertAction item={item} />;
  if (status === 'CLOSED') return <FollowAction item={item} />;
  return null;
}

/** 이 항목의 행동 줄에 QueueToggle이 있는지(없으면 찜이 주된 단추) */
export const hasQueueToggle = (item: QueueItem | undefined) =>
  item?.activity.recruitmentStatus === 'UPCOMING' ||
  item?.activity.recruitmentStatus === 'CLOSED';

/**
 * 모집 예정 카드의 "열리면 알림"(계약 "열리면 알림", PUT · DELETE /v1/recruitment-alerts/{id}). 처음 값은 대기열 항목의 recruitmentAlert이고,
 * 누르는 즉시 받아 둔 묶음을 고쳐 그린 뒤 못 하면 되돌린다. 대기열은 로그인한 회원에게만 열려 로그인을 묻지 않는다
 */
function AlertAction({ item }: { item: QueueItem }) {
  const queryClient = useQueryClient();
  const id = item.activity.id;
  const change = useSetRecruitmentAlert(id);
  const on = item.recruitmentAlert === true;
  const toggle = () => {
    if (change.isPending) return;
    const next = !on;
    markRecruitmentAlert(queryClient, id, next);
    change.mutate(next, {
      onSuccess: () =>
        toast(next ? '모집이 시작되면 알려 드려요' : '알림을 껐어요', {
          id: 'recruitment-alert',
        }),
      onError: (error) => {
        markRecruitmentAlert(queryClient, id, on);
        toast.error(
          error instanceof ApiError && error.code === 'RECRUITMENT_NOT_UPCOMING'
            ? '이미 모집이 시작됐거나 끝난 활동이에요'
            : '알림을 바꾸지 못했어요. 다시 시도해 주세요',
          { id: 'recruitment-alert' },
        );
      },
    });
  };
  return (
    <Button
      size="lg"
      variant={on ? 'mint' : 'default'}
      icon={on ? 'bellFill' : 'bell'}
      aria-pressed={on}
      aria-label={ALERT_LABEL.off}
      disabled={change.isPending}
      className="min-w-0 flex-1"
      onClick={toggle}
    >
      {on ? ALERT_LABEL.on : ALERT_LABEL.off}
    </Button>
  );
}

/**
 * 모집 마감 · 끝난 카드의 시리즈 팔로우(계약 "팔로우": 새 회차의 모집이 시작되면 알림, PUT · DELETE /v1/program-follows/{programId}).
 * 처음 값은 대기열 항목의 programFollowed이고, 같은 시리즈의 카드는 함께 바뀐다. 누르는 즉시 그리고 못 하면 되돌린다
 */
function FollowAction({ item }: { item: QueueItem }) {
  const queryClient = useQueryClient();
  const programId = item.program.id;
  const change = useSetFollow('program', programId);
  const on = item.programFollowed === true;
  const toggle = () => {
    if (change.isPending) return;
    const next = !on;
    markProgramFollowed(queryClient, programId, next);
    change.mutate(next, {
      onSuccess: () =>
        toast(
          next
            ? '팔로우했어요. 새 모집이 열리면 알려 드려요'
            : '팔로우를 취소했어요',
          { id: 'follow' },
        ),
      onError: (error) => {
        markProgramFollowed(queryClient, programId, on);
        toast.error(
          errorMessage(error, '팔로우를 바꾸지 못했어요. 다시 시도해 주세요'),
          { id: 'follow' },
        );
      },
    });
  };
  return (
    <Button
      size="lg"
      variant={on ? 'mint' : 'default'}
      icon={on ? 'check' : 'addCircle'}
      aria-pressed={on}
      aria-label="시리즈 팔로우"
      disabled={change.isPending}
      className="min-w-0 flex-1"
      onClick={toggle}
    >
      {on ? FOLLOW_LABEL.on : '시리즈 팔로우'}
    </Button>
  );
}
