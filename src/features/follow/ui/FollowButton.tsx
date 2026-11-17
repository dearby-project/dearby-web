'use client';

import { Button, Text, toast } from '@dearby/design-system';
import {
  useFollowState,
  useSetFollow,
  type FollowKind,
} from '@/entities/follow';
import { openLogin } from '@/features/auth';
import { errorMessage } from '@/shared/api';

/** 조직 · 시리즈 페이지의 "팔로우" · "팔로잉" 단추의 글자 */
export const FOLLOW_LABEL = { on: '팔로잉', off: '팔로우' } as const;

/**
 * 조직 · 시리즈 페이지 머리의 팔로우 단추(계약 "팔로우", docs/flows/follow.md). 팔로우하면 채운 민트 "팔로우", 하고 있으면 윤곽선 "팔로잉"이다.
 * 누르면 바로 바뀌고 실패하면 되돌린 뒤 토스트로 알린다. 로그인하지 않았으면 로그인 시트를 연다.
 * initialCount는 서버 컴포넌트가 받은 팔로워 수다(내가 팔로우했는지는 로그인한 뒤 따로 받는다)
 */
export function FollowButton({
  kind,
  id,
  name,
  initialCount,
}: {
  kind: FollowKind;
  id: string;
  /** 화면 읽기 이름에 붙이는 조직 · 시리즈 이름 */
  name: string;
  initialCount: number;
}) {
  const state = useFollowState(kind, id, initialCount);
  const change = useSetFollow(kind, id);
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
      variant={on ? 'outline' : 'mint'}
      size="sm"
      icon={on ? 'check' : 'addCircle'}
      // 보이는 글자가 이름 안에 들어 있게 쓴다(조직 · 시리즈 이름을 붙여 무엇을 팔로우하는지 알린다)
      aria-label={`${name} ${on ? FOLLOW_LABEL.on : FOLLOW_LABEL.off}`}
      disabled={!state.ready && state.status !== 'loading'}
      onClick={toggle}
    >
      {on ? FOLLOW_LABEL.on : FOLLOW_LABEL.off}
    </Button>
  );
}

/** "팔로워 12명". 단추와 같은 수를 본다(누르면 바로 바뀐다). 누가 팔로우했는지는 어디에도 보이지 않는다 */
export function FollowerCount({
  kind,
  id,
  initialCount,
  className,
}: {
  kind: FollowKind;
  id: string;
  initialCount: number;
  className?: string;
}) {
  const { followerCount } = useFollowState(kind, id, initialCount);
  return (
    <Text as="p" variant="caption" tone="muted" className={className ?? 'mt-3'}>
      팔로워{' '}
      <Text
        as="b"
        variant="body"
        weight="bold"
        tone="default"
        className="tabular-nums"
      >
        {followerCount.toLocaleString('ko-KR')}
      </Text>
      명
    </Text>
  );
}
