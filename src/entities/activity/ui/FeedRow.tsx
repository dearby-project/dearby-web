'use client';

import {
  ActivityRow,
  MetaLine,
  Svg,
  type Activity,
} from '@dearby/design-system';
import type { ActivityBundle } from '../model/types';
import { BUNDLE_ICON } from './icons';

/**
 * 모집 목록 행(시안 틀 ①의 "지원할 수 있는 활동" · "모집 예정인 활동"): 디자인 시스템 ActivityRow의 부품을 다시 조립해
 * 일정 · 장소 줄 아래에 구분 줄(캠퍼스 · 트랙)을 둔다. 구분 값은 줄이지 않고 그 줄 안에서 줄바꿈한다(시안 2026-11-04).
 */
export function FeedRow({
  row,
  bundles = [],
  selected,
  onSelect,
}: {
  row: Activity;
  bundles?: ActivityBundle[];
  selected?: boolean;
  onSelect?: (row: Activity) => void;
}) {
  return (
    <ActivityRow a={row} selected={selected} onSelect={onSelect}>
      <ActivityRow.Media />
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
              <Svg src={BUNDLE_ICON[bundle.kind]} />
              <span className="min-w-0">
                <MetaLine.Label /> {bundle.values.join(' · ')}
              </span>
            </MetaLine>
          ))}
        </div>
      </ActivityRow.Body>
    </ActivityRow>
  );
}
