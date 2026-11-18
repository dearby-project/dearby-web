'use client';

import Link from 'next/link';
import {
  Avatar,
  Button,
  Icon,
  ItemGroup,
  ListRow,
  Sheet,
  Skeleton,
  Text,
  toast,
} from '@dearby/design-system';
import {
  registrationErrorText,
  useMyAffiliations,
  useProgramRegistration,
  useSetRegistration,
} from '@/entities/affiliation';
import {
  organizationLogoOf,
  type OrganizationSummary,
} from '@/entities/program';
import { startNavigation } from '@/shared/lib';
import { AdaptiveSheetContent } from '@/shared/ui';

const AFFILIATIONS_PATH = '/settings/affiliations';

/**
 * 시리즈(사용자가 연 프로그램)의 "조직에 등록" 시트(계약 02 "활동 등록", 서버 PUT · DELETE /v1/programs/{id}/registration):
 * 지금 등록한 조직(있으면 체크와 "등록 떼기"), 고를 수 있는 조직은 기한이 남은 내 인증 소속과 내 동아리. 줄을 누르면 바로 등록 · 바꾸기.
 * 소속이 없으면 설정 › 소속으로 안내한다
 */
export function RegistrationSheet({
  programId,
  open,
  onOpenChange,
}: {
  programId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <AdaptiveSheetContent title="조직에 등록" size="large">
        {open && (
          <RegistrationBody
            programId={programId}
            onDone={() => onOpenChange(false)}
          />
        )}
      </AdaptiveSheetContent>
    </Sheet>
  );
}

function RegistrationBody({
  programId,
  onDone,
}: {
  programId: string;
  onDone: () => void;
}) {
  const current = useProgramRegistration(programId);
  const mine = useMyAffiliations();
  const set = useSetRegistration(programId);
  const registered = current.data?.organization ?? null;
  const seen = new Set<string>();
  const choices: { organization: OrganizationSummary; note: string }[] = [
    ...(mine.data?.verified ?? [])
      .filter((item) => !item.expired)
      .map((item) => ({
        organization: item.organization as OrganizationSummary,
        note: `@${item.emailDomain}`,
      })),
    ...(mine.data?.clubs ?? []).map((club) => ({
      organization: club.organization,
      note: '동아리',
    })),
  ].filter(
    ({ organization }) =>
      !seen.has(organization.id) && seen.add(organization.id),
  );
  const choose = (organizationId: string | null) =>
    set.mutate(organizationId, {
      onSuccess: () => {
        toast(organizationId ? '조직에 등록했어요' : '조직 등록을 뗐어요');
        onDone();
      },
      onError: (error) => toast(registrationErrorText(error)),
    });

  if (current.isPending || mine.isPending)
    return (
      <div className="flex flex-col gap-3 pt-2">
        <Skeleton className="h-5 w-2/3" />
        <Skeleton className="h-[120px] w-full rounded-xl" />
      </div>
    );
  return (
    <div className="flex flex-col gap-4 pb-1 pt-2">
      <Text as="p" variant="caption" tone="muted">
        등록하면 조직 페이지에 “소속 회원이 연 활동”으로 보여요. 그 기관이
        공식으로 연 활동은 아니에요. 신청이나 담기가 생기면 바꿀 수 없어요
      </Text>
      {choices.length === 0 && !registered ? (
        <div className="flex flex-col items-start gap-3">
          <Text as="p" variant="body">
            인증한 소속이 없어요
          </Text>
          <Button asChild variant="mint" size="sm">
            <Link
              href={AFFILIATIONS_PATH}
              onNavigate={() => startNavigation(AFFILIATIONS_PATH)}
            >
              소속 인증하러 가기
            </Link>
          </Button>
        </div>
      ) : (
        <ItemGroup>
          {registered &&
            !choices.some(
              ({ organization }) => organization.id === registered.id,
            ) && (
              <ListRow
                media={
                  <Avatar
                    size="mark"
                    src={organizationLogoOf(registered)}
                    fallback={registered.initial}
                  />
                }
                title={registered.name}
                subtitle="지금 등록한 조직"
                trailing={
                  <Icon
                    name="check"
                    className="size-5 text-accent-foreground"
                  />
                }
              />
            )}
          {choices.map(({ organization, note }) => {
            const selected = organization.id === registered?.id;
            return (
              <ListRow
                key={organization.id}
                media={
                  <Avatar
                    size="mark"
                    src={organizationLogoOf(organization)}
                    fallback={organization.initial}
                  />
                }
                title={organization.name}
                subtitle={selected ? `${note} · 지금 등록한 조직` : note}
                selected={selected}
                trailing={
                  selected ? (
                    <Icon
                      name="check"
                      className="size-5 text-accent-foreground"
                    />
                  ) : undefined
                }
                onClick={
                  selected || set.isPending
                    ? undefined
                    : () => choose(organization.id)
                }
              />
            );
          })}
        </ItemGroup>
      )}
      {registered && (
        <Button
          type="button"
          variant="plain"
          className="text-destructive"
          disabled={set.isPending}
          onClick={() => choose(null)}
        >
          등록 떼기
        </Button>
      )}
    </div>
  );
}
