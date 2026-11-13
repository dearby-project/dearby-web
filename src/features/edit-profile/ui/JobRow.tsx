'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Field, Icon, Text } from '@dearby/design-system';
import { headJobLine, type MyProfile } from '@/entities/profile';
import { startNavigation } from '@/shared/lib';
import { ConfirmDialog } from '@/shared/ui';

const JOB_PATH = '/profile/edit/job';

/**
 * 기본 묶음의 "직업" 줄(시안 웹 프로필 수정): 오른쪽에 머리와 같은 한 줄 요약(`삼성전자 · 백엔드 · 대리 외 1`)과 꺾쇠. 누르면 직업 화면으로 간다.
 * 이름 · 소개를 바꾼 채(적용하기 막대가 떠 있음) 가면 그 입력이 사라지므로 한 번 묻는다(머리의 뒤로 가기와 같은 대화상자)
 */
export function JobRow({
  profile,
  unsaved,
}: {
  profile: MyProfile;
  unsaved: boolean;
}) {
  const router = useRouter();
  const [leaving, setLeaving] = useState(false);
  const go = () => {
    startNavigation(JOB_PATH);
    router.push(JOB_PATH);
  };
  const line = headJobLine(profile);
  return (
    <Field className="flex-row items-center">
      <button
        type="button"
        onClick={() => (unsaved ? setLeaving(true) : go())}
        className="flex w-full items-center gap-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Text as="span" variant="bodyLarge" className="flex-1">
          직업
        </Text>
        {line && (
          <Text
            as="span"
            variant="body"
            tone="muted"
            truncate
            className="max-w-[70%]"
          >
            {line}
          </Text>
        )}
        <Icon name="chevronRight" className="size-4 text-muted-foreground" />
      </button>
      <ConfirmDialog
        open={leaving}
        onOpenChange={setLeaving}
        title="프로필 수정 나가기"
        message="저장하지 않은 내용이 사라져요"
        action="저장하지 않고 나가기"
        variant="destructive-fill"
        onConfirm={() => {
          setLeaving(false);
          go();
        }}
      />
    </Field>
  );
}
