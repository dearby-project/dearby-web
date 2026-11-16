'use client';

import { Button, toast } from '@dearby/design-system';
import { useSetRecruitmentAlert } from '@/entities/activity';
import { useSession } from '@/entities/session';
import { ApiError } from '@/shared/api';

/**
 * "열리면 알림"(계약 "발견"의 "열리면 알림", docs/api/discover.md): 모집 예정인 활동에 걸어 두면 모집이 시작될 때 알림을 한 번 받는다.
 * 민트 작은 버튼이고 걸려 있으면 "알림 받는 중"(채운 종)이다. 다시 누르면 푼다. 로그인하지 않았으면 onSignIn(로그인 시트)으로 보낸다.
 * alerted는 서버가 준 값(목록 줄의 recruitmentAlert, 활동 화면의 조회)이고 모르면(null · undefined) 걸지 않은 것으로 그린다.
 * 누르는 동안은 보낸 값으로 그리고, 못 하면 토스트로 알린다. name은 화면 읽기 이름에 붙이는 활동 이름이다
 */
export function RecruitmentAlertButton({
  activityId,
  name,
  alerted,
  onSignIn,
}: {
  activityId: string;
  name: string;
  alerted: boolean | null | undefined;
  onSignIn: () => void;
}) {
  const status = useSession((state) => state.status);
  const change = useSetRecruitmentAlert(activityId);
  const on = change.isPending ? change.variables : alerted === true;
  const toggle = () => {
    if (status === 'loading' || change.isPending) return;
    if (status === 'signedOut') return onSignIn();
    change.mutate(!on, {
      onSuccess: (_data, next) =>
        toast(next ? '모집이 시작되면 알려 드려요' : '알림을 껐어요', {
          id: 'recruitment-alert',
        }),
      onError: (error) =>
        toast.error(
          error instanceof ApiError && error.code === 'RECRUITMENT_NOT_UPCOMING'
            ? '이미 모집이 시작됐거나 끝난 활동이에요'
            : '알림을 바꾸지 못했어요. 다시 시도해 주세요',
        ),
    });
  };
  return (
    <Button
      type="button"
      variant="mint"
      size="sm"
      icon={on ? 'bellFill' : 'bell'}
      aria-pressed={on}
      // 보이는 글자가 이름 안에 들어 있게 쓴다(목록에서 줄마다 이름이 겹치지 않게 활동 이름을 붙인다)
      aria-label={`${name} ${on ? '알림 받는 중' : '열리면 알림'}`}
      onClick={toggle}
    >
      {on ? '알림 받는 중' : '열리면 알림'}
    </Button>
  );
}
