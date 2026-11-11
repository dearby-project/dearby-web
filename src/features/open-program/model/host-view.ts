'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useDeleteProgram, useProgramPermissions } from '@/entities/program';
import { ApiError, errorMessage } from '@/shared/api';
import { startNavigation } from '@/shared/lib';

/**
 * 프로그램 화면의 개설자 보기(시안 ㉙-p2 · ㉙-b3). 로그인했으면 내 권한을 받아 무엇을 보일지 정한다(판정은 서버가 다시 한다):
 * 새 회차 열기는 activity.create, 수정은 program.edit, 지우기는 개설자. 지우면 개설 시작(내 프로그램 목록)으로 간다
 */
export function useHostView(programId: string) {
  const router = useRouter();
  const { data } = useProgramPermissions(programId);
  const remove = useDeleteProgram(programId);
  const [deleting, setDeleting] = useState(false);
  const permissions = data?.permissions ?? [];
  return {
    canOpenRound: permissions.includes('activity.create'),
    canEdit: permissions.includes('program.edit'),
    canDelete: data?.founder ?? false,
    deleting,
    openDelete: () => {
      remove.reset();
      setDeleting(true);
    },
    setDeleting,
    removing: remove.isPending,
    removeError: remove.error
      ? remove.error instanceof ApiError &&
        remove.error.code === 'HAS_ACTIVITIES'
        ? '활동이 있는 프로그램은 지울 수 없어요'
        : errorMessage(remove.error, '지우지 못했어요. 다시 시도해 주세요')
      : undefined,
    confirmDelete: () =>
      remove.mutate(undefined, {
        onSuccess: () => {
          setDeleting(false);
          startNavigation('/open');
          router.replace('/open');
        },
      }),
  };
}

export type HostView = ReturnType<typeof useHostView>;
