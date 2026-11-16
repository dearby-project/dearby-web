'use client';

import { ActionTile } from '@dearby/design-system';
import { useRecruitmentAlert, type ActivityRecord } from '@/entities/activity';
import { ALERT_LABEL, useAlertToggle } from './RecruitmentAlertButton';

/**
 * 활동 상세의 "열리면 알림"(계약 "열리면 알림": 단추는 발견의 "곧 모집해요"와 활동 페이지에 있다). 모집 예정(UPCOMING)인 활동에만 그린다.
 * "내 활동에 추가"와 같은 계층의 행동 타일이다(2026-11-16 사용자 결정): 디자인 시스템 ActionTile(켜고 끄는 타일)이고
 * 상세의 행동 타일 줄(ActivityDetailView의 actions)에 놓는다. 꺼져 있으면 카드 면에 종 아이콘과 "열리면 알림",
 * 걸려 있으면 민트 면에 채운 종과 "알림 받는 중"이다("내 활동에 추가"가 켜지면 아이콘과 글자가 "내 활동에 있음"으로 바뀌는 것과 같은 방식).
 * 내가 걸었는지는 로그인했을 때 따로 묻는다(GET /v1/recruitment-alerts/{id})
 */
export function ActivityAlert({
  activity,
  onSignIn,
}: {
  activity: ActivityRecord;
  onSignIn: () => void;
}) {
  const upcoming = activity.recruitmentStatus === 'UPCOMING';
  const alert = useRecruitmentAlert(activity.id, { enabled: upcoming });
  const { on, toggle } = useAlertToggle({
    activityId: activity.id,
    alerted: alert.data,
    onSignIn,
  });
  if (!upcoming) return null;
  return (
    <ActionTile
      icon={on ? 'bellFill' : 'bell'}
      label={on ? ALERT_LABEL.on : ALERT_LABEL.off}
      pressed={on}
      onClick={toggle}
    />
  );
}
