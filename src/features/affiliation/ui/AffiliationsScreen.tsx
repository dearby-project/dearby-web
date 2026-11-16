'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Avatar,
  Badge,
  Button,
  ListGroup,
  ListRow,
  Skeleton,
  Text,
  toast,
} from '@dearby/design-system';
import {
  useMyAffiliations,
  useMyClubRequests,
  useRemoveAffiliation,
  type Affiliation,
  type ClubRequest,
} from '@/entities/affiliation';
import type { OrganizationSearchItem } from '@/entities/organization';
import { organizationLogoOf } from '@/entities/program';
import { dateText } from '@/entities/timetable';
import { errorMessage } from '@/shared/api';
import { startNavigation } from '@/shared/lib';
import { ConfirmDialog, LoadError, LoadingRegion } from '@/shared/ui';
import { ClubRequestSheet } from './ClubRequestSheet';
import { VerifySheet } from './VerifySheet';

/** 서버 시각(UTC ISO) → 서울 날짜 글 "11월 17일 (화)" */
const seoulDate = (iso: string) =>
  dateText(
    new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(
      Date.parse(iso),
    ),
  );

const STATUS = {
  PENDING: { label: '검토 중', variant: 'muted' },
  APPROVED: { label: '등록됨', variant: 'mint' },
  REJECTED: { label: '반려', variant: 'destructive' },
} as const;

/** 다시 인증할 때 시트에 넘길 조직(검색 결과와 같은 모양) */
const searchItemOf = ({
  organization,
}: Affiliation): OrganizationSearchItem => ({
  ...organization,
  ancestorNames: organization.ancestorNames ?? [],
  region: null,
  isBusinessGroup: false,
});

/** 소속 화면의 자리 */
export function AffiliationsSkeleton() {
  return (
    <div className="flex flex-col gap-4 pt-2">
      <Skeleton className="h-5 w-1/4" />
      <Skeleton className="h-[120px] w-full rounded-xl" />
      <Skeleton className="h-5 w-1/4" />
      <Skeleton className="h-[64px] w-full rounded-xl" />
    </div>
  );
}

/**
 * 설정 › 소속(계약 02 "소속" · "동아리", 서버 #264):
 * 인증한 소속(조직 · "상위 › …" · @도메인 · "2027년 11월 17일까지" 또는 "기한이 지났어요", 누르면 다시 인증, ×는 지우기) → "소속 인증하기",
 * 동아리 소속(참가 · 수료 기록, 본인 기록이면 "본인이 기록함"), 동아리 등록 요청과 내 요청 상태(검토 중 · 등록됨 · 반려와 까닭)
 */
