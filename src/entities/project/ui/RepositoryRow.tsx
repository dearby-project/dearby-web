'use client';

import type { ReactNode } from 'react';
import {
  Icon,
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
  TextSkeleton,
} from '@dearby/design-system';
import { contributionLabel, repositoryRoleLabel } from '../lib/label';
import type { Repository } from '../model/types';

/**
 * GitHub 저장소 행(시안 ㉙-u7, 묶음 목록 안): GitHub 로고 · 소유자/저장소, 아래에 내 역할("소유자 · 확인됨", 서버가 정한 값)과
 * 내 기여 수("내 커밋 128 · PR 12 · 이슈 5 · 11월 10일 기준", 시안에 없어 캡션 글자로). 역할 · 숫자가 없으면 그 줄은 없다.
 * 로고는 그 저장소로 잇는 곳에만 쓰므로(디자인 시스템 "서비스 로고") 저장소 부분은 GitHub 저장소를 새 탭으로 연다.
 * 폼에서는 세는 동안(counting) 숫자 자리에 스켈레톤을, 세었는데 하나도 얻지 못했으면(uncounted) "세지 못함"을 보인다.
 * end는 오른쪽 동작(폼의 빼기 등)
 */
export function RepositoryRow({
  repository,
  counting,
  uncounted,
  end,
}: {
  repository: Repository;
  counting?: boolean;
  uncounted?: boolean;
  end?: ReactNode;
}) {
  const role = repositoryRoleLabel(repository);
  const counts = contributionLabel(repository, repository.countedAt);
  return (
    <Item>
      <a
        href={`https://github.com/${repository.fullName}`}
        target="_blank"
        rel="noopener noreferrer"
        className="flex min-w-0 flex-1 items-center gap-3 py-1"
      >
        <ItemMedia className="size-[34px] [&_svg]:size-[22px]">
          <Icon name="github" />
        </ItemMedia>
        <ItemContent>
          <ItemTitle>{repository.fullName}</ItemTitle>
          {role && <ItemDescription>{role}</ItemDescription>}
          {counting ? (
            <TextSkeleton variant="caption" className="w-36" />
          ) : counts ? (
            <ItemDescription className="whitespace-normal">
              {counts}
            </ItemDescription>
          ) : (
            uncounted && <ItemDescription>세지 못함</ItemDescription>
          )}
        </ItemContent>
      </a>
      {end && <ItemActions>{end}</ItemActions>}
    </Item>
  );
}
