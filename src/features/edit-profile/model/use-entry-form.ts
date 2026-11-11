'use client';

import { useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { toast } from '@dearby/design-system';
import {
  isChangeConflict,
  usernameFromUrl,
  useUpdateProfile,
  verifyErrorMessage,
  verifyNoun,
  type MyProfile,
  type ProfilePatch,
} from '@/entities/profile';
import { errorMessage } from '@/shared/api';
import { firebaseConfigured } from '@/shared/lib';
import type { VerifyRule } from '../lib/verify-rules';
import type { Entry } from './patch';

/** 인증 정보를 보낸 동안의 안내 문장 등 화면이 그릴 것 */
const CONFLICT =
  '다른 곳에서 연락처가 바뀌었어요. 최신 내용을 불러왔으니 다시 시도해 주세요';

/** 인증을 시작하는 쪽(연락처 묶음)이 준다: 메일 · 문자를 보내고 진행 상태를 남긴다. 시트가 닫혀도 이어서 남기도록 약속(promise)으로 받는다 */
export type VerifyStart = {
  rule: VerifyRule;
  start: (target: string) => Promise<void>;
  /** 코드 입력 · 보낸 상태에서 "다른 주소로 바꾸기"로 돌아왔을 때 입력 칸에 다시 채울 값 */
  initial?: string;
};

/**
 * 값 한 칸 시트(EntryForm)의 상태와 동작. 입력 · 공개 · 저장(프로필 고치기) · 지우기(확인 대화상자)와, verify가 있으면(이메일 · 전화)
 * 값이 저장된 값과 다를 때 저장 대신 인증(Firebase 메일 · 문자)을 시작하는 분기를 맡는다. 인증하는 값의 공개 여부는 서버가 비공개로 두므로
 * 이때는 공개 줄이 없고, Firebase 설정이 없으면(blocked) 바꾸기를 막는다. 화면(EntryForm)은 이 값을 그리고 입력만 넘긴다
 */
export function useEntryForm({
  saved: savedNow,
  editing,
  prefix,
  body,
  verify,
  onDone,
}: {
  saved: Entry;
  editing: boolean;
  prefix?: string;
  /** 이 항목만 바꾼 배열 본문. null이면 뺀다 */
  body: (next: Entry | null) => (latest: MyProfile) => ProfilePatch;
  verify?: VerifyStart;
  onDone: () => void;
}) {
  const [saved] = useState(savedNow);
  const [entry, setEntry] = useState<Entry>(
    verify?.initial ? { ...saved, value: verify.initial } : saved,
  );
  const [confirming, setConfirming] = useState(false);
  const [invalid, setInvalid] = useState<string | null>(null);
  const save = useUpdateProfile();
  const remove = useUpdateProfile();
  const start = useMutation({
    mutationFn: (target: string) => verify!.start(target),
  });

  const changed = entry.value !== saved.value || entry.public !== saved.public;
  const address = entry.value.trim();
  const verifying =
    verify !== undefined && verify.rule.differs(entry.value, saved.value);
  const blocked = verifying && !firebaseConfigured();
  const noun = verify ? verifyNoun(verify.rule.kind) : '';

  const setValue = (value: string) => {
    setInvalid(null);
    start.reset();
    setEntry({
      ...entry,
      value: prefix ? usernameFromUrl(value, prefix) : value,
    });
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    // 입력 칸이 하나라 바꾼 게 없어도 Enter가 폼을 보낸다
    if (editing && !changed) return;
    if (verifying) {
      if (blocked || start.isPending) return;
      const target = verify.rule.target(entry.value);
      if (target === null) return setInvalid(verify.rule.invalid);
      // mutate의 콜백은 시트가 닫히면 불리지 않는다: 시작은 약속으로 받아 끝까지 간다
      start.mutateAsync(target).catch(() => {});
      return;
    }
    save.mutate(body(entry), {
      onSuccess: onDone,
      onError: (error) => {
        // 이메일 · 전화가 다른 곳에서 인증으로 바뀐 뒤 옛 값을 보냈다(프로필은 다시 불러왔다). 이 시트의 값도 낡았으니 닫는다
        if (verify && isChangeConflict(error)) {
          toast(CONFLICT);
          onDone();
        }
      },
    });
  };

  const revert = () => {
    save.reset();
    start.reset();
    setInvalid(null);
    setEntry(saved);
  };

  const askRemove = () => {
    remove.reset();
    setConfirming(true);
  };
  const confirmRemove = () =>
    remove.mutate(body(null), {
      onSuccess: () => {
        setConfirming(false);
        onDone();
      },
    });

  const failure = (error: unknown, fallback: string) =>
    isChangeConflict(error) ? CONFLICT : errorMessage(error, fallback);

  return {
    entry,
    changed,
    address,
    verifying,
    blocked,
    /** 인증으로 바꾸는 동안의 안내(공개 줄 자리) */
    note: verifying
      ? saved.value
        ? verify.rule.noteChange
        : verify.rule.noteAdd
      : null,
    /** 인증을 시작하지 못한 이유(입력 형식 · Firebase · 서버) */
    verifyError: !verifying
      ? null
      : blocked
        ? `지금은 ${noun}를 바꿀 수 없어요`
        : (invalid ??
          (start.error
            ? verifyErrorMessage(verify.rule.kind, start.error)
            : null)),
    /** 저장하지 못한 이유 */
    saveError:
      save.error && (!editing || changed)
        ? failure(save.error, '저장하지 못했어요. 다시 시도해 주세요')
        : null,
    removeError: remove.error
      ? failure(remove.error, '지우지 못했어요. 다시 시도해 주세요')
      : undefined,
    busy: save.isPending || remove.isPending || start.isPending,
    removing: remove.isPending,
    confirming,
    setConfirming,
    setValue,
    setPublic: (isPublic: boolean) => setEntry({ ...entry, public: isPublic }),
    submit,
    revert,
    askRemove,
    confirmRemove,
  };
}
