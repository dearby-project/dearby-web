'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@dearby/design-system';
import {
  MODE_KINDS,
  useManagedProgram,
  type Program,
  type ProgramMode,
} from '@/entities/program';
import { ProgramForm, useProgramForm } from '@/features/open-program';
import { cameFromApp, startNavigation } from '@/shared/lib';
import { ConfirmDialog, LoadError, LoadingRegion } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';
import { ProgramFormSkeleton } from './skeletons';

const FORM_ID = 'program-form';

const TITLE: Record<ProgramMode, string> = {
  PROGRAM: '프로그램 만들기',
  EVENT: '이벤트 만들기',
};

/**
 * 프로그램 만들기 · 수정 화면(시안 ㉙-b2 · L②-d, /open/program · /open/programs/{id}). 저장은 화면 머리 오른쪽 버튼이고,
 * 저장하면 그 프로그램 화면으로 바꿔 간다(뒤로 가면 이 폼이 아니라 그 앞 화면). 저장하지 않은 입력이 있으면 뒤로 가기에서 한 번 묻는다
 */
function FormScreen({
  title,
  mode,
  program,
}: {
  title: string;
  mode: ProgramMode;
  program?: Program;
}) {
  const router = useRouter();
  const [leaving, setLeaving] = useState(false);
  const form = useProgramForm({
    program,
    kind: MODE_KINDS[mode][0],
    onSaved: ({ id }) => {
      const href = `/programs/${id}`;
      startNavigation(href);
      router.replace(href);
      // 수정이면 같은 주소의 서버 컴포넌트가 앞에 받아 둔 값을 버린다
      if (program) router.refresh();
    },
  });
  const leave = () => {
    if (cameFromApp()) return router.back();
    const href = program ? `/programs/${program.id}` : '/open';
    startNavigation(href);
    router.push(href);
  };
  return (
    <AppShell
      title={title}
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
          disabled={form.invalid || form.saving || form.preparing}
          aria-busy={form.saving || undefined}
        >
          저장
        </Button>
      }
    >
      <ProgramForm id={FORM_ID} form={form} mode={mode} />
      <ConfirmDialog
        open={leaving}
        onOpenChange={setLeaving}
        title={`${title} 나가기`}
        message="저장하지 않은 내용이 사라져요"
        action="저장하지 않고 나가기"
        variant="destructive-fill"
        onConfirm={leave}
      />
    </AppShell>
  );
}

/** 만들기: 개설 시작에서 고른 목록(프로그램 · 이벤트)의 종류만 고른다 */
export function NewProgramPage({ mode }: { mode: ProgramMode }) {
  return <FormScreen title={TITLE[mode]} mode={mode} />;
}

/** 수정: 운영하는 사람의 토큰으로 받는다(숨긴 프로그램도 열린다). 권한이 없으면 서버가 저장을 403으로 막는다 */
export function EditProgramPage({ id }: { id: string }) {
  const { data: program, error, refetch } = useManagedProgram(id);
  if (program)
    return (
      <FormScreen title="프로그램 수정" mode={program.mode} program={program} />
    );
  return (
    <AppShell title="프로그램 수정">
      {error ? (
        <LoadError
          message="프로그램을 불러오지 못했어요"
          onRetry={() => void refetch()}
        />
      ) : (
        <LoadingRegion loading>
          <ProgramFormSkeleton />
        </LoadingRegion>
      )}
    </AppShell>
  );
}
