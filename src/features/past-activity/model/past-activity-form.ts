'use client';

import { useState, type FormEvent } from 'react';
import { toast } from '@dearby/design-system';
import {
  useDeletePastRequest,
  useSavePastRequest,
  type PastActivityEditable,
  type PastActivityValues,
} from '@/entities/participation';
import { MODE_KINDS, type ProgramKind } from '@/entities/program';
import { ApiError, errorMessage } from '@/shared/api';
import {
  formatYearMonth,
  toYearMonth,
  withScheme,
  yearOptions,
  type YearMonth,
} from '@/shared/lib';

/** 고를 수 있는 종류: 프로그램 종류 다음에 이벤트 종류(이벤트에는 수료가 없다) */
export const PAST_KINDS: ProgramKind[] = [
  ...MODE_KINDS.PROGRAM,
  ...MODE_KINDS.EVENT,
];

export const isEventKind = (kind: ProgramKind) =>
  MODE_KINDS.EVENT.includes(kind);

/** 이름 · 조직 이름의 한 줄 길이(서버 규칙) */
export const NAME_MAX = 100;
const URL_MAX = 500;

/** 이번 달 `yyyy-MM`(시작은 이번 달까지만 적을 수 있다) */
const thisMonth = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
};

/** 실패 문장: 서버가 준 안내가 있으면 그것, 아는 코드는 우리 말로 */
function saveMessage(error: unknown) {
  if (error instanceof ApiError)
    switch (error.code) {
      case 'PAST_ACTIVITY_LINKED':
        return '이미 활동에 이어져 고칠 수 없어요';
      case 'PAST_ACTIVITY_NOT_FOUND':
        return '이 기록을 찾지 못했어요. 이미 지웠을 수 있어요';
    }
  return errorMessage(error, '저장하지 못했어요. 다시 시도해 주세요');
}

/**
 * "목록에 없는 활동 추가" 폼(계약 05 "지난 활동 추가", 서버 POST · PUT /v1/past-activity-requests): 이름 · 조직(검색해 고르기 또는 직접 적기) · 종류 ·
 * 기간(시작 · 끝 달, 끝을 비우면 진행 중) · 링크(선택) · 수료 여부. record를 주면 그 개인 기록을 고친다(PUT, 지우기도 있다).
 * 이벤트 종류에는 수료가 없어 감추고 false로 보낸다. 적자마자 개인 기록으로 활동 기록에 보인다
 */
export function usePastActivityForm({
  record,
  initialName = '',
  onSaved,
  onDeleted,
}: {
  /** 고칠 개인 기록(없으면 새로 적는다) */
  record?: PastActivityEditable;
  /** 새로 적을 때 이름 칸의 처음 글(찾던 검색어) */
  initialName?: string;
  onSaved: () => void;
  onDeleted: () => void;
}) {
  const personal = record;
  const [name, setName] = useState(personal?.name ?? initialName);
  const [orgText, setOrgText] = useState(
    personal?.organization?.name ?? personal?.organizationName ?? '',
  );
  // 목록에서 고른 조직의 id. 글을 고치면 직접 적은 이름이 된다
  const [orgId, setOrgId] = useState(personal?.organization?.id ?? null);
  const [kind, setKind] = useState<ProgramKind>(personal?.kind ?? 'STUDY');
  const [from, setFrom] = useState<YearMonth>(() =>
    toYearMonth(personal?.from ?? null),
  );
  const [to, setTo] = useState<YearMonth>(() =>
    toYearMonth(personal?.to ?? null),
  );
  const [url, setUrl] = useState(personal?.url ?? '');
  const [completed, setCompleted] = useState(personal?.completed ?? false);
  const [deleting, setDeleting] = useState(false);
  const save = useSavePastRequest();
  const remove = useDeletePastRequest();

  const fromValue = formatYearMonth(from);
  const toValue = formatYearMonth(to);
  const link = withScheme(url.trim());
  const values: PastActivityValues = {
    name: name.trim(),
    organizationId: orgId,
    organizationName: orgText.trim() || null,
    kind,
    from: fromValue ?? '',
    to: toValue,
    url: link || null,
    completed: !isEventKind(kind) && completed,
  };
  const future = fromValue !== null && fromValue > thisMonth();
  const backwards =
    fromValue !== null && toValue !== null && toValue < fromValue;
  const badLink =
    link !== '' && (!link.startsWith('https://') || link.length > URL_MAX);
  // 끝만 연도를 고르고 월을 안 고른 상태 · 시작을 안 고른 상태
  const invalid =
    values.name === '' ||
    (orgId === null && values.organizationName === null) ||
    fromValue === null ||
    future ||
    backwards ||
    badLink ||
    (to.year !== '' && toValue === null);
  const unsaved =
    !personal ||
    JSON.stringify(values) !==
      JSON.stringify({
        name: personal.name,
        organizationId: personal.organization?.id ?? null,
        organizationName:
          personal.organization?.name ?? personal.organizationName ?? null,
        kind: personal.kind,
        from: personal.from,
        to: personal.to,
        url: personal.url,
        completed: personal.completed,
      } satisfies PastActivityValues);

  return {
    name,
    setName,
    orgText,
    orgId,
    typeOrg: (text: string) => {
      setOrgText(text);
      setOrgId(null);
    },
    pickOrg: (organization: { id: string; name: string }) => {
      setOrgText(organization.name);
      setOrgId(organization.id);
    },
    kind,
    setKind,
    from,
    setFrom,
    to,
    setTo,
    url,
    setUrl,
    completed,
    setCompleted,
    years: yearOptions([from.year, to.year]),
    event: isEventKind(kind),
    future,
    backwards,
    badLink,
    invalid,
    unsaved,
    saving: save.isPending,
    saveError: save.error ? saveMessage(save.error) : undefined,
    submit: (event: FormEvent) => {
      event.preventDefault();
      if (invalid || save.isPending) return;
      save.mutate(
        { id: personal?.id, values },
        {
          onSuccess: () => {
            toast(personal ? '고쳤어요' : '활동 기록에 남겼어요');
            onSaved();
          },
        },
      );
    },
    deleting,
    setDeleting,
    openDelete: () => {
      remove.reset();
      setDeleting(true);
    },
    removing: remove.isPending,
    removeError: remove.error
      ? errorMessage(remove.error, '지우지 못했어요. 다시 시도해 주세요')
      : undefined,
    confirmDelete: () =>
      personal &&
      remove.mutate(personal.id, {
        onSuccess: () => {
          setDeleting(false);
          toast('지웠어요');
          onDeleted();
        },
      }),
  };
}

export type PastActivityForm = ReturnType<typeof usePastActivityForm>;
