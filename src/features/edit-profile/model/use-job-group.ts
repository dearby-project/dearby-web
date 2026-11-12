import { useState } from 'react';
import {
  useUpdateProfile,
  type EmploymentStatus,
  type MyProfile,
} from '@/entities/profile';
import { errorMessage } from '@/shared/api';
import { hasJob, withEmployment } from './jobs';

/** 연 시트. n은 열 때마다 올라가는 번호라 시트를 새로 그린다(앞 입력이 남지 않게). 닫히는 동안에도 같은 시트를 그리도록 닫아도 남겨 둔다 */
export type JobSheet =
  | { kind: 'current'; key: string | null; n: number }
  | { kind: 'desired'; n: number };

/**
 * 직업 묶음(프로필 수정)의 상태와 동작: 어느 시트가 열렸는지, 지금 상태 고르기(바로 저장, 무직으로 바꾸며 현직업이 지워지면 확인),
 * 직업 공개(자물쇠 줄, 바로 저장). 지금 상태 · 공개는 각각 PATCH 한 번이고 화면의 적용하기와 따로다.
 * 값 줄은 저장된 값을 그리고, 저장하는 동안만 고른 값을 보인다. 공개는 직업이 모두 비면 서버가 늘 false로 두므로 줄을 숨긴다
 */
export function useJobGroup(profile: MyProfile) {
  const [sheet, setSheet] = useState<JobSheet>({
    kind: 'current',
    key: null,
    n: 0,
  });
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState<EmploymentStatus | '' | null>(null);
  const [confirming, setConfirming] = useState(false);
  const status = useUpdateProfile();
  const visibility = useUpdateProfile();

  const apply = (next: EmploymentStatus | null) => {
    setChoice(next ?? '');
    status.mutate((latest) => withEmployment(latest, next), {
      onSuccess: () => setConfirming(false),
      onSettled: () => setChoice(null),
    });
  };
  const chooseStatus = (value: string) => {
    const next = value === '' ? null : (value as EmploymentStatus);
    // 무직이면 서버가 현직업을 저절로 지우지 않아 함께 비워 보내므로, 지워질 것이 있으면 먼저 묻는다
    if (next === 'UNEMPLOYED' && profile.currentJobs.length > 0) {
      status.reset();
      setConfirming(true);
      return;
    }
    apply(next);
  };

  return {
    sheet,
    sheetOpen: open,
    setSheetOpen: setOpen,
    openCurrent: (key: string | null) => {
      setSheet((current) => ({ kind: 'current', key, n: current.n + 1 }));
      setOpen(true);
    },
    openDesired: () => {
      setSheet((current) => ({ kind: 'desired', n: current.n + 1 }));
      setOpen(true);
    },
    statusValue: choice ?? profile.employmentStatus ?? '',
    statusPending: status.isPending,
    statusError:
      status.error && !confirming
        ? errorMessage(status.error, '저장하지 못했어요. 다시 시도해 주세요')
        : undefined,
    chooseStatus,
    confirming,
    setConfirming,
    confirmUnemployed: () => apply('UNEMPLOYED'),
    confirmError: status.error
      ? errorMessage(status.error, '바꾸지 못했어요. 다시 시도해 주세요')
      : undefined,
    showPublic: hasJob(profile),
    publicChecked: visibility.isPending
      ? (visibility.variables as { jobPublic: boolean }).jobPublic
      : profile.jobPublic,
    publicPending: visibility.isPending,
    publicError: visibility.error
      ? errorMessage(visibility.error, '저장하지 못했어요. 다시 시도해 주세요')
      : undefined,
    setPublic: (checked: boolean) => visibility.mutate({ jobPublic: checked }),
  };
}
