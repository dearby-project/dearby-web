'use client';

import { useEffect, useRef } from 'react';
import {
  Button,
  FieldGroup,
  FieldLabel,
  Input,
  Text,
} from '@dearby/design-system';
import { phoneDisplay, waitLabel } from '@/entities/profile';
import { usePhoneCode } from '../model/use-phone-code';
import type { PhoneSent } from '../model/use-contact-verification';
import { RecaptchaNotice } from './RecaptchaNotice';
import { Row } from './rows';

/**
 * 문자 코드 입력(연락처 시트의 둘째 단계). 문자로 받은 숫자 6자리를 넣고 확인하면 인증이 끝나고 바뀐 프로필로 시트가 닫힌다.
 * 코드가 틀리면 입력을 비우고, 끝난 코드는 확인을 막고 다시 받기로 이끈다. 서버가 일시 장애면 "다시 시도"로 같은 인증을 다시 보낸다.
 * 다시 받기는 보낸 뒤 60초는 막는다. 상태와 동작은 model/use-phone-code.ts에 있다
 */
export function PhoneCode(props: {
  sent: PhoneSent;
  resend: (phone: string) => Promise<PhoneSent>;
  onBack: () => void;
  onVerified: () => void;
}) {
  const form = usePhoneCode(props);
  const input = useRef<HTMLInputElement>(null);
  const { focusSignal } = form;
  useEffect(() => {
    if (focusSignal > 0) input.current?.focus();
  }, [focusSignal]);
  return (
    <>
      <form onSubmit={form.confirm} className="flex flex-col gap-4 pt-2">
        <Text id="phone-code-intro" variant="body" tone="muted">
          {phoneDisplay(form.phone)}로 보낸 6자리 코드를 입력해 주세요
        </Text>
        <FieldGroup>
          <Row>
            <FieldLabel htmlFor="phone-code">인증 코드</FieldLabel>
            <Input
              id="phone-code"
              ref={input}
              value={form.code}
              onChange={({ target }) => form.setCode(target.value)}
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="000000"
              aria-invalid={form.error !== null}
              aria-describedby={
                form.error
                  ? 'phone-code-intro phone-code-error'
                  : 'phone-code-intro'
              }
              autoFocus
            />
          </Row>
        </FieldGroup>
        {form.error && (
          <Text
            id="phone-code-error"
            variant="caption"
            tone="destructive"
            role="alert"
          >
            {form.error}
          </Text>
        )}
        <Button
          type="submit"
          size="lg"
          block
          disabled={
            form.working ||
            form.dead ||
            (!form.canRetry && form.code.length !== 6)
          }
        >
          {form.canRetry ? '다시 시도' : '확인'}
        </Button>
      </form>
      <div className="mt-3 flex flex-col">
        <Button
          type="button"
          variant="ghost"
          block
          disabled={form.wait > 0 || form.working}
          onClick={() => void form.again()}
        >
          다시 받기{form.wait > 0 && ` (${waitLabel(form.wait)})`}
        </Button>
        <Button type="button" variant="ghost" block onClick={form.back}>
          다른 번호로 바꾸기
        </Button>
      </div>
      <div className="mt-3">
        <RecaptchaNotice />
      </div>
    </>
  );
}
