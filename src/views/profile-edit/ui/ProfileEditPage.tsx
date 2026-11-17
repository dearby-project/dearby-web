'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, ButtonGroup, toast } from '@dearby/design-system';
import {
  isProfileMissing,
  useMyProfile,
  useUpdateProfile,
} from '@/entities/profile';
import {
  EditProfileForm,
  EditProfileFormSkeleton,
  PhotoField,
} from '@/features/edit-profile';
import { EditProjectList } from '@/features/edit-project';
import { startNavigation } from '@/shared/lib';
import { ConfirmDialog, LoadError, LoadingRegion } from '@/shared/ui';
import { AppShell, focusScreenTitle } from '@/widgets/app-shell';

const FORM_ID = 'edit-profile';

/** 막대가 내려가는 시간(ms). 이 동안은 막대를 그대로 두었다가 뺀다 */
const BAR_OUT = 200;

/** "저장했어요" 토스트 id. 토스트 자리가 막대 높이라 막대가 다시 올라오면 내린다 */
const SAVED_TOAST = 'profile-saved';

/**
 * 프로필 수정(시안 ㉗-b, 로그인해야 열린다). 프로필이 없으면 내 프로필(만들기)로 보낸다.
 * 이름 · 직업 · 소개(와 그 공개 스위치)를 바꾸면 디스코드처럼 탭 막대 위로 "변경 되돌리기" · "적용하기" 막대가 올라오고,
 * 바꾼 게 없으면 아무것도 없다(#65 사용자 결정). 막대는 탭 막대와 같은 평평한 캡슐(디자인 시스템 ButtonGroup glass, 높이 64)이다.
 * 되돌리기는 확인 없이 폼을 저장된 값으로 새로 그리고, 적용하기는 저장하고 이 화면에 머문다("저장했어요" 토스트). 적용하기는 보낸 값을
 * 새 기준으로 삼고 폼을 새로 그리지 않아, 입력 칸에서 Enter로 저장해도 초점과 키보드가 남는다. 막대의 두 버튼은 누르면 막대가 사라지기 전에
 * 초점을 화면 제목으로 옮긴다. 실패하면 폼 위 안내가 뜨고 막대는 남는다. 연락처 · SNS · 링크 · 아래 프로젝트 묶음(시안 ㉙-u)은 시트로 바로 저장된다.
 * 불러오는 동안은 수정 폼 스켈레톤을 그린다.
 * 머리의 뒤로 가기는 앞 화면이 무엇이든 내 프로필로 간다(#80). 저장하지 않은 변경이 있으면 확인 대화상자로 한 번 묻고, 저장 중에는 누를 수 없다
 */
export function ProfileEditPage() {
  const router = useRouter();
  const { data: profile, error, refetch } = useMyProfile();
  const update = useUpdateProfile();
  const missing = isProfileMissing(error);
  const [unsaved, setUnsaved] = useState(false);
  const [revision, setRevision] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const leave = () => {
    startNavigation('/profile');
    router.push('/profile');
  };
  // 막대를 그리는지. 바꾼 게 생기면 바로 그리고, 없어지면 내려가는 움직임이 끝난 뒤 뺀다(그때 내용 아래 여백도 원래대로).
  // 처음 들어왔을 때는 그리지 않는다
  const [bar, setBar] = useState(false);
  if (unsaved && !bar) setBar(true);
  useEffect(() => {
    if (unsaved) return;
    const timer = setTimeout(() => setBar(false), BAR_OUT);
    return () => clearTimeout(timer);
  }, [unsaved]);
  // 다시 바꾸기 시작하면 저장 토스트를 내린다. 저장이 끝나는 렌더(아직 unsaved)에서 내리지 않게 unsaved만 본다
  useEffect(() => {
    if (unsaved) toast.dismiss(SAVED_TOAST);
  }, [unsaved]);
  // 손으로 원래 값으로 돌려도 앞 실패 안내를 지운다(저장 중이면 결과를 기다린다)
  const { reset, isPending } = update;
  useEffect(() => {
    if (!unsaved && !isPending) reset();
  }, [unsaved, isPending, reset]);

  useEffect(() => {
    if (missing) router.replace('/profile');
  }, [missing, router]);

  return (
    <AppShell
      active="profile"
      title="프로필 수정"
      back={{
        onClick: () => (unsaved ? setLeaving(true) : leave()),
        disabled: update.isPending,
      }}
      floating={
        profile &&
        bar && (
          // 올라올 때(starting)와 내려갈 때(closed) 짧게 움직이고, 동작 줄이기면 움직이지 않는다. 내려가는 동안은 누를 수 없다(inert)
          <ButtonGroup
            variant="glass"
            data-state={unsaved ? 'open' : 'closed'}
            inert={!unsaved}
            className="h-16 w-full gap-2 px-2 transition-[translate,opacity] duration-200 ease-out-soft starting:translate-y-4 starting:opacity-0 data-[state=closed]:translate-y-4 data-[state=closed]:opacity-0 motion-reduce:transition-none"
          >
            <Button
              type="button"
              variant="plain"
              className="rounded-full"
              disabled={update.isPending}
              onClick={() => {
                focusScreenTitle();
                // 새 폼이 앞 실패 안내를 들고 그려지지 않게 먼저 지운다
                update.reset();
                setRevision((current) => current + 1);
              }}
            >
              변경 되돌리기
            </Button>
            <Button
              type="submit"
              form={FORM_ID}
              className="flex-1 rounded-full"
              disabled={update.isPending}
              // 입력 칸의 Enter도 이 버튼을 누른 것으로 오므로(암묵적 제출) 버튼에 초점이 있을 때만 옮긴다
              onClick={(event) => {
                if (event.currentTarget === document.activeElement)
                  focusScreenTitle();
              }}
            >
              적용하기
            </Button>
          </ButtonGroup>
        )
      }
    >
      <LoadingRegion loading={!profile && !error}>
        {profile ? (
          <>
            {/* 사진은 고르면 바로 저장된다. 되돌리기가 폼을 새로 그려도(key) 올리는 중인 상태가 남게 폼 밖에 둔다 */}
            <PhotoField profile={profile} />
            <EditProfileForm
              key={revision}
              id={FORM_ID}
              profile={profile}
              error={update.error}
              onUnsavedChange={setUnsaved}
              onSubmit={(patch, onSaved) =>
                update.mutate(patch, {
                  onSuccess: () => {
                    onSaved();
                    toast('저장했어요', { id: SAVED_TOAST });
                  },
                })
              }
            />
            <div className="mt-6">
              <EditProjectList />
            </div>
          </>
        ) : !error ? (
          <EditProfileFormSkeleton />
        ) : (
          !missing && (
            <LoadError
              message="프로필을 불러오지 못했어요"
              onRetry={() => void refetch()}
            />
          )
        )}
      </LoadingRegion>
      <ConfirmDialog
        open={leaving}
        onOpenChange={setLeaving}
        title="프로필 수정 나가기"
        message="저장하지 않은 내용이 사라져요"
        action="저장하지 않고 나가기"
        variant="destructive-fill"
        onConfirm={() => {
          setLeaving(false);
          leave();
        }}
      />
    </AppShell>
  );
}
