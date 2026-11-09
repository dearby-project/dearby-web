'use client';

import { useState, type FormEvent } from 'react';
import { Button, Sheet, Text } from '@dearby/design-system';
import {
  HandleField,
  useHandleCheck,
  useUpdateProfile,
} from '@/entities/profile';
import { errorMessage } from '@/shared/api';
import { AdaptiveSheetContent } from '@/shared/ui';

/**
 * 핸들 바꾸기 시트(시안 ㉗-c2): 입력 + 형식 안내 한 줄 + 변경. 바꾸면 바로 저장하고(PATCH의 handle) 닫는다.
 * 옛 핸들은 바로 풀리고 옛 주소(/users/옛 핸들)는 이어지지 않는다.
 */
export function HandleSheet({
  open,
  onOpenChange,
  current,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  current: string;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <AdaptiveSheetContent title="핸들 바꾸기">
        {/* 닫으면 내용이 사라져 다시 열 때 지금 핸들부터 시작한다 */}
        <HandleForm current={current} onDone={() => onOpenChange(false)} />
      </AdaptiveSheetContent>
    </Sheet>
  );
}

function HandleForm({
  current,
  onDone,
}: {
  current: string;
  onDone: () => void;
}) {
  const [handle, setHandle] = useState(current);
  const check = useHandleCheck(handle);
  const update = useUpdateProfile();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    update.mutate({ handle }, { onSuccess: onDone });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4 pt-2">
      <HandleField
        id="change-handle"
        value={handle}
        onChange={setHandle}
        check={check}
      />
      {update.error && (
        <Text variant="caption" tone="destructive" role="alert">
          {errorMessage(update.error, '바꾸지 못했어요. 다시 시도해 주세요')}
        </Text>
      )}
      <Button
        type="submit"
        size="lg"
        block
        disabled={
          handle === current || check !== 'available' || update.isPending
        }
      >
        변경
      </Button>
    </form>
  );
}
