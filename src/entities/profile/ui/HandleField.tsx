'use client';

import {
  Icon,
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  Text,
} from '@dearby/design-system';
import type { HandleCheck } from '../api/my-profile';
import { handleHintText } from '../lib/handle';

// 아래 안내를 빨강으로 바꾸는 결과와 그 문장(형식이 틀리면 형식 안내를 빨강으로: 그 문장은 그릴 때 코어에서 받는다)
const PROBLEM: Partial<Record<HandleCheck, string>> = {
  HANDLE_RESERVED: '쓸 수 없는 핸들이에요',
  HANDLE_TAKEN: '이미 쓰고 있는 핸들이에요',
  failed: '확인하지 못했어요. 잠시 뒤 다시 입력해 주세요',
};

/**
 * 핸들 입력(시안 ㉗-c2): @ 뒤에 입력하고, 쓸 수 있으면 칸 끝에 초록 체크, 형식이 틀렸거나 쓸 수 없으면 아래 안내가 빨강으로 바뀐다.
 * 핸들은 대소문자를 가리지 않아 입력을 소문자로 바꿔 둔다. 확인은 useHandleCheck가 하고 결과(check)를 받아 그린다.
 */
export function HandleField({
  id,
  value,
  onChange,
  check,
}: {
  id: string;
  value: string;
  onChange: (handle: string) => void;
  check: HandleCheck;
}) {
  const hint = handleHintText();
  const problem = check === 'HANDLE_INVALID' ? hint : PROBLEM[check];
  return (
    <div className="flex flex-col gap-1.5">
      <InputGroup>
        <InputGroupAddon>@</InputGroupAddon>
        <InputGroupInput
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value.toLowerCase())}
          maxLength={20}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          aria-invalid={problem !== undefined}
          aria-describedby={`${id}-note`}
        />
        {check === 'available' && (
          <InputGroupAddon align="inline-end" className="text-success">
            <Icon name="check" />
          </InputGroupAddon>
        )}
      </InputGroup>
      <Text
        id={`${id}-note`}
        variant="caption"
        tone={problem ? 'destructive' : 'muted'}
        className="px-1"
        aria-live="polite"
      >
        {problem ?? hint}
        {check === 'available' && (
          <span className="sr-only"> 쓸 수 있는 핸들이에요</span>
        )}
      </Text>
    </div>
  );
}
