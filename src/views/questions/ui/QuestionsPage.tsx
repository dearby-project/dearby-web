'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Button,
  ButtonGroup,
  Empty,
  EmptyHeader,
  EmptyTitle,
  Skeleton,
  Text,
} from '@dearby/design-system';
import { useActivity } from '@/entities/activity';
import {
  QuestionList,
  QuestionSheet,
  useQuestionsEditor,
} from '@/features/edit-questions';
import { cameFromApp, startNavigation } from '@/shared/lib';
import { ConfirmDialog, LoadError, LoadingRegion } from '@/shared/ui';
import { AppShell, focusScreenTitle } from '@/widgets/app-shell';

/** 지원서 화면의 자리: 안내 줄과 질문 묶음 */
export function QuestionsSkeleton() {
  return (
    <div className="flex flex-col gap-4 pt-2">
      <Skeleton className="h-5 w-3/4" />
      <Skeleton className="h-[176px] w-full rounded-xl" />
    </div>
  );
}

/**
 * 호스트의 지원서 질문 화면(/open/activities/{id}/questions, 로그인해야 열린다). 회차 상세의 ⋯ › 지원서 질문으로 온다(앱 참여 활동에서 activity.edit).
 * 위에 회차 이름, 아래 질문 목록과 질문 시트(features/edit-questions). 바꾼 게 있으면 탭 막대 위에 "변경 되돌리기" · "저장" 막대가 뜨고(프로필 수정과 같은 모양),
 * 저장하지 않고 뒤로 가면 한 번 묻는다. 권한이 없으면 서버가 저장을 403으로 막는다(보기는 누구나 된다)
 */
export function QuestionsPage({ id }: { id: string }) {
  const router = useRouter();
  const { data: activity } = useActivity(id);
  const editor = useQuestionsEditor(id);
  const [leaving, setLeaving] = useState(false);
  const leave = () => {
    if (cameFromApp()) return router.back();
    const href = `/activities/${id}`;
    startNavigation(href);
    router.push(href);
  };
  const editingLocked =
    editor.editing !== null &&
    !editor.editing.isNew &&
    editor.isLocked(editor.editing.value.key);
  return (
    <AppShell
      title="지원서 질문"
      back={{
        onClick: () => (editor.changed ? setLeaving(true) : leave()),
        disabled: editor.saving,
      }}
      floating={
        editor.changed && (
          <ButtonGroup
            variant="glass"
            className="h-16 w-full gap-2 px-2 transition-[translate,opacity] duration-200 ease-out-soft starting:translate-y-4 starting:opacity-0 motion-reduce:transition-none"
          >
            <Button
              type="button"
              variant="plain"
              className="rounded-full"
              disabled={editor.saving}
              onClick={() => {
                focusScreenTitle();
                editor.revert();
              }}
            >
              변경 되돌리기
            </Button>
            <Button
              type="button"
              className="flex-1 rounded-full"
              disabled={editor.saving}
              aria-busy={editor.saving || undefined}
              onClick={editor.submit}
            >
              저장
            </Button>
          </ButtonGroup>
        )
      }
    >
      {activity && (
        <Text as="p" variant="caption" tone="muted" className="truncate pt-1">
          {activity.name}
        </Text>
      )}
      <LoadingRegion loading={editor.loading}>
        {editor.forbidden ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>이 활동의 지원서를 볼 수 없어요</EmptyTitle>
            </EmptyHeader>
          </Empty>
        ) : editor.failed ? (
          <LoadError
            message="지원서를 불러오지 못했어요"
            onRetry={editor.retry}
          />
        ) : editor.loading ? (
          <QuestionsSkeleton />
        ) : (
          <>
            {editor.saveError && (
              <Text
                as="p"
                variant="caption"
                tone="destructive"
                role="alert"
                className="pt-2"
              >
                {editor.saveError}
              </Text>
            )}
            <QuestionList editor={editor} />
          </>
        )}
      </LoadingRegion>
      <QuestionSheet
        editing={editor.editing}
        locked={editingLocked}
        onClose={editor.close}
        onApply={editor.apply}
        onRemove={editor.remove}
      />
      <ConfirmDialog
        open={leaving}
        onOpenChange={setLeaving}
        title="저장하지 않고 나갈까요"
        message="바꾼 질문은 지워져요"
        action="나가기"
        variant="destructive-fill"
        onConfirm={() => {
          setLeaving(false);
          leave();
        }}
      />
    </AppShell>
  );
}
