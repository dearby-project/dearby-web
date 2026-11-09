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
} from '@dearby/design-system';
import { REPOSITORY_ROLE_LABEL } from '../lib/label';
import type { Repository } from '../model/types';

/**
 * GitHub 저장소 행(시안 ㉙-u7, 묶음 목록 안): GitHub 로고 · 소유자/저장소 · 내 역할. 확인 표시는 GitHub 연결 확인(2단계) 뒤에 붙인다.
 * 로고는 그 저장소로 잇는 곳에만 쓰므로(디자인 시스템 "서비스 로고") 저장소 부분은 GitHub 저장소를 새 탭으로 연다.
 * end는 오른쪽 동작(폼의 빼기 등)
 */
export function RepositoryRow({
  repository,
  end,
}: {
  repository: Repository;
  end?: ReactNode;
}) {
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
          <ItemDescription>
            {REPOSITORY_ROLE_LABEL[repository.repositoryRole]}
          </ItemDescription>
        </ItemContent>
      </a>
      {end && <ItemActions>{end}</ItemActions>}
    </Item>
  );
}
