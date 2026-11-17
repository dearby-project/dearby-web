'use client';

import {
  Button,
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  Input,
  ItemGroup,
  ListRow,
  Switch,
  Text,
} from '@dearby/design-system';
import { KIND_NAMES, type ProgramKind } from '@/entities/program';
import {
  ChangeActions,
  ConfirmDialog,
  NativeSelect,
  YearMonthSelect,
} from '@/shared/ui';
import {
  NAME_MAX,
  PAST_KINDS,
  type PastActivityForm,
} from '../model/past-activity-form';
import { OrganizationField } from './OrganizationField';

/**
 * "목록에 없는 활동 추가" 폼 본문(시안 시트의 폼 보기): 이름 · 조직 · 종류 · 기간 · 링크 · 수료. 만들기는 "추가" 하나,
 * 고치기(record)는 아래 줄 왼쪽 휴지통과 바꾼 게 있을 때만 변경 되돌리기 · 적용하기(프로젝트 시트와 같다)
 */
export function PastActivityFormView({
  form,
  editing,
  onRevert,
}: {
  form: PastActivityForm;
  editing: boolean;
  onRevert: () => void;
}) {
  return (
    <>
      <form onSubmit={form.submit} className="flex flex-col gap-6 pb-1 pt-2">
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="past-name">활동 이름</FieldLabel>
            <Input
              id="past-name"
              value={form.name}
              onChange={(event) => form.setName(event.target.value)}
              maxLength={NAME_MAX}
              placeholder="예: 코드잇 해커톤 2024"
              required
              autoComplete="off"
            />
          </Field>
          <OrganizationField
            id="past-org"
            text={form.orgText}
            pickedId={form.orgId}
            onType={form.typeOrg}
            onPick={form.pickOrg}
          />
          <Field orientation="horizontal">
            <FieldLabel htmlFor="past-kind">종류</FieldLabel>
            <NativeSelect
              id="past-kind"
              value={form.kind}
              onChange={(event) =>
                form.setKind(event.target.value as ProgramKind)
              }
            >
              {PAST_KINDS.map((kind) => (
                <option key={kind} value={kind}>
                  {KIND_NAMES[kind]}
                </option>
              ))}
            </NativeSelect>
          </Field>
        </FieldGroup>

        {/* fieldset은 기본 최소 폭이 내용 폭이라 긴 줄이 시트 밖으로 넘친다 */}
        <FieldSet className="min-w-0">
          <FieldLegend>기간</FieldLegend>
          <FieldGroup>
            <Field orientation="horizontal">
              <FieldLabel htmlFor="past-from">시작</FieldLabel>
              <YearMonthSelect
                id="past-from"
                label="시작"
                value={form.from}
                onChange={form.setFrom}
                years={form.years}
                empty="연도"
                required
              />
            </Field>
            <Field orientation="horizontal">
              <FieldLabel htmlFor="past-to">끝</FieldLabel>
              <YearMonthSelect
                id="past-to"
                label="끝"
                value={form.to}
                onChange={form.setTo}
                years={form.years}
                empty="진행 중"
              />
            </Field>
          </FieldGroup>
          <FieldError className="px-4">
            {form.future
              ? '시작은 이번 달까지만 고를 수 있어요'
              : form.backwards
                ? '끝은 시작과 같은 달이거나 그 뒤여야 해요'
                : undefined}
          </FieldError>
        </FieldSet>

        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="past-url">링크</FieldLabel>
            <Input
              id="past-url"
              type="url"
              inputMode="url"
              value={form.url}
              onChange={(event) => form.setUrl(event.target.value)}
              placeholder="선택 · https://"
              autoComplete="off"
              aria-invalid={form.badLink || undefined}
            />
            <FieldError className="px-4">
              {form.badLink
                ? 'https로 시작하는 링크만 넣을 수 있어요'
                : undefined}
            </FieldError>
          </Field>
        </FieldGroup>

        {!form.event && (
          <ItemGroup>
            <ListRow
              icon="check"
              title="수료했어요"
              trailing={
                <Switch
                  aria-label="수료했어요"
                  checked={form.completed}
                  onCheckedChange={form.setCompleted}
                />
              }
            />
          </ItemGroup>
        )}

        <div className="flex flex-col gap-2">
          <Text as="p" variant="caption" tone="muted">
            적자마자 내 활동 기록에 &quot;본인이 기록함&quot;으로 보여요.
            운영자가 확인해 활동에 이으면 그 활동의 참가 기록으로 바뀌어요
          </Text>
          {form.saveError && (
            <Text variant="caption" tone="destructive" role="alert">
              {form.saveError}
            </Text>
          )}
          {editing ? (
            <ChangeActions
              changed={form.unsaved}
              pending={form.saving || form.removing}
              invalid={form.invalid}
              onRevert={onRevert}
              remove={{ label: '개인 기록 지우기', onClick: form.openDelete }}
            />
          ) : (
            <Button
              type="submit"
              size="lg"
              block
              disabled={form.invalid || form.saving}
              aria-busy={form.saving || undefined}
            >
              추가
            </Button>
          )}
        </div>
      </form>
      {editing && (
        <ConfirmDialog
          open={form.deleting}
          onOpenChange={form.setDeleting}
          title="개인 기록 지우기"
          message="지운 기록은 되돌릴 수 없어요"
          action="지우기"
          variant="destructive-fill"
          pending={form.removing}
          error={form.removeError}
          onConfirm={form.confirmDelete}
        />
      )}
    </>
  );
}
