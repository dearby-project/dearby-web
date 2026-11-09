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

const ROLES: RepositoryRole[] = ['OWNER', 'CONTRIBUTOR'];

/**
 * GitHub 저장소 추가 시트: 소유자/저장소와 내 역할(소유자·기여자). 형식은 서버와 같은 규칙으로 먼저 보고,
 * 이미 넣은 저장소(대소문자 무시)는 넣지 않는다. 저장소가 있는지 확인하는 일(GitHub 연결)은 2단계다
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
  onAdd: (repository: Repository) => void;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <AdaptiveSheetContent title="저장소 추가">
        {/* 닫으면 내용이 사라져 다시 열 때 빈 칸부터 시작한다 */}
        <RepositoryAddForm
          added={added}
          onAdd={(repository) => {
            onAdd(repository);
            onOpenChange(false);
          }}
        />
      </AdaptiveSheetContent>
    </Sheet>
  );
}

function RepositoryAddForm({
  added,
  onAdd,
}: {
  added: string[];
  onAdd: (repository: Repository) => void;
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
