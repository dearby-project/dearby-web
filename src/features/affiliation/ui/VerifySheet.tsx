'use client';

import { useEffect, useState } from 'react';
import {
  Button,
  Field,
  FieldGroup,
  FieldLabel,
  Input,
  Sheet,
  Text,
} from '@dearby/design-system';
import {
  savePendingAffiliation,
  useMyAffiliations,
} from '@/entities/affiliation';
import type { OrganizationSearchItem } from '@/entities/organization';
import { verifyErrorMessage } from '@/entities/profile';
import { useSession } from '@/entities/session';
import { firebaseConfigured, sendEmailLink, useNow } from '@/shared/lib';
import { AdaptiveSheetContent } from '@/shared/ui';
import { OrganizationSearch } from './OrganizationSearch';

/** 다시 보내기 간격(프로필 이메일 인증과 같다) */
const RESEND_MS = 60_000;

type Step =
  | { kind: 'pick' }
  | { kind: 'email'; organization: OrganizationSearchItem }
  | {
      kind: 'sent';
      organization: OrganizationSearchItem;
      email: string;
      at: number;
    };

/**
 * 소속 인증 시트(서버 #264, 계약 02 "소속"): 조직 고르기 → 기관 메일 주소 → 인증 메일 보냄.
 * 메일은 프로필 이메일 인증과 같은 Firebase 이메일 링크이고 링크는 /verify-affiliation?organizationId=…로 돌아온다(iOS · Android와 같은 주소).
 * 보낸 뒤에는 내 소속을 몇 초마다 다시 받아, 그 조직이 인증되면(다른 탭 · 기기에서 링크를 열면) 스스로 닫힌다
 */
export function VerifySheet({
  open,
  onOpenChange,
  onDone,
  organization,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDone: (name: string) => void;
  /** 다시 인증하기: 이 조직의 메일 단계로 바로 연다 */
  organization?: OrganizationSearchItem | null;
}) {
  const [step, setStep] = useState<Step>({ kind: 'pick' });
  // 다시 인증할 조직이 바뀌면 그 조직의 메일 단계에서 시작한다
  const [opened, setOpened] = useState<string | null>(null);
  const key = open ? (organization?.id ?? 'pick') : null;
  if (key !== opened) {
    setOpened(key);
    if (open && step.kind !== 'sent')
      setStep(
        organization ? { kind: 'email', organization } : { kind: 'pick' },
      );
  }
  const title =
    step.kind === 'pick'
      ? '소속 인증'
      : step.kind === 'email'
        ? step.organization.name
        : '메일을 보냈어요';
  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next && step.kind !== 'sent') setStep({ kind: 'pick' });
      }}
    >
      <AdaptiveSheetContent
        title={title}
        size="large"
        back={
          step.kind === 'email' ? () => setStep({ kind: 'pick' }) : undefined
        }
      >
        {open && step.kind === 'pick' && (
          <div className="flex flex-col gap-3 pb-1 pt-2">
            <Text as="p" variant="caption" tone="muted">
              학과 · 팀처럼 가장 아래 조직을 골라요. 대학의 학과는 대학 메일로
              인증해요
            </Text>
            <OrganizationSearch
              label="조직 찾기"
              onPick={(organization) =>
                setStep({ kind: 'email', organization })
              }
            />
          </div>
        )}
        {open && step.kind === 'email' && (
          <EmailStep
            organization={step.organization}
            onSent={(email, at) =>
              setStep({
                kind: 'sent',
                organization: step.organization,
                email,
                at,
              })
            }
          />
        )}
        {open && step.kind === 'sent' && (
          <SentStep
            step={step}
            onAgain={() =>
              setStep({ kind: 'email', organization: step.organization })
            }
            onDone={() => {
              setStep({ kind: 'pick' });
              onOpenChange(false);
              onDone(step.organization.name);
            }}
          />
        )}
      </AdaptiveSheetContent>
    </Sheet>
  );
}

