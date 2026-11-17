'use client';

import {
  Button,
  Field,
  FieldDescription,
  FieldLabel,
  Input,
} from '@dearby/design-system';
import { useOrganizationSearch } from '@/entities/organization';
import { useDebounced } from '@/shared/lib';
import { NAME_MAX } from '../model/past-activity-form';

/** 보여 줄 후보 수(더 찾으려면 글을 더 적는다) */
const SHOWN = 4;

/**
 * 조직(주최) 칸: 글을 적으면 아래에 확인된 조직 후보가 뜨고, 후보를 고르면 그 조직으로(id와 이름), 고르지 않으면 적은 글 그대로 저장한다
 * (서버 organizationId · organizationName). 고른 뒤 글을 고치면 직접 적은 이름이 된다
 */
export function OrganizationField({
  id,
  text,
  pickedId,
  onType,
  onPick,
}: {
  id: string;
  text: string;
  pickedId: string | null;
  onType: (text: string) => void;
  onPick: (organization: { id: string; name: string }) => void;
}) {
  const query = useDebounced(pickedId ? '' : text.trim(), 300);
  const search = useOrganizationSearch(query);
  const items = (search.data?.pages[0]?.items ?? []).slice(0, SHOWN);
  return (
    <div className="flex flex-col gap-2">
      <Field>
        <FieldLabel htmlFor={id}>조직(주최)</FieldLabel>
        <Input
          id={id}
          value={text}
          onChange={(event) => onType(event.target.value)}
          maxLength={NAME_MAX}
          placeholder="예: 코드잇"
          required
          autoComplete="off"
        />
        <FieldDescription className="px-4">
          {pickedId
            ? '확인된 조직이에요'
            : '후보를 고르거나, 없으면 적은 이름 그대로 저장해요'}
        </FieldDescription>
      </Field>
      {pickedId === null && items.length > 0 && (
        <div
          role="group"
          aria-label="조직 후보"
          className="flex flex-wrap gap-2 px-4 pb-2"
        >
          {items.map((item) => (
            <Button
              key={item.id}
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onPick({ id: item.id, name: item.name })}
            >
              {item.name}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
