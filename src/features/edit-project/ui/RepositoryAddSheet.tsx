'use client';

import { useState, type FormEvent } from 'react';
import {
  Button,
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  Label,
  Segmented,
  Sheet,
  Text,
} from '@dearby/design-system';
import {
  isRepositoryName,
  REPOSITORY_ROLE_LABEL,
  type Repository,
  type RepositoryRole,
} from '@/entities/project';
import { AdaptiveSheetContent } from '@/shared/ui';
import {
  GitHubImport,
  RepositoryPicker,
  type ImportedRepository,
} from './RepositoryImport';

const ROLES: RepositoryRole[] = ['OWNER', 'CONTRIBUTOR'];

/**
 * GitHub 저장소 추가 시트: 소유자/저장소와 내 역할(소유자·기여자). 형식은 서버와 같은 규칙으로 먼저 보고,
 * 이미 넣은 저장소(대소문자 무시)는 넣지 않는다. 직접 넣은 저장소가 있는지는 확인하지 않는다.
 * 맨 위 가져오기 버튼(#79)은 연결한 GitHub 계정의 저장소 목록을 같은 시트에서 열어 여러 개를 골라 넣는다.
 * 가져온 저장소는 날짜(만든 날 · 마지막 push)가 함께 와 작업 기간 제안에 쓰인다
 */
export function RepositoryAddSheet({
  open,
  onOpenChange,
  added,
  onAdd,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  added: string[];
  /** 직접 넣은 저장소는 날짜가 없다 */
  onAdd: (repositories: (Repository | ImportedRepository)[]) => void;
}) {
  // GitHub에서 가져온 목록에서 고르는 중인지
  const [picking, setPicking] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setPicking(false);
  }
  const add = (repositories: (Repository | ImportedRepository)[]) => {
    onAdd(repositories);
    onOpenChange(false);
  };
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <AdaptiveSheetContent title="저장소 추가">
        {/* 닫으면 내용이 사라져 다시 열 때 빈 칸부터 시작한다 */}
        {picking ? (
          <RepositoryPicker
            added={added}
            onAdd={add}
            onBack={() => setPicking(false)}
          />
        ) : (
          <RepositoryAddForm
            added={added}
            onAdd={(repository) => add([repository])}
            onImport={() => setPicking(true)}
          />
        )}
      </AdaptiveSheetContent>
    </Sheet>
  );
}

function RepositoryAddForm({
  added,
  onAdd,
  onImport,
}: {
  added: string[];
  onAdd: (repository: Repository) => void;
  onImport: () => void;
}) {
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<RepositoryRole>('OWNER');
  const value = fullName.trim();
  const problem = !value
    ? null
    : !isRepositoryName(value)
      ? '소유자/저장소 모양으로 넣어 주세요'
      : added.some((name) => name.toLowerCase() === value.toLowerCase())
        ? '이미 넣은 저장소예요'
        : null;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (value && !problem) onAdd({ fullName: value, repositoryRole: role });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4 pt-2">
      <GitHubImport onOpen={onImport} />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="repository-name" className="px-1">
          저장소
        </Label>
        <InputGroup>
          <InputGroupAddon>github.com/</InputGroupAddon>
          <InputGroupInput
            id="repository-name"
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            maxLength={140}
            placeholder="소유자/저장소"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            autoFocus
            aria-invalid={problem !== null}
            aria-describedby="repository-name-note"
          />
        </InputGroup>
        <Text
          id="repository-name-note"
          variant="caption"
          tone="destructive"
          className="px-1"
          aria-live="polite"
        >
          {problem}
        </Text>
      </div>
      <div className="flex flex-col gap-1.5">
        <Text variant="caption" tone="muted" className="px-1">
          내 역할
        </Text>
        <Segmented
          label="내 역할"
          items={ROLES}
          labels={REPOSITORY_ROLE_LABEL}
          value={role}
          onChange={setRole}
        />
      </div>
      <Button type="submit" size="lg" block disabled={!value || !!problem}>
        추가
      </Button>
    </form>
  );
}
