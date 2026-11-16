'use client';

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import {
  Button,
  Field,
  FieldContent,
  FieldGroup,
  FieldLabel,
  Input,
  Text,
} from '@dearby/design-system';
import { LoginModal, openLogin } from '@/features/auth';
import { StatusText } from '@/shared/ui';
import { useVerifyEmail } from '../model/use-verify-email';

/** 한 단계의 제목 · 설명 · 단추 한 묶음. 결과가 나오면 제목으로 초점을 옮겨 화면 읽기에 알린다 */
function Step({ title, children }: { title: string; children?: ReactNode }) {
  const heading = useRef<HTMLDivElement>(null);
  useEffect(() => heading.current?.focus(), []);
  return (
    <>
      <div ref={heading} tabIndex={-1} className="outline-none">
        <Text as="h1" variant="title">
          {title}
        </Text>
      </div>
      {children && <div className="flex w-full flex-col gap-3">{children}</div>}
    </>
  );
}

/**
 * 이메일 인증 링크 페이지의 화면(잎 클라이언트 컴포넌트). 단계와 동작은 model/use-verify-email.ts에 있고 여기는 그리기와 입력 전달만 한다.
 * 이동 링크는 문서를 새로 연다(<a href>): 이 문서의 Referrer-Policy가 탭에 남지 않게
 */
export function VerifyEmailFlow({
  organizationId,
}: {
  /** 있으면 소속 인증 링크(/verify-email/affiliation/{조직 id}) */
  organizationId?: string;
}) {
  const flow = useVerifyEmail(organizationId);
  return (
    <>
      <FlowStep flow={flow} />
      {/* 로그인 시트는 늘 그려 둔다: 로그인하면 단계가 바뀌어도 시트가 스스로 닫히며 초점을 돌려주게 */}
      <LoginModal />
    </>
  );
}

/* oxlint-disable nextjs/no-html-link-for-pages -- 위 주석대로 이동 링크는 일부러 <a href>로 문서를 새로 연다 */
function FlowStep({ flow }: { flow: ReturnType<typeof useVerifyEmail> }) {
  const [address, setAddress] = useState('');
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (address.trim()) flow.submitAddress(address);
  };

  // 돌아갈 곳: 프로필 인증은 프로필 수정, 소속 인증은 설정 › 소속
  const back = flow.affiliation
    ? { href: '/settings/affiliations', label: '소속 설정으로' }
    : { href: '/profile/edit', label: '프로필 수정으로' };
  switch (flow.kind) {
    case 'checking':
    case 'working':
      return (
        <StatusText>
          {flow.kind === 'working' ? '인증하는 중이에요' : '확인하는 중이에요'}
        </StatusText>
      );
    case 'invalid':
      return (
        <Step title="링크가 올바르지 않아요">
          <Text variant="body" tone="muted">
            메일에 있는 링크를 그대로 열어 주세요
          </Text>
          <Button asChild size="lg" block variant="mint">
            <a href={back.href}>{back.label}</a>
          </Button>
        </Step>
      );
    case 'login':
      return (
        <Step title="로그인이 필요해요">
          <Text variant="body" tone="muted">
            Dearby에 로그인하면 이어서 인증해요
          </Text>
          <Button size="lg" block onClick={() => openLogin(flow.path)}>
            로그인
          </Button>
        </Step>
      );
    case 'noprofile':
      return (
        <Step title="프로필이 없어요">
          <Text variant="body" tone="muted">
            프로필을 만든 뒤 메일의 링크를 다시 열어 주세요
          </Text>
          <Button asChild size="lg" block variant="mint">
            <a href="/profile">프로필 만들기</a>
          </Button>
        </Step>
      );
    case 'ask':
      return (
        <Step title={flow.affiliation ? '소속 인증' : '이메일 인증'}>
          <form onSubmit={submit} className="flex flex-col gap-3 text-left">
            <Text variant="body" tone="muted" className="text-center">
              {flow.affiliation
                ? '메일을 받은 기관 주소를 입력해 주세요. 주소는 저장하지 않고 도메인만 남아요'
                : '메일을 받은 주소를 입력해 주세요. 인증하면 내 프로필의 이메일이 그 주소로 바뀌어요'}
            </Text>
            <FieldGroup>
              <Field className="flex-row items-center gap-3">
                <FieldContent className="min-w-0 gap-0.5">
                  <FieldLabel htmlFor="verify-email-address">이메일</FieldLabel>
                  <Input
                    id="verify-email-address"
                    type="email"
                    autoComplete="email"
                    value={address}
                    onChange={({ target }) => setAddress(target.value)}
                    aria-invalid={flow.error}
                    aria-describedby={
                      flow.message ? 'verify-email-note' : undefined
                    }
                  />
                </FieldContent>
              </Field>
            </FieldGroup>
            {flow.message && (
              <Text
                id="verify-email-note"
                variant="caption"
                tone={flow.error ? 'destructive' : 'muted'}
                role={flow.error ? 'alert' : undefined}
              >
                {flow.message}
              </Text>
            )}
            <Button type="submit" size="lg" block disabled={!address.trim()}>
              인증하기
            </Button>
          </form>
        </Step>
      );
    case 'done':
      if (flow.affiliation)
        return (
          <Step title="소속을 인증했어요">
            <Text variant="body" tone="muted" className="break-all">
              {flow.email
                ? `${flow.email} 주소로 소속을 인증했어요. 1년 뒤에 다시 인증해요`
                : '소속을 인증했어요. 1년 뒤에 다시 인증해요'}
            </Text>
            <Button asChild size="lg" block variant="mint">
              <a href="/settings/affiliations">내 소속 보기</a>
            </Button>
          </Step>
        );
      return (
        <Step title="인증했어요">
          <Text variant="body" tone="muted" className="break-all">
            {flow.email
              ? `${flow.email} 주소를 인증했어요. 인증한 주소는 비공개로 시작해요`
              : '이메일을 인증했어요'}
          </Text>
          <Button asChild size="lg" block variant="mint">
            <a href="/profile">내 프로필 보기</a>
          </Button>
        </Step>
      );
    case 'failed':
      return (
        <Step title="인증하지 못했어요">
          <Text variant="body" tone="muted">
            {flow.message}
          </Text>
          {flow.retry && (
            <Button size="lg" block onClick={flow.retry}>
              다시 시도
            </Button>
          )}
          <Button
            asChild
            size="lg"
            block
            variant={flow.retry ? 'ghost' : 'mint'}
          >
            <a href={back.href}>{back.label}</a>
          </Button>
        </Step>
      );
  }
}
