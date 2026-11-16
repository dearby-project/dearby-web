'use client';

import { useRecruitmentAlert, type ActivityRecord } from '@/entities/activity';
import { RecruitmentAlertButton } from './RecruitmentAlertButton';

/**
 * 활동 화면의 "열리면 알림"(계약 "열리면 알림": 단추는 발견의 "곧 모집해요"와 활동 페이지에 있다). 모집 예정(UPCOMING)인 활동에만 그린다.
 * 내가 걸었는지는 로그인했을 때 따로 묻는다(GET /v1/recruitment-alerts/{id}). 상세 본문 위 오른쪽 끝에 둔다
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
  if (!upcoming) return null;
  return (
    <div className="flex justify-end pt-2">
      <RecruitmentAlertButton
        activityId={activity.id}
        name={activity.name}
        alerted={alert.data}
        onSignIn={onSignIn}
      />
    </div>
  );
}
