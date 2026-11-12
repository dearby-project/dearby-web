'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Button,
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
  Thumbnail,
} from '@dearby/design-system';
import { useActivity, type ActivityRecord } from '@/entities/activity';
import { thumbOf, useManagedProgram, type Program } from '@/entities/program';
import {
  ActivityForm,
  useActivityForm,
  type CopyItems,
} from '@/features/open-activity';
import { cameFromApp, startNavigation } from '@/shared/lib';
import { ConfirmDialog, LoadError, LoadingRegion } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';
import { ActivityFormSkeleton } from './skeletons';

const FORM_ID = 'activity-form';
const TITLE = '활동 만들기';

/** 맨 위 소속 줄(시안 ㉙-c): 프로그램 썸네일 · 이름과 목록 이름(프로그램 · 이벤트) */
function OwnerLine({ program }: { program: Program }) {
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

function FormScreen({
  program,
  source,
  include,
}: {
  program: Program;
  source?: ActivityRecord;
  include: CopyItems;
}) {
  const router = useRouter();
  const [leaving, setLeaving] = useState(false);
  const form = useActivityForm({
    programId: program.id,
    source,
    withCapacity: include.capacity,
    withSchedules: include.schedules,
    // 연 회차의 상세로 바꿔 간다(뒤로 가면 이 폼이 아니라 그 앞 화면)
    onSaved: ({ id }) => {
      const href = `/activities/${id}`;
      startNavigation(href);
      router.replace(href);
    },
  });
  const leave = () => {
    if (cameFromApp()) return router.back();
    const href = `/programs/${program.id}`;
    startNavigation(href);
    router.push(href);
  };
  return (
    <AppShell
      title={TITLE}
      back={{
        onClick: () => (form.unsaved ? setLeaving(true) : leave()),
        disabled: form.saving,
      }}
      // 저장은 탭 막대 위에 떠 있는 버튼(좁은 화면에서 머리에 두면 제목이 꺾인다)
      floating={
        <Button
          type="submit"
          form={FORM_ID}
          size="lg"
          block
          className="h-14 rounded-full"
          disabled={Boolean(form.problem) || form.saving}
          aria-busy={form.saving || undefined}
        >
          열기
        </Button>
      }
    >
      <ActivityForm
        id={FORM_ID}
        form={form}
        owner={<OwnerLine program={program} />}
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
 * 활동(회차) 만들기(시안 ㉙-c, /open/programs/{id}/activity). from이 있으면 새 회차 열기의 복제(그 회차를 받아 이름 · 장소와,
 * include에 따라 일정, 참여 방식 · 정원 · 최소 인원을 옮긴다). 프로그램은 운영하는 사람의 토큰으로 받는다(숨긴 프로그램도 열린다)
 */
export function ActivityFormPage({
  programId,
  from,
  include,
}: {
  programId: string;
  from?: string;
  include: CopyItems;
}) {
  const program = useManagedProgram(programId);
  const source = useActivity(from ?? '', { enabled: Boolean(from) });
  const sourceReady = !from || source.data !== undefined;
  if (program.data && sourceReady)
    return (
      <FormScreen
        program={program.data}
        source={from ? source.data : undefined}
        include={include}
      />
    );
  const failed = program.error ?? (from ? source.error : null);
  return (
    <AppShell title={TITLE}>
      {failed ? (
        <LoadError
          message="불러오지 못했어요"
          onRetry={() => {
            void program.refetch();
            if (from) void source.refetch();
          }}
        />
      ) : (
        <LoadingRegion loading>
          <ActivityFormSkeleton />
        </LoadingRegion>
      )}
    </AppShell>
  );
}
