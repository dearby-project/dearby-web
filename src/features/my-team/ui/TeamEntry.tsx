'use client';

import Link from 'next/link';
import { Card, CardTitle, Icon, Text } from '@dearby/design-system';
import { useSession } from '@/entities/session';
import { useMyInvitations, useMyTeam, useTeamSettings } from '@/entities/team';
import { startNavigation } from '@/shared/lib';

export const teamHref = (activityId: string) =>
  `/activities/${encodeURIComponent(activityId)}/team`;

/**
 * 활동 상세의 "팀" 카드(계약 02 "## 팀"): 팀을 받는 활동(지원 방식 팀 · 개인 또는 팀)이거나 활동 안 팀 꾸리기 기간이거나 바깥에서 지원하는 활동(수집한 활동)이면 로그인한 사람에게.
 * 내 팀이 있으면 팀 이름 · 인원, 없으면 팀을 꾸리라는 한 줄. 이 활동의 팀 초대가 와 있으면 그것을 먼저. 누르면 팀 화면(/activities/{id}/team)
 */
export function TeamEntry({
  activityId,
  external = false,
}: {
  activityId: string;
  /** 바깥에서 지원하는 활동(수집한 활동): 팀 설정 없이 팀을 꾸린다(서버 #283) */
  external?: boolean;
}) {
  const signedIn = useSession((state) => state.status === 'signedIn');
  const settings = useTeamSettings(activityId);
  const usesTeams =
    external ||
    (settings.data !== undefined &&
      (settings.data.applyMode !== 'INDIVIDUAL' ||
        settings.data.formationOpen === true));
  const team = useMyTeam(activityId, { enabled: signedIn && usesTeams });
  const invitations = useMyInvitations({ enabled: signedIn && usesTeams });
  if (!signedIn || !usesTeams || team.isPending) return null;
  const waiting = (invitations.data?.received ?? []).filter(
    (item) => item.team.activityId === activityId && item.kind === 'INVITE',
  ).length;
  const mine = team.data ?? null;
  const href = teamHref(activityId);
  const range =
    !external &&
    settings.data?.minMembers != null &&
    settings.data.maxMembers != null
      ? `팀 ${settings.data.minMembers}~${settings.data.maxMembers}명`
      : null;
  return (
    <Card className="mt-4">
      <CardTitle>팀</CardTitle>
      <Link
        href={href}
        onNavigate={() => startNavigation(href)}
        className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-1 outline-none hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="min-w-0 flex-1">
          <Text as="span" variant="innerTitle" className="block truncate">
            {mine
              ? mine.name
              : waiting > 0
                ? `팀 초대가 ${waiting}건 와 있어요`
                : external
                  ? '팀을 꾸려 함께 지원해요'
                  : settings.data?.formationOpen
                    ? '참가자끼리 팀을 꾸려요'
                    : '팀으로 지원할 수 있어요'}
          </Text>
          <Text as="span" variant="caption" tone="muted" className="block">
            {mine
              ? [
                  `팀원 ${mine.members.length}명`,
                  mine.status === 'APPLIED' && '지원함',
                  waiting > 0 && `초대 ${waiting}건`,
                ]
                  .filter(Boolean)
                  .join(' · ')
              : [range, '팀 만들기 · 초대'].filter(Boolean).join(' · ')}
          </Text>
        </span>
        <Icon name="chevronRight" className="size-5 text-muted-foreground" />
      </Link>
    </Card>
  );
}
