'use client';

import { useState } from 'react';
import { Sheet } from '@dearby/design-system';
import type { ActivitySummary } from '@/entities/activity';
import {
  useMyActivityHistory,
  isPersonal,
  type PastActivityEditable,
} from '@/entities/participation';
import { AdaptiveSheetContent } from '@/shared/ui';
import { usePastActivityForm } from '../model/past-activity-form';
import { AttendView } from './AttendView';
import { PastActivityFormView } from './PastActivityFormView';
import { SearchView } from './SearchView';

/**
 * 지난 활동 추가 시트(계약 05 "지난 활동 추가"): 찾기 → "참여했어요"(수료 여부) 또는 "목록에 없는 활동 추가" 폼. 좁으면 바텀시트, 넓으면 대화상자.
 * record를 주면 그 개인 기록을 바로 고치는 폼이다(고치기 · 지우기)
 */
export function PastActivitySheet({
  open,
  onOpenChange,
  record,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  record?: PastActivityEditable;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      {/* 닫히면 내용이 사라져 다시 열 때 처음(찾기)부터 시작한다 */}
      {open && <Body record={record} onClose={() => onOpenChange(false)} />}
    </Sheet>
  );
}

type View =
  | { type: 'search' }
  | { type: 'attend'; activity: ActivitySummary; period?: string }
  | { type: 'form'; record?: PastActivityEditable; name: string };

function Body({
  record,
  onClose,
}: {
  record?: PastActivityEditable;
  onClose: () => void;
}) {
  const [view, setView] = useState<View>(
    record ? { type: 'form', record, name: '' } : { type: 'search' },
  );
  const back = () => setView({ type: 'search' });
  const title =
    view.type === 'attend'
      ? '참여했어요'
      : view.type === 'form'
        ? view.record
          ? '개인 기록 수정'
          : '목록에 없는 활동 추가'
        : '지난 활동 추가';
  return (
    <AdaptiveSheetContent
      title={title}
      size="large"
      back={view.type === 'search' || record ? undefined : back}
    >
      {view.type === 'search' ? (
        <SearchView
          onAttend={(activity, period) =>
            setView({ type: 'attend', activity, period })
          }
          onAdd={(name) => setView({ type: 'form', name })}
          onEditRequest={(request) =>
            setView({ type: 'form', record: request, name: '' })
          }
        />
      ) : view.type === 'attend' ? (
        <AttendBody
          activity={view.activity}
          period={view.period}
          onDone={onClose}
        />
      ) : (
        <FormBody
          // 대상마다 새 폼으로 그린다(앞 기록의 입력으로 저장하지 않게)
          key={view.record?.id ?? 'new'}
          record={view.record}
          name={view.name}
          onDone={onClose}
        />
      )}
    </AdaptiveSheetContent>
  );
}

function AttendBody({
  activity,
  period,
  onDone,
}: {
  activity: ActivitySummary;
  period?: string;
  onDone: () => void;
}) {
  const history = useMyActivityHistory();
  const mine = (history.data ?? []).find(
    (entry) => !isPersonal(entry) && entry.activityId === activity.id,
  );
  return (
    <AttendView
      activity={activity}
      mine={mine && !isPersonal(mine) ? mine : undefined}
      period={period}
      onDone={onDone}
    />
  );
}

function FormBody({
  record,
  name,
  onDone,
}: {
  record?: PastActivityEditable;
  name: string;
  onDone: () => void;
}) {
  // 되돌리기는 폼을 저장된 값으로 새로 그린다
  const [revision, setRevision] = useState(0);
  return (
    <FormInner
      key={revision}
      record={record}
      name={name}
      onDone={onDone}
      onRevert={() => setRevision((current) => current + 1)}
    />
  );
}

function FormInner({
  record,
  name,
  onDone,
  onRevert,
}: {
  record?: PastActivityEditable;
  name: string;
  onDone: () => void;
  onRevert: () => void;
}) {
  const form = usePastActivityForm({
    record,
    initialName: name,
    onSaved: onDone,
    onDeleted: onDone,
  });
  return (
    <PastActivityFormView
      form={form}
      editing={record !== undefined}
      onRevert={onRevert}
    />
  );
}
