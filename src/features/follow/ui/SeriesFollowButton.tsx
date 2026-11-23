'use client';

import { Button, toast } from '@dearby/design-system';
import { useFollowState, useSetFollow } from '@/entities/follow';
import { openLogin } from '@/features/auth';
import { errorMessage } from '@/shared/api';
import { FOLLOW_LABEL } from './FollowButton';

/**
 * 발견의 지난 시리즈 줄 아래의 "시리즈 팔로우"(계약 "발견"의 "지난 시리즈도 보입니다": 다음 기수가 열리면 알림, 맞춤 대기열의 모집 마감 카드와 같은 말).
 * 대상은 시리즈(프로그램)이고 PUT · DELETE /v1/program-follows/{programId}다. 민트 작은 단추이고 팔로우하고 있으면 "팔로잉"(체크)이다.
 * 목록 줄에는 팔로우 여부가 없어 로그인했으면 시리즈 페이지를 따로 받아 채운다(받는 동안은 누를 수 없다). 로그인하지 않았으면 누를 때 로그인 시트를 연다
 */
export function SeriesFollowButton({
  programId,
  name,
}: {
  programId: string;
  /** 화면 읽기 이름에 붙이는 시리즈 이름(목록에서 줄마다 이름이 겹치지 않게) */
  name: string;
}) {
  const state = useFollowState('program', programId, 0);
  const change = useSetFollow('program', programId);
  const on = change.isPending ? change.variables : state.following === true;
  const toggle = () => {
    if (state.status === 'loading' || change.isPending) return;
    if (state.status === 'signedOut') return openLogin();
    if (!state.ready) return;
    change.mutate(!on, {
      onSuccess: (_data, next) =>
        toast(
          next
            ? '팔로우했어요. 새 모집이 열리면 알려 드려요'
            : '팔로우를 취소했어요',
          { id: 'follow' },
        ),
      onError: (error) =>
        toast.error(
          errorMessage(error, '팔로우를 바꾸지 못했어요. 다시 시도해 주세요'),
          { id: 'follow' },
        ),
    });
  };
  return (
    <Button
      type="button"
      variant="mint"
      size="sm"
      icon={on ? 'check' : 'addCircle'}
      aria-pressed={on}
      // 보이는 글자가 이름 안에 들어 있게 쓴다
      aria-label={`${name} ${on ? FOLLOW_LABEL.on : '시리즈 팔로우'}`}
      disabled={!state.ready && state.status !== 'loading'}
      onClick={toggle}
    >
      {on ? FOLLOW_LABEL.on : '시리즈 팔로우'}
    </Button>
  );
}
