import { useState } from 'react';
import { useUpdateProfile, type MyProfile } from '@/entities/profile';
import { errorMessage } from '@/shared/api';
import { MAX_DESIRED_JOBS } from './jobs';

/**
 * 희망 직무 시트(다중 고르기)의 상태와 동작. 연 때의 목록에서 고르거나 빼고 "적용하기"로 desiredJobIds를 통째로 보낸다(바로 저장).
 * 조상과 자손을 함께 골라도 막지 않는다: 서버가 저장할 때 자손만 남기고 응답의 정리된 목록을 그린다(docs/api/profile.md "희망 직무").
 * 선택한 항목의 이름은 고른 줄에서 받아 위 배지에 보인다
 */
export function useDesiredJobsSheet({
  profile,
  onDone,
}: {
  profile: MyProfile;
  onDone: () => void;
}) {
  const [original] = useState(() =>
    profile.desiredJobs.map((job) => ({ id: job.id, name: job.name })),
  );
  const [picked, setPicked] = useState(original);
  const save = useUpdateProfile();

  const changed =
    picked.length !== original.length ||
    picked.some((job, index) => job.id !== original[index]?.id);
  const full = picked.length >= MAX_DESIRED_JOBS;

  return {
    picked,
    full,
    changed,
    isPicked: (id: string) => picked.some((job) => job.id === id),
    toggle: (job: { id: string; name: string }) =>
      setPicked((current) =>
        current.some((item) => item.id === job.id)
          ? current.filter((item) => item.id !== job.id)
          : current.length >= MAX_DESIRED_JOBS
            ? current
            : [...current, job],
      ),
    remove: (id: string) =>
      setPicked((current) => current.filter((job) => job.id !== id)),
    revert: () => {
      save.reset();
      setPicked(original);
    },
    submit: () =>
      save.mutate(
        { desiredJobIds: picked.map((job) => job.id) },
        { onSuccess: onDone },
      ),
    pending: save.isPending,
    error: save.error
      ? errorMessage(save.error, '저장하지 못했어요. 다시 시도해 주세요')
      : undefined,
  };
}
