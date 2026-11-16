'use client';

import type { ReactNode } from 'react';
import {
  ActivityRow,
  ItemMedia,
  MetaLine,
  Svg,
  Thumbnail,
  type Activity,
} from '@dearby/design-system';
import { KindText } from '@/entities/program';
import type { TrackIcon } from '../model/activity';
import { trackIconOf } from './track-icons';

/** 행의 구분 줄 한 개: 묶음 이름과 항목 이름들 */
export type RowBundle = {
  icon: TrackIcon | null;
  label: string;
  values: string[];
};

/**
 * 모집 목록 행(시안 틀 ①의 "지원할 수 있는 활동" · "모집 예정인 활동"): 디자인 시스템 ActivityRow의 부품을 다시 조립해
 * 일정 · 장소 줄 아래에 구분 줄(캠퍼스 · 트랙)을 둔다. 구분 값은 줄이지 않고 그 줄 안에서 줄바꿈한다(시안 2026-11-04).
 * 왼쪽 열은 디자인 시스템 Media 대신 직접 놓는다: 그 부품은 디자인 시스템 목록에 없는 종류(해커톤 · 강연 · 기타)에서 멈춘다(KindText).
 */
export function FeedRow({
  row,
  bundles = [],
  selected,
  onSelect,
  action,
}: {
  row: Activity;
  bundles?: RowBundle[];
  selected?: boolean;
  onSelect?: (row: Activity) => void;
  /** 행 아래 글 시작선에 따로 누르는 것 하나(발견 "곧 모집해요"의 "열리면 알림"). 행 전체가 링크라 그 안에 넣지 않는다 */
  action?: ReactNode;
}) {
  const item = (
    <ActivityRow a={row} selected={selected} onSelect={onSelect}>
      <ItemMedia className="w-16 flex-col gap-[5px]">
        <KindText kind={row.kind} />
        <Thumbnail thumb={row.thumb} />
      </ItemMedia>
      <ActivityRow.Body>
        <ActivityRow.Host />
        <ActivityRow.Title />
        <div className="mt-1 flex flex-col gap-[3px]">
          {row.metas.map((meta) => (
            <MetaLine key={meta.label} {...meta} />
          ))}
          {bundles.map((bundle) => (
            <MetaLine
              key={bundle.label}
              label={bundle.label}
              className="items-start [&>svg]:mt-0.5"
            >
              <Svg src={trackIconOf(bundle.icon)} />
              <span className="min-w-0">
                <MetaLine.Label /> {bundle.values.join(' · ')}
              </span>
            </MetaLine>
          ))}
        </div>
      </ActivityRow.Body>
    </ActivityRow>
  );
  if (!action) return item;
  return (
    <div>
      {item}
      {/* 왼쪽 열 64 + 열 사이 14만큼 들여 글과 줄을 맞춘다 */}
      <div className="-mt-1.5 pb-4 pl-[78px]">{action}</div>
    </div>
  );
}
