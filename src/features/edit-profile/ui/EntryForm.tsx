'use client';

import type { ComponentProps } from 'react';
import {
  Button,
  FieldGroup,
  FieldLabel,
  Input,
  ItemGroup,
  Text,
} from '@dearby/design-system';
import type { MyProfile, ProfilePatch } from '@/entities/profile';
import { ChangeActions, ConfirmDialog } from '@/shared/ui';
import type { Entry } from '../model/patch';
import { useEntryForm, type VerifyStart } from '../model/use-entry-form';
import { RecaptchaNotice } from './RecaptchaNotice';
import { PublicRow, Row } from './rows';

/**
 * 값 한 칸을 넣는 시트 내용(SNS · 연락처 시트가 함께 쓴다, #61 · #69): 값 · "공개" 줄. 추가는 값이 있을 때 누를 수 있는 추가 하나,
 * 고치기는 아래 줄 왼쪽의 휴지통(확인 대화상자로 한 번 묻는다, #69)과 바꾼 게 있을 때만 변경 되돌리기 · 적용하기(#65). 저장은 body가 만든 배열 하나만 보내고 바로 된다.
 * 주소 앞부분(prefix)이 있는 칸에 그 서비스의 프로필 주소를 통째로 붙여 넣으면 사용자 이름만 남긴다.
 * verify를 주면(이메일 · 전화) 값이 저장된 값과 다를 때 저장 대신 인증을 시작한다(공개 줄은 인증한 값이 늘 비공개로 시작해 없다).
 * 상태와 동작은 model/use-entry-form.ts에 있고 이 화면은 그리기와 입력 전달만 한다
 */
export function EntryForm({
  id,
  label,
  prefix,
  hidePrefix,
  saved,
  editing,
  body,
  input,
  back,
  verify,
  onDone,
}: {
  id: string;
  label: string;
  prefix?: string;
  /** 앞부분을 칸 앞에 그리지 않는다(붙여 넣기 정리 기준으로만 쓴다. LINE) */
  hidePrefix?: boolean;
  /** 저장된 값(고치기의 되돌리기 기준). 추가면 빈 값이다. 연 때의 값으로 고정한다 */
  saved: Entry;
  editing: boolean;
  /** 이 항목만 바꾼 배열 본문. null이면 뺀다 */
  body: (next: Entry | null) => (latest: MyProfile) => ProfilePatch;
  /** 입력 칸의 종류 · 자동 완성 · 안내 글자 */
  input: Omit<ComponentProps<typeof Input>, 'id' | 'value' | 'onChange'>;
  /** 추가에서 종류 고르기로 돌아가는 버튼 */
  back?: { label: string; onClick: () => void };
  /** 이메일 · 전화: 인증을 시작하는 방법 */
  verify?: VerifyStart;
  onDone: () => void;
}) {
  const form = useEntryForm({ saved, editing, prefix, body, verify, onDone });
  const { entry } = form;
  const noteId = `${id}-note`;
  const errorText = form.verifyError ?? form.saveError;

  return (
    <>
      <form onSubmit={form.submit} className="flex flex-col gap-4 pt-2">
        <FieldGroup>
          <Row>
            <FieldLabel htmlFor={id}>{label}</FieldLabel>
            <div className="flex min-w-0 items-baseline">
              {prefix && !hidePrefix && (
                <Text variant="bodyLarge" tone="muted" className="shrink-0">
                  {prefix}
                </Text>
              )}
              <Input
                id={id}
                value={entry.value}
                onChange={({ target }) => form.setValue(target.value)}
                autoFocus
                aria-describedby={form.note ? noteId : undefined}
                {...input}
                disabled={form.blocked}
              />
            </div>
          </Row>
        </FieldGroup>
        {form.note ? (
          <Text id={noteId} variant="caption" tone="muted" className="px-1">
            {form.note}
          </Text>
        ) : (
          <ItemGroup>
            <PublicRow
              label={label}
              checked={entry.public}
              onChange={form.setPublic}
            />
          </ItemGroup>
        )}
        {errorText && (
          <Text variant="caption" tone="destructive" role="alert">
            {errorText}
          </Text>
        )}
        {verify?.rule.kind === 'phone' && form.verifying && <RecaptchaNotice />}
        {!editing ? (
          <Button
            type="submit"
            size="lg"
            block
            disabled={!form.address || form.busy || form.blocked}
          >
            {verify ? verify.rule.cta : '추가'}
          </Button>
        ) : (
          <ChangeActions
            changed={form.changed}
            pending={form.busy}
            invalid={!form.address || form.blocked}
            submitLabel={form.verifying ? verify?.rule.cta : undefined}
            onRevert={form.revert}
            remove={{ label: `${label} 지우기`, onClick: form.askRemove }}
          />
        )}
      </form>
      {back && (
        <Button
          type="button"
          variant="ghost"
          block
          className="mt-3"
          onClick={back.onClick}
        >
          {back.label}
        </Button>
      )}
      {editing && (
        <ConfirmDialog
          open={form.confirming}
          onOpenChange={form.setConfirming}
          title={`${label} 지우기`}
          message="프로필에서 빠져요. 다시 넣을 수 있어요"
          action="지우기"
          variant="destructive-fill"
          pending={form.removing}
          error={form.removeError}
          onConfirm={form.confirmRemove}
        />
      )}
    </>
  );
}
