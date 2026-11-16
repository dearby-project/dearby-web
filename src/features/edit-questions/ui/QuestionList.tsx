'use client';

import {
  Alert,
  AlertDescription,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Icon,
  ItemGroup,
  ListRow,
  Svg,
  Text,
} from '@dearby/design-system';
import { KIND_NAMES } from '@/entities/participation';
import { MORE_ICON } from '@/shared/ui';
import type { QuestionDraft } from '../lib/draft';
import type { QuestionsEditor } from '../model/questions-editor';

/** 질문 줄의 보조 글: 종류 · 필수 · 선택지 수 · 잠김(신청을 받은 뒤의 받은 질문) */
function metaText(question: QuestionDraft, locked: boolean) {
  const options = question.options.filter((option) => option.trim()).length;
  return [
    KIND_NAMES[question.kind],
    question.required && '필수',
    options > 0 && `선택지 ${options}개`,
    locked && '잠김',
  ]
    .filter(Boolean)
    .join(' · ');
}

/**
 * 지원서 질문 목록(호스트): 번호 · 질문 · 종류 줄. 줄을 누르면 질문 시트, 오른쪽 ⋯에 위로 · 아래로 옮기기(끌기 틀이 디자인 시스템에 없다).
 * 끝에 "질문 추가"(30개까지). 신청을 받은 뒤(locked)에는 위에 그 안내를 두고, 받은 질문 줄에 "잠김"을 붙인다
 */
export function QuestionList({ editor }: { editor: QuestionsEditor }) {
  const { questions } = editor;
  return (
    <div className="flex flex-col gap-4 pt-2">
      <Text as="p" variant="body" tone="muted">
        신청할 때 지원자가 답해요. 답은 지원자 본인과 이 활동을 운영하는 사람만
        봐요
      </Text>
      {editor.locked && (
        <Alert>
          <Icon name="lock" />
          <AlertDescription>
            신청을 받기 시작해서 지금 질문은 고치거나 지울 수 없어요. 순서를
            바꾸거나 새 질문을 더할 수 있어요
          </AlertDescription>
        </Alert>
      )}
      <ItemGroup aria-label="지원서 질문">
        {questions.map((question, index) => {
          const locked = editor.isLocked(question.key);
          return (
            <ListRow
              key={question.key}
              media={
                <Text
                  as="span"
                  variant="badge"
                  tone="inherit"
                  aria-hidden
                  className="grid size-[22px] place-items-center rounded-full bg-accent text-mint-foreground"
                >
                  {index + 1}
                </Text>
              }
              title={
                <>
                  <span className="sr-only">{index + 1}번 질문, </span>
                  {question.title}
                </>
              }
              subtitle={metaText(question, locked)}
              onClick={() => editor.edit(question)}
              action={
                questions.length > 1 && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        type="button"
                        variant="plain"
                        size="icon-sm"
                        aria-label={`${index + 1}번 질문 순서 바꾸기`}
                      >
                        <Svg src={MORE_ICON} />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        disabled={index === 0}
                        onSelect={() => editor.move(question.key, -1)}
                      >
                        위로 옮기기
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        disabled={index === questions.length - 1}
                        onSelect={() => editor.move(question.key, 1)}
                      >
                        아래로 옮기기
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )
              }
            />
          );
        })}
        {editor.canAdd && (
          <ListRow
            add
            icon="addCircle"
            title="질문 추가"
            onClick={editor.add}
          />
        )}
      </ItemGroup>
      {questions.length === 0 && (
        <Text as="p" variant="caption" tone="muted">
          질문이 없으면 이름 · 핸들 · 사진만으로 신청해요
        </Text>
      )}
    </div>
  );
}
