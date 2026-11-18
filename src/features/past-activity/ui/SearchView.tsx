'use client';

import { useState } from 'react';
import {
  Badge,
  Button,
  Field,
  FieldLabel,
  Icon,
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  ItemGroup,
  ListRow,
  Skeleton,
  Text,
} from '@dearby/design-system';
import {
  nowMinute,
  periodText,
  useActivitySearch,
  type ActivitySummary,
} from '@/entities/activity';
import {
  isPersonal,
  personalPeriod,
  requestStatusText,
  useMyActivityHistory,
  useMyPastRequests,
  type MyActivity,
  type PastActivityRequest,
} from '@/entities/participation';
import { KIND_NAMES } from '@/entities/program';
import { useDebounced, useNow } from '@/shared/lib';
import { LoadError } from '@/shared/ui';
import { attendStateOf } from '../model/attend';

/** 내 기록의 상태 배지 글(이미 남긴 활동 줄) */
const BADGE = {
  RECORDED: '참여함',
  WAITING: '확인 기다리는 중',
  DECLINED: '확인 안 됨',
  JOINED: '참여 중',
} as const;

/**
 * 첫 보기(계약 05 "지난 활동 추가"의 1단계): 활동 · 기수 이름으로 찾는다(모집이 끝난 활동과 시리즈의 지난 기수까지, GET /v1/activities?q=&includeEnded=true).
 * 줄마다 "참여했어요"(이미 남긴 활동은 상태 배지, 누르면 수료를 바꾸거나 거둔다), 맨 아래에 "목록에 없는 활동 추가". 검색어가 비면 내가 낸 등록 요청(대기 · 이어짐 · 반려)을 보인다
 */
export function SearchView({
  onAttend,
  onAdd,
  onEditRequest,
}: {
  onAttend: (activity: ActivitySummary, period?: string) => void;
  onAdd: (name: string) => void;
  onEditRequest: (request: PastActivityRequest) => void;
}) {
  const [query, setQuery] = useState('');
  const settled = useDebounced(query.trim(), 300);
  const search = useActivitySearch(settled, { includeEnded: true });
  const history = useMyActivityHistory();
  const requests = useMyPastRequests();
  const nowMin = nowMinute(useNow(60_000));
  const mineOf = new Map<string, MyActivity>(
    (history.data ?? []).flatMap((entry) =>
      isPersonal(entry) ? [] : [[entry.activityId, entry] as const],
    ),
  );
  const waiting =
    settled !== query.trim() || (settled !== '' && search.isPending);
  const found = search.data ?? [];
  const subtitleOf = (activity: ActivitySummary) =>
    [
      activity.program.host?.name ?? activity.program.name,
      KIND_NAMES[activity.program.kind],
      periodText(activity.period, nowMin),
    ]
      .filter(Boolean)
      .join(' · ');
  return (
    <div className="flex flex-col gap-4 pb-1 pt-2">
      <Field>
        <FieldLabel htmlFor="past-search">활동 찾기</FieldLabel>
        {/* 경계가 있는 채움 입력(디자인 시스템 InputGroup filled). type="search"는 브라우저가 다른 지우기 단추를 그려 쓰지 않는다 */}
        <InputGroup>
          <InputGroupAddon>
            <Icon name="search" />
          </InputGroupAddon>
          <InputGroupInput
            id="past-search"
            value={query}
            placeholder="활동 · 기수 이름"
            autoComplete="off"
            enterKeyHint="search"
            autoFocus
            onChange={(event) => setQuery(event.target.value)}
          />
        </InputGroup>
      </Field>
      {settled === '' ? (
        <>
          <Text as="p" variant="caption" tone="muted">
            Dearby를 쓰기 전에 참여한 활동도 활동 기록에 남길 수 있어요. 이미
            끝난 활동과 지난 기수도 찾아져요
          </Text>
          <RequestList requests={requests.data ?? []} onEdit={onEditRequest} />
        </>
      ) : waiting ? (
        <Skeleton className="h-[120px] w-full rounded-xl" />
      ) : search.isError ? (
        <LoadError
          message="활동을 찾지 못했어요"
          onRetry={() => void search.refetch()}
        />
      ) : found.length === 0 ? (
        <Text as="p" variant="body" tone="muted">
          찾는 활동이 없어요
        </Text>
      ) : (
        <ItemGroup aria-label="찾은 활동">
          {found.map((activity) => {
            const mine = mineOf.get(activity.id);
            const state = attendStateOf(mine);
            const period = periodText(activity.period, nowMin);
            return state === 'NONE' ? (
              <ListRow
                key={activity.id}
                title={activity.name}
                subtitle={subtitleOf(activity)}
                trailing={
                  <Button
                    type="button"
                    variant="mint"
                    size="sm"
                    onClick={() => onAttend(activity, period)}
                  >
                    참여했어요
                  </Button>
                }
              />
            ) : (
              <ListRow
                key={activity.id}
                title={activity.name}
                subtitle={subtitleOf(activity)}
                trailing={
                  <Badge variant="muted" size="sm">
                    {BADGE[state]}
                  </Badge>
                }
                onClick={() => onAttend(activity, period)}
              />
            );
          })}
        </ItemGroup>
      )}
      <ItemGroup>
        <ListRow
          add
          icon="addCircle"
          title="목록에 없는 활동 추가"
          subtitle="찾는 활동이 없으면 직접 적어요"
          onClick={() => onAdd(settled)}
        />
      </ItemGroup>
    </div>
  );
}

/** 내가 낸 등록 요청: 대기 · 이어짐 · 반려(사유). 대기 · 반려는 눌러 고치고, 이어진 것은 활동 기록으로 옮겨 갔다 */
function RequestList({
  requests,
  onEdit,
}: {
  requests: PastActivityRequest[];
  onEdit: (request: PastActivityRequest) => void;
}) {
  if (requests.length === 0) return null;
  return (
    <section className="flex flex-col gap-2">
      <Text as="h3" variant="rowTitle">
        내가 적은 활동
      </Text>
      <ItemGroup aria-label="내가 적은 활동">
        {requests.map((request) => {
          const subtitle = [
            requestStatusText(request.status),
            request.status === 'REJECTED' && request.reason,
            request.status === 'LINKED' && request.activity?.name,
            personalPeriod(request),
          ]
            .filter(Boolean)
            .join(' · ');
          return request.status === 'LINKED' ? (
            <ListRow
              key={request.id}
              title={request.name}
              subtitle={subtitle}
            />
          ) : (
            <ListRow
              key={request.id}
              title={request.name}
              subtitle={subtitle}
              onClick={() => onEdit(request)}
            />
          );
        })}
      </ItemGroup>
    </section>
  );
}
