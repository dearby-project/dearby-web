'use client';

import { useEffect, useRef } from 'react';
import { Button, Text } from '@dearby/design-system';
import type { PendingEmail } from '@/entities/profile';
import { waitLabel } from '@/entities/profile';
import { useEmailSent } from '../model/use-email-sent';

/**
 * 이메일 인증 링크를 보낸 뒤의 시트(연락처 시트의 둘째 단계). Firebase가 보낸 메일의 링크를 이 브라우저에서 열면 /verify-email이 인증을 마치고,
 * 이 시트는 연락처 묶음이 알아채 닫힌다. 다시 보내기(보낸 뒤 60초는 막는다)와 다른 주소로 바꾸기가 있다.
 * 단계가 바뀐 것을 화면 읽기에 알리려고 열릴 때 안내 글로 초점을 옮긴다
 */
export function EmailSent({
  pending,
  resend,
  onBack,
}: {
  pending: PendingEmail;
  resend: (email: string) => Promise<void>;
  onBack: (email: string) => void;
}) {
  const sent = useEmailSent({ pending, resend, onBack });
  const intro = useRef<HTMLDivElement>(null);
  useEffect(() => intro.current?.focus(), []);
  return (
    <>
      <div
        ref={intro}
        tabIndex={-1}
        className="flex flex-col gap-2 pt-2 outline-none"
      >
        <Text variant="body" className="break-all">
          {sent.email}로 인증 메일을 보냈어요
        </Text>
        <Text variant="caption" tone="muted">
          메일의 링크를 이 브라우저에서 열어 주세요. 인증이 끝나면 이 창이
          닫혀요. 다른 앱이나 기기에서 열면 주소를 다시 입력해야 해요
        </Text>
      </div>
      <p role="status" className="sr-only">
        {sent.notice}
      </p>
      {sent.notice && (
        <Text variant="caption" tone="muted" aria-hidden className="mt-3 px-1">
          {sent.notice}
        </Text>
      )}
      {sent.error && (
        <Text
          variant="caption"
          tone="destructive"
          role="alert"
          className="mt-3"
        >
          {sent.error}
        </Text>
      )}
      <div className="mt-3 flex flex-col">
        <Button
          type="button"
          variant="ghost"
          block
          disabled={sent.wait > 0 || sent.sending}
          onClick={sent.resend}
        >
          다시 보내기{sent.wait > 0 && ` (${waitLabel(sent.wait)})`}
        </Button>
        <Button type="button" variant="ghost" block onClick={sent.back}>
          다른 주소로 바꾸기
        </Button>
      </div>
    </>
  );
}
