'use client';

import { useState, type FormEvent } from 'react';
import {
  Button,
  InputGroup,
  InputGroupInput,
  Label,
  Text,
} from '@dearby/design-system';
import {
  HandleField,
  useCreateProfile,
  useHandleCheck,
} from '@/entities/profile';
import { errorMessage } from '@/shared/api';

/**
 * 프로필 만들기 폼: 처음 로그인 모달(CreateProfileModal) 안에 있다.
 * 핸들(입력하며 사용 가능 확인)과 이름만 받고 나머지는 프로필 수정에서 넣는다. 만들면 내 프로필 캐시가 채워지고 onCreated를 부른다.
 */
export function CreateProfileForm({ onCreated }: { onCreated: () => void }) {
  const [handle, setHandle] = useState('');
  const [name, setName] = useState('');
  const check = useHandleCheck(handle);
  const create = useCreateProfile();
  const ready = check === 'available' && name.trim() !== '';

  const submit = (event: FormEvent) => {
    event.preventDefault();
    create.mutate({ handle, name: name.trim() }, { onSuccess: onCreated });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-5 pt-2">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="create-handle" className="px-1">
          핸들
        </Label>
        <HandleField
          id="create-handle"
          value={handle}
          onChange={setHandle}
          check={check}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="create-name" className="px-1">
          이름 *
        </Label>
        <InputGroup>
          <InputGroupInput
            id="create-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={30}
            autoComplete="name"
            required
          />
        </InputGroup>
      </div>
      {create.error && (
        <Text variant="caption" tone="destructive" role="alert">
          {errorMessage(create.error, '만들지 못했어요. 다시 시도해 주세요')}
        </Text>
      )}
      <Button
        type="submit"
        size="lg"
        block
        disabled={!ready || create.isPending}
      >
        만들기
      </Button>
    </form>
  );
}