/** 보내기: 이 브라우저에 보낸 주소 · 계정 · 조직을 남긴다(링크를 같은 브라우저에서 열면 바로 잇는다) */
function useSend(organization: OrganizationSearchItem) {
  const userId = useSession((state) => state.user?.id ?? '');
  return async (email: string) => {
    await sendEmailLink(
      email,
      `/verify-affiliation?organizationId=${encodeURIComponent(organization.id)}`,
    );
    const at = Date.now();
    savePendingAffiliation({
      email,
      userId,
      organizationId: organization.id,
      organizationName: organization.name,
      at,
    });
    return at;
  };
}

function EmailStep({
  organization,
  onSent,
}: {
  organization: OrganizationSearchItem;
  onSent: (email: string, at: number) => void;
}) {
  const send = useSend(organization);
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const domain = organization.homepageDomain;
  return (
    <form
      className="flex flex-col gap-4 pb-1 pt-2"
      onSubmit={async (event) => {
        event.preventDefault();
        const value = email.trim();
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value))
          return setError('메일 주소를 확인해 주세요');
        if (!firebaseConfigured())
          return setError('지금은 소속을 인증할 수 없어요');
        setSending(true);
        try {
          onSent(value, await send(value));
        } catch (caught) {
          setError(verifyErrorMessage('email', caught));
        } finally {
          setSending(false);
        }
      }}
    >
      <Text as="p" variant="caption" tone="muted">
        {organization.ancestorNames.length > 0
          ? `${organization.ancestorNames.join(' › ')} › ${organization.name}`
          : organization.name}
        의 메일 주소로 인증 링크를 보내요. 주소는 저장하지 않고 도메인만 남아요
      </Text>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="affiliation-email">기관 메일</FieldLabel>
          <Input
            id="affiliation-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder={domain ? `이름@${domain}` : '이름@기관 도메인'}
            aria-invalid={error !== null}
          />
        </Field>
      </FieldGroup>
      {error && (
        <Text variant="caption" tone="destructive" role="alert">
          {error}
        </Text>
      )}
      <Button type="submit" size="lg" block disabled={sending || !email.trim()}>
        인증 메일 보내기
      </Button>
    </form>
  );
}

function SentStep({
  step,
  onAgain,
  onDone,
}: {
  step: Extract<Step, { kind: 'sent' }>;
  onAgain: () => void;
  onDone: () => void;
}) {
  const send = useSend(step.organization);
  const now = useNow();
  const [at, setAt] = useState(step.at);
  const [notice, setNotice] = useState<string | null>(null);
  // 링크를 열면(다른 탭 · 휴대폰) 내 소속에 그 조직이 새 인증 시각으로 들어온다
  const mine = useMyAffiliations();
  const { refetch } = mine;
  useEffect(() => {
    const timer = setInterval(() => void refetch(), 5_000);
    return () => clearInterval(timer);
  }, [refetch]);
  const verified = mine.data?.verified.some(
    (item) =>
      item.organization.id === step.organization.id &&
      Date.parse(item.verifiedAt) >= step.at - 60_000,
  );
  useEffect(() => {
    if (verified) onDone();
  }, [verified, onDone]);
  const wait = Math.max(0, Math.ceil((at + RESEND_MS - now) / 1000));
  return (
    <div className="flex flex-col gap-4 pb-1 pt-2">
      <Text as="p" variant="body" className="break-all">
        {step.email}로 인증 메일을 보냈어요
      </Text>
      <Text as="p" variant="caption" tone="muted">
        메일의 링크를 열면 {step.organization.name} 소속이 돼요. 이 시트를
        닫아도 링크는 열 수 있어요
      </Text>
      {notice && (
        <Text as="p" variant="caption" role="status">
          {notice}
        </Text>
      )}
      <Button
        size="lg"
        block
        variant="mint"
        disabled={wait > 0}
        onClick={async () => {
          try {
            setAt(await send(step.email));
            setNotice('인증 메일을 다시 보냈어요');
          } catch (caught) {
            setNotice(verifyErrorMessage('email', caught));
          }
        }}
      >
        {wait > 0 ? `다시 보내기 (${wait}초)` : '다시 보내기'}
      </Button>
      <Button variant="plain" onClick={onAgain}>
        다른 주소로 바꾸기
      </Button>
    </div>
  );
}
