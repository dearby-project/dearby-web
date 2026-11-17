'use client';

import { useState } from 'react';
import {
  ActivityRow,
  ItemMedia,
  MetaLine,
  StatusGlyph,
  Thumbnail,
  type Activity,
} from '@dearby/design-system';
import {
  personalOrganization,
  personalPeriod,
  requestStateText,
  type PersonalActivity,
} from '@/entities/participation';
import { DEFAULT_COLOR, KIND_NAMES, KindText } from '@/entities/program';
import { PastActivitySheet } from './PastActivitySheet';

const STATUS = {
  PARTICIPATING: 'participating',
  WAITING: 'waiting',
  ENDED: 'ended',
} as const;

/**
 * 개인 기록 한 행(목록에 없는 지난 활동의 본인 기록, 계약 05 "지난 활동 추가"): 활동이 없어 링크 없이, 활동 행과 같은 모양으로
 * 종류 · 첫 글자 썸네일 · 상태, 조직 줄 · 이름, "기간", "본인이 기록함"(수료면 "수료 · 본인이 기록함"), 요청 상태(운영자가 확인하기 전 · 반려와 사유).
 * 행을 누르면 고치기 · 지우기 시트
 */
export function PersonalRow({ entry }: { entry: PersonalActivity }) {
  const [editing, setEditing] = useState(false);
  const { personal } = entry;
  const organization = personalOrganization(personal);
  const a: Activity = {
    id: personal.id,
    kind: personal.kind as Activity['kind'],
    status: entry.status ? STATUS[entry.status] : undefined,
    thumb: {
      color: DEFAULT_COLOR,
      letter: (organization ?? personal.name).slice(0, 1),
    },
    host: {
      initial: (organization ?? personal.name).slice(0, 1),
      text: organization ?? KIND_NAMES[personal.kind],
    },
    title: personal.name,
    metas: [],
  };
  return (
    <>
      <ActivityRow a={a} selected={false} onSelect={() => setEditing(true)}>
        <ItemMedia variant="stack">
          <KindText kind={personal.kind} />
          <Thumbnail thumb={a.thumb} />
          {a.status && <StatusGlyph status={a.status} />}
        </ItemMedia>
        <ActivityRow.Body>
          <ActivityRow.Host />
          <ActivityRow.Title />
          <div className="mt-1 flex flex-col gap-[3px]">
            <MetaLine
              icon="calendar"
              label="기간"
              value={personalPeriod(personal)}
            />
            <MetaLine
              icon="check"
              label={personal.completed ? '수료' : '참여'}
              value="본인이 기록함"
            />
            <MetaLine
              icon="clock"
              label="요청"
              value={requestStateText(personal)}
            />
          </div>
        </ActivityRow.Body>
      </ActivityRow>
      <PastActivitySheet
        open={editing}
        onOpenChange={setEditing}
        record={personal}
      />
    </>
  );
}
