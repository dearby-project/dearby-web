'use client';

import { useEffect, useState, type FormEvent } from 'react';
import {
  Button,
  Field,
  FieldGroup,
  FieldLabel,
  Input,
  Text,
  Textarea,
  toast,
} from '@dearby/design-system';
import { useMyProfile } from '@/entities/profile';
import { useSession } from '@/entities/session';
import { CONTENT_MAX, EMAIL_MAX, isEmailShape } from '../lib/validate';
import { inquiryErrorMessage, useSendInquiry } from '../model/send';

/**
 * 문의 폼: 답장 받을 이메일 · 내용 · 보내기. 로그인했고 프로필에 이메일 연락처가 있으면 이메일을 미리 채운다
 * (프로필이 늦게 와도 사용자가 이메일 칸을 건드리기 전까지는 따라 채워진다). 미리 검사는 빈 칸과 이메일 모양뿐이고
 * 나머지는 서버의 400 문장을 그대로 보인다. 실패하면 입력을 지우지 않는다. 입력이 있는지는 onUnsavedChange로 알린다
 */
export function InquiryForm({
  onUnsavedChange,
  onSent,
}: {
  onUnsavedChange: (unsaved: boolean) => void;
  onSent: () => void;
}) {
  const signedIn = useSession((state) => state.status === 'signedIn');
  const { data: profile } = useMyProfile({ enabled: signedIn });
  const prefill =
    profile?.contacts.find((contact) => contact.type === 'email')?.value ?? '';
  // null이면 사용자가 아직 이메일 칸을 건드리지 않아 미리 채운 값을 보인다
  const [typed, setTyped] = useState<string | null>(null);
  const [content, setContent] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  // 열 때 이미 채워져 있으면 내용 칸에서 시작한다
  const [startAtContent] = useState(prefill !== '');
  const send = useSendInquiry();

  const email = typed ?? prefill;
  const unsaved = content.trim() !== '' || email.trim() !== prefill;
  useEffect(() => onUnsavedChange(unsaved), [unsaved, onUnsavedChange]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (send.isPending) return;
    const trimmed = email.trim();
    if (!isEmailShape(trimmed)) {
      setProblem('답장 받을 이메일 주소를 확인해 주세요');
      return;
    }
    setProblem(null);
    send.mutate(
      { email: trimmed, content: content.trim() },
      {
        onSuccess: () => {
          onSent();
          toast('문의를 보냈어요. 이메일로 답변드릴게요');
        },
      },
    );
  };

  const error =
    problem ?? (send.error ? inquiryErrorMessage(send.error) : null);
  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4 pt-2">
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="inquiry-email">답장 받을 이메일</FieldLabel>
          <Input
            id="inquiry-email"
            type="email"
            value={email}
            onChange={(event) => {
              setTyped(event.target.value);
              setProblem(null);
            }}
            maxLength={EMAIL_MAX}
            autoComplete="email"
            autoFocus={!startAtContent}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="inquiry-content">내용</FieldLabel>
          <Textarea
            id="inquiry-content"
            value={content}
            onChange={(event) => setContent(event.target.value)}
            maxLength={CONTENT_MAX}
            rows={5}
            autoFocus={startAtContent}
          />
        </Field>
      </FieldGroup>
      {error && (
        <Text variant="caption" tone="destructive" role="alert">
          {error}
        </Text>
      )}
      <Button
        type="submit"
        size="lg"
        block
        disabled={!email.trim() || !content.trim() || send.isPending}
      >
        보내기
      </Button>
    </form>
  );
}