export function AffiliationsScreen() {
  const mine = useMyAffiliations();
  const requests = useMyClubRequests();
  const remove = useRemoveAffiliation();
  const [verifying, setVerifying] = useState(false);
  const [again, setAgain] = useState<OrganizationSearchItem | null>(null);
  const [requesting, setRequesting] = useState(false);
  const [removing, setRemoving] = useState<Affiliation | null>(null);
  const loading = mine.isPending;
  return (
    <LoadingRegion loading={loading}>
      {mine.isError ? (
        <LoadError
          message="소속을 불러오지 못했어요"
          onRetry={() => void mine.refetch()}
        />
      ) : loading ? (
        <AffiliationsSkeleton />
      ) : (
        <div className="flex flex-col pt-2">
          <Text as="p" variant="caption" tone="muted">
            기관 메일로 인증한 소속은 1년 동안 유지되고, 그 조직에 내가 연
            활동을 등록할 수 있어요
          </Text>
          <ListGroup title="인증한 소속">
            {mine.data.verified.map((item) => (
              <ListRow
                key={item.id}
                media={
                  <Avatar
                    size="mark"
                    src={organizationLogoOf(item.organization)}
                    fallback={item.organization.initial}
                  />
                }
                title={item.organization.name}
                subtitle={[
                  item.organization.ancestorNames?.join(' › '),
                  `@${item.emailDomain}`,
                  item.expired
                    ? '기한이 지났어요'
                    : `${seoulDate(item.expiresAt)}까지`,
                ]
                  .filter(Boolean)
                  .join(' · ')}
                trailing={
                  item.expired ? (
                    <Badge variant="destructive" size="sm">
                      다시 인증
                    </Badge>
                  ) : undefined
                }
                onClick={() => {
                  setAgain(searchItemOf(item));
                  setVerifying(true);
                }}
                action={
                  <Button
                    type="button"
                    variant="plain"
                    size="icon-sm"
                    icon="close"
                    aria-label={`${item.organization.name} 소속 지우기`}
                    onClick={() => setRemoving(item)}
                  />
                }
              />
            ))}
            <ListRow
              add
              icon="addCircle"
              title="소속 인증하기"
              onClick={() => {
                setAgain(null);
                setVerifying(true);
              }}
            />
          </ListGroup>
          {mine.data.clubs.length > 0 && (
            <ListGroup title="동아리">
              {mine.data.clubs.map((club) => (
                <ListRow
                  key={`${club.organization.id}:${club.activity.id}`}
                  media={
                    <Avatar
                      size="mark"
                      src={organizationLogoOf(club.organization)}
                      fallback={club.organization.initial}
                    />
                  }
                  title={club.organization.name}
                  subtitle={club.activity.name}
                  trailing={
                    club.selfRecorded ? (
                      <Badge variant="outline" size="sm">
                        본인이 기록함
                      </Badge>
                    ) : undefined
                  }
                />
              ))}
            </ListGroup>
          )}
          <ListGroup title="동아리 등록">
            {(requests.data ?? []).map((request) => (
              <RequestRow key={request.id} request={request} />
            ))}
            <ListRow
              add
              icon="addCircle"
              title="동아리 등록 요청하기"
              onClick={() => setRequesting(true)}
            />
          </ListGroup>
          <Text as="p" variant="caption" tone="muted" className="mt-2">
            목록에 없는 동아리를 요청하면 운영자가 확인해 만들어요. 동아리는 그
            동아리 활동에 참가하면 소속이 돼요
          </Text>
        </div>
      )}
      <VerifySheet
        open={verifying}
        onOpenChange={setVerifying}
        organization={again}
        onDone={(name) => toast(`${name} 소속을 인증했어요`)}
      />
      <ClubRequestSheet
        open={requesting}
        onOpenChange={setRequesting}
        onDone={() => toast('동아리 등록을 요청했어요. 확인되면 여기에 보여요')}
      />
      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => !open && setRemoving(null)}
        title="소속을 지울까요"
        message={`${removing?.organization.name ?? ''} 소속을 지워요. 이미 등록한 활동은 그대로 남아요`}
        action="지우기"
        variant="destructive-fill"
        pending={remove.isPending}
        error={
          remove.isError
            ? errorMessage(remove.error, '지우지 못했어요. 다시 시도해 주세요')
            : undefined
        }
        onConfirm={() =>
          removing &&
          remove.mutate(removing.id, {
            onSuccess: () => {
              setRemoving(null);
              toast('소속을 지웠어요');
            },
          })
        }
      />
    </LoadingRegion>
  );
}

/** 내 동아리 요청 한 줄: 이름 · 요청한 날(반려면 까닭), 오른쪽 상태. 등록됐으면 누르면 그 동아리 조직 화면 */
function RequestRow({ request }: { request: ClubRequest }) {
  const status = STATUS[request.status];
  const subtitle =
    request.status === 'REJECTED' && request.reason
      ? request.reason
      : `${seoulDate(request.createdAt)} 요청`;
  const trailing = (
    <Badge variant={status.variant} size="sm">
      {status.label}
    </Badge>
  );
  if (request.status === 'APPROVED' && request.organizationId) {
    const href = `/organizations/${encodeURIComponent(request.organizationId)}`;
    return (
      <ListRow
        asChild
        title={request.name}
        subtitle={subtitle}
        trailing={trailing}
      >
        <Link href={href} onNavigate={() => startNavigation(href)} />
      </ListRow>
    );
  }
  return (
    <ListRow title={request.name} subtitle={subtitle} trailing={trailing} />
  );
}
