'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Button,
  Icon,
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
  ListRow,
  Thumbnail,
} from '@dearby/design-system';
import { useManagedActivity, type ActivityRecord } from '@/entities/activity';
import { thumbOf, useProgramPermissions } from '@/entities/program';
import {
  EditActivityForm,
  useEditActivityForm,
} from '@/features/open-activity';
import { cameFromApp, startNavigation } from '@/shared/lib';
import { ConfirmDialog, LoadError, LoadingRegion } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';
import { ActivityFormSkeleton } from './skeletons';

const FORM_ID = 'edit-activity-form';
const TITLE = '활동 고치기';

function OwnerLine({ activity }: { activity: ActivityRecord }) {
  const { program } = activity;
  return (
    <ItemGroup>
      <Item size="sm">
        <ItemMedia>
          <Thumbnail thumb={thumbOf(program)} size="sm" />
        </ItemMedia>
        <ItemContent>
          <ItemTitle>{program.name}</ItemTitle>
          <ItemDescription>
            {program.mode === 'EVENT' ? '이벤트' : '프로그램'}
          </ItemDescription>
        </ItemContent>
      </Item>
    </ItemGroup>
  );
}

function FormScreen({ activity }: { activity: ActivityRecord }) {
  const router = useRouter();
  const [leaving, setLeaving] = useState(false);
  const href = `/activities/${activity.id}`;
  const form = useEditActivityForm({
    activity,
    // 고친 회차의 상세로 바꿔 간다(뒤로 가면 이 폼이 아니라 그 앞 화면)
    onSaved: () => {
      startNavigation(href);
      router.replace(href);
    },
  });
  const program = useProgramPermissions(activity.programId);
  const canEditProgram =
    program.data?.founder || program.data?.permissions.includes('program.edit');
  const leave = () => {
    if (cameFromApp()) return router.back();
    startNavigation(href);
    router.push(href);
  };
  const programHref = `/open/programs/${activity.programId}`;
  return (
    <AppShell
      title={TITLE}
      back={{
        onClick: () => (form.unsaved ? setLeaving(true) : leave()),
        disabled: form.saving,
      }}
      floating={
        <Button
          type="submit"
          form={FORM_ID}
          size="lg"
          block
          className="h-14 rounded-full"
          disabled={Boolean(form.problem) || form.saving || !form.unsaved}
          aria-busy={form.saving || undefined}
        >
          저장
        </Button>
      }
    >
      <EditActivityForm
        id={FORM_ID}
        form={form}
        owner={<OwnerLine activity={activity} />}
        programLink={
          canEditProgram && (
            <ItemGroup>
              <ListRow
                title="프로그램 소개"
                subtitle="소개 글 · 태그 · 커버는 프로그램에서 고쳐요"
                trailing={<Icon name="chevronRight" className="size-4" />}
                onClick={() => {
                  startNavigation(programHref);
                  router.push(programHref);
                }}
              />
            </ItemGroup>
          )
        }
      />
      <ConfirmDialog
        open={leaving}
        onOpenChange={setLeaving}
        title={`${TITLE} 나가기`}
        message="저장하지 않은 내용이 사라져요"
        action="저장하지 않고 나가기"
        variant="destructive-fill"
        onConfirm={leave}
      />
    </AppShell>
  );
}

/**
 * 활동 고치기(/open/activities/{id}/edit, 로그인해야 열린다). 회차 상세 ⋯ › 활동 고치기로 온다.
 * 활동은 호스트의 토큰으로 새로 받는다(숨긴 프로그램의 활동, 가린 트랙 일정도 모두). 받은 값을 통째로 되돌려 보내므로 캐시를 쓰지 않는다
 */
export function EditActivityPage({ id }: { id: string }) {
  const { data, error, refetch, isFetching } = useManagedActivity(id);
  // 새로 받은 값 하나로 폼을 연다(저장한 뒤 다시 받는 동안 폼이 사라지지 않게 붙들어 둔다)
  const [loaded, setLoaded] = useState<ActivityRecord | null>(null);
  if (!loaded && data && !isFetching) setLoaded(data);
  if (loaded) return <FormScreen activity={loaded} />;
  return (
    <AppShell title={TITLE}>
      {error ? (
        <LoadError
          message="활동을 불러오지 못했어요"
          onRetry={() => void refetch()}
        />
      ) : (
        <LoadingRegion loading>
          <ActivityFormSkeleton />
        </LoadingRegion>
      )}
    </AppShell>
  );
}
