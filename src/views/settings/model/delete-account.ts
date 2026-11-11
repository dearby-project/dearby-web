import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import { deleteAccount, signOut } from '@/entities/session';
import { errorMessage } from '@/shared/api';

/**
 * 계정 지우기 흐름: 지우면 홈으로 옮기고, 이 훅을 쓰는 화면이 사라질 때 로그아웃한다.
 * 먼저 로그아웃하면 이 화면의 로그인 막기가 로그인 시트를 띄운다(설정의 로그아웃과 같다)
 */
export function useDeleteAccount() {
  const router = useRouter();
  const remove = useMutation({ mutationFn: deleteAccount });
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (leaving) return () => void signOut();
  }, [leaving]);

  return {
    pending: remove.isPending || leaving,
    error: remove.error
      ? errorMessage(
          remove.error,
          '계정을 삭제하지 못했어요. 다시 시도해 주세요',
        )
      : undefined,
    reset: remove.reset,
    confirm: () =>
      remove.mutate(undefined, {
        onSuccess: () => {
          setLeaving(true);
          router.replace('/');
        },
      }),
  };
}
