import type { ReactNode } from 'react';
import {
  Badge,
  Card,
  cn,
  HostLine,
  KINDS,
  MetaLine,
  Text,
  Thumbnail,
  type ActivityKind,
  type IconName,
  type Thumb,
} from '@dearby/design-system';
import { hostOf, thumbOf, type Program } from '@/entities/program';

/** 카드의 썸네일: 커버가 있으면 그것, 없으면 행과 같은 로고 · 첫 글자 썸네일 */
export const cardThumbOf = (program: Program): Thumb =>
  program.cover ? { cover: program.cover.url } : thumbOf(program);

/** 이름표(굵은 글씨)와 값이 있는 정보 줄 하나. icon은 줄 앞 아이콘 */
export type CardLine = { icon: IconName; label: string; value?: string };

/** 오른쪽 위 배지("D-3 · 발표"). 글이 길면 말줄임 */
export function DdayBadge({ children }: { children: string }) {
  return (
    <Badge className="max-w-40">
      <span className="truncate tabular-nums">{children}</span>
    </Badge>
  );
}

/**
 * 홈 내 활동 카드의 틀(시안 "홈의 내 활동: 목록 행 카드", 2026-11-17): 그림자 카드, 라운드 16, 안쪽 여백 14.
 * 카드 안 두 열이다. 왼쪽은 너비 64의 열(위에 종류, 64 × 64 썸네일, 오늘 진행 중이면 아래에 LIVE 알약), 오른쪽은 글 열
 * (조직 로고 16 + "조직 · 시리즈" 한 줄 말줄임과 오른쪽 위 배지, 이름, 이름표 정보 줄들). 진행 막대(bar)는 글 열 아래에 왼쪽 열만큼(76) 들여 놓고,
 * footer(오늘 카드의 지금 · 다음)는 구분선 아래에 둔다. 카드 전체가 하나의 누르는 면이고 누르는 요소(title 안의 단추 · 링크)가 면을 덮는다.
 * 넓은 화면에서 고른 카드는 민트 면
 */
export function ActivityListCard({
  program,
  selected,
  live,
  badge,
  title,
  lines,
  note,
  bar,
  footer,
}: {
  program: Program;
  selected?: boolean;
  live?: boolean;
  badge?: ReactNode;
  /** 활동 이름이 든 누르는 요소(카드를 덮는 단추 · 링크) */
  title: ReactNode;
  lines?: CardLine[];
  /** 이름표 없는 보조 한 줄("결과가 나오면 알려 드려요.") */
  note?: string;
  bar?: ReactNode;
  footer?: ReactNode;
}) {
  const kind = KINDS[program.kind as ActivityKind]?.label;
  return (
    <Card
      className={cn(
        'relative flex flex-col gap-2.5 p-3.5 transition-colors',
        selected && 'bg-accent',
      )}
    >
      <div className="flex items-start gap-3">
        <div className="flex w-16 shrink-0 flex-col items-center gap-1.5">
          <Text variant="micro" tone="muted" weight="semibold" leading="tight">
            {kind}
          </Text>
          <Thumbnail thumb={cardThumbOf(program)} size="md" />
          {live && (
            <Badge icon="voice" className="h-6 w-14 text-micro tracking-wider">
              LIVE
            </Badge>
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <div className="flex items-start gap-2">
            <HostLine {...hostOf(program)} className="flex-1" />
            {badge && <div className="shrink-0">{badge}</div>}
          </div>
          <Text as="p" variant="body" weight="bold" className="leading-[1.35]">
            {title}
          </Text>
          {lines?.map((line) => (
            <MetaLine
              key={line.label}
              icon={line.icon}
              label={line.label}
              value={line.value}
            />
          ))}
          {note && (
            <Text as="p" variant="caption" tone="muted">
              {note}
            </Text>
          )}
        </div>
      </div>
      {bar && <div className="ml-19">{bar}</div>}
      {footer && (
        <div className="flex flex-col gap-2.5 border-t-[0.5px] border-border pt-3">
          {footer}
        </div>
      )}
    </Card>
  );
}
