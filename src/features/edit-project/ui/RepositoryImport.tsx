'use client';

import { useRef } from 'react';
import {
  Button,
  Icon,
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  Skeleton,
  Text,
  TextSkeleton,
} from '@dearby/design-system';
import type { GitHubRepository } from '@/entities/project';
import { LoadingRegion, StatusText } from '@/shared/ui';
import { GITHUB_APP_INSTALL_URL } from '../config';
import { sameName } from '../lib/github-repositories';
import { useGitHubImport, useRepositoryPicker } from '../model/github-import';
import { ImportButton, ImportNotice } from './ImportButton';
import { PickList, PickRow } from './PickList';

/** GitHub 창을 다녀오는 동안의 안내와 그만두기. 알림 영역이 먼저 있어야 읽히므로 기다리지 않을 때도 그려 둔다 */
function PopupWait({
  waiting,
  onCancel,
}: {
  waiting: boolean;
  onCancel: () => void;
}) {
  return (
    // 기다리지 않을 때는 줄이 간격을 차지하지 않게 한다(알림 영역은 그대로 둔다)
    <div
      className={
        waiting ? 'flex items-center justify-between gap-2 px-1' : 'contents'
      }
    >
      <StatusText className="px-0">
        {waiting ? 'GitHub 창에서 계속해 주세요' : null}
      </StatusText>
      {waiting && (
        <Button type="button" variant="plain" size="sm" onClick={onCancel}>
          그만두기
        </Button>
      )}
    </div>
  );
}

/**
 * 저장소 추가 시트 맨 위의 가져오기 버튼(#79). GitHub가 연결돼 있으면 "GitHub Repository 가져오기"로 바로 목록을 열고,
 * 아니면 "GitHub 연결하고 가져오기"로 연결한 뒤 목록을 연다(폼을 떠나지 않아 입력이 남는다). 새로 연결한 GitHub는 프로필에서 비공개로 시작한다.
 * 흐름은 model의 useGitHubImport. 내 프로필을 아직 모르거나, 연결하지 않았는데 OAuth 앱 Client ID가 없거나, 서버가 꺼 두었으면 그리지 않는다
 */
export function GitHubImport({ onOpen }: { onOpen: () => void }) {
  const github = useGitHubImport(onOpen);
  if (!github) return null;
  const { hidden, notice } = github;
  return (
    (!hidden || notice) && (
      <div className="flex flex-col gap-2">
        {!hidden && (
          <ImportButton
            provider="github"
            pending={github.pending}
            onClick={github.open}
          >
            {github.label}
          </ImportButton>
        )}
        {!hidden && (
          <PopupWait waiting={github.waiting} onCancel={github.cancel} />
        )}
        <ImportNotice>{notice}</ImportNotice>
      </div>
    )
  );
}

/**
 * GitHub 저장소 고르기: 연결한 계정의 공개 저장소(최근 push 순, 100개씩 더 보기)를 먼저 보이고,
 * GitHub App 설정이 있으면 "비공개 · 조직 저장소 더 가져오기"로 인가를 받아 사용자가 내어 준 저장소를 맨 위에 합친다(이름이 같으면 한 번만).
 * 여러 개를 골라 한 번에 넣는다. 내 역할은 고르지 않는다(서버가 저장할 때 정한다). 비공개 저장소는 자물쇠로 표시한다.
 * 위 검색 칸은 소유자/저장소에 든 글자로 거른다. 이미 넣은 저장소(대소문자 무시)는 고른 채로 막고, 남은 자리(10개 상한)까지만 고를 수 있다.
 * 내어 준 저장소가 없으면 설치 화면을 팝업으로 연다(#95). 흐름은 model의 useRepositoryPicker
 */
export function RepositoryPicker({
  added,
  onAdd,
  onBack,
}: {
  added: string[];
  onAdd: (repositories: GitHubRepository[]) => void;
  onBack: () => void;
}) {
  const moreButton = useRef<HTMLButtonElement>(null);
  const picker = useRepositoryPicker({ added, onAdd, moreButton });
  const { appHidden, notice, offerInstall, picked } = picker;

  return (
    <form onSubmit={picker.submit} className="flex min-h-0 flex-col gap-4 pt-2">
      <LoadingRegion
        loading={picker.loading}
        className="flex min-h-0 flex-col gap-3"
      >
        {picker.loading ? (
          <RepositoryListSkeleton />
        ) : (
          <>
            {picker.listError && (
              <div className="flex flex-col items-start gap-2">
                <ImportNotice>{picker.listError}</ImportNotice>
                <Button
                  type="button"
                  variant="mint"
                  size="sm"
                  onClick={picker.retry}
                >
                  다시 시도
                </Button>
              </div>
            )}
            {picker.items.length > 0 && (
              <RepositorySearch
                value={picker.query}
                onChange={picker.setQuery}
              />
            )}
            {picker.items.length > 0 ? (
              <PickList
                heading={`넣을 저장소를 골라 주세요(${picker.remaining}개까지)`}
                remaining={picker.remaining}
                full={picker.full}
              >
                {picker.visible.map((repository) => (
                  <PickRow
                    key={repository.fullName}
                    title={repository.fullName}
                    mark={
                      repository.private && (
                        <Icon
                          name="lock"
                          label="비공개"
                          className="ml-1 inline-block size-3.5 align-[-2px] text-muted-foreground"
                        />
                      )
                    }
                    description={repository.fork ? '포크' : undefined}
                    checked={picker.isChosen(repository.fullName)}
                    added={added.some((name) =>
                      sameName(name, repository.fullName),
                    )}
                    full={picker.full}
                    onCheckedChange={(checked) =>
                      picker.choose(repository.fullName, checked)
                    }
                  />
                ))}
              </PickList>
            ) : (
              !picker.listError && (
                <Text variant="caption" tone="muted" className="px-1">
                  가져올 공개 저장소가 없어요
                </Text>
              )
            )}
            <StatusText>{picker.searchStatus}</StatusText>
            {picker.hasNextPage && (
              <Button
                type="button"
                variant="mint"
                size="sm"
                className="self-start"
                disabled={picker.fetchingNextPage}
                aria-busy={picker.fetchingNextPage || undefined}
                onClick={picker.fetchNextPage}
              >
                {picker.fetchingNextPage ? '불러오는 중' : '저장소 더 보기'}
              </Button>
            )}
            {picker.nextPageError && (
              <ImportNotice>{picker.nextPageError}</ImportNotice>
            )}
          </>
        )}
      </LoadingRegion>
      {(!appHidden || notice) && (
        <div className="flex flex-col gap-2">
          {!appHidden && (
            <ImportButton
              ref={moreButton}
              provider="github"
              pending={picker.morePending}
              onClick={picker.importMore}
            >
              {picker.moreLabel}
            </ImportButton>
          )}
          {!appHidden && (
            <PopupWait waiting={picker.waiting} onCancel={picker.cancel} />
          )}
          <ImportNotice>{notice}</ImportNotice>
          {!appHidden && (
            <div
              className={
                offerInstall ? 'flex flex-col items-start gap-1' : 'contents'
              }
            >
              <StatusText>{picker.installStatus}</StatusText>
              {offerInstall &&
                (picker.installBlocked ? (
                  // 팝업이 막혔으면 새 탭으로 연다. 이때는 state가 없어 돌아온 code를 쓰지 않고 다시 가져오기로 안내한다
                  <Button asChild variant="link" size="auto" className="px-1">
                    <a
                      href={GITHUB_APP_INSTALL_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      GitHub에서 저장소 고르기
                    </a>
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="link"
                    size="auto"
                    className="px-1"
                    disabled={picker.morePending}
                    onClick={picker.install}
                  >
                    GitHub에서 저장소 고르기
                  </Button>
                ))}
            </div>
          )}
        </div>
      )}
      <div className="flex flex-col gap-2">
        <Button type="submit" size="lg" block disabled={picked.length === 0}>
          {picked.length > 0 ? `${picked.length}개 추가` : '추가'}
        </Button>
        <Button type="button" variant="plain" block onClick={onBack}>
          직접 입력하기
        </Button>
      </div>
    </form>
  );
}

/** 저장소 검색 칸(디자인 시스템 SearchBar.Input과 같은 조립: InputGroup · 검색 아이콘 · 입력. 그 부품은 값을 받지 않아 직접 조립한다) */
function RepositorySearch({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <InputGroup>
      <InputGroupAddon>
        <Icon name="search" />
      </InputGroupAddon>
      {/* type="search"는 브라우저가 디자인 시스템과 다른 지우기 단추를 그려 쓰지 않는다(SearchBar.Input도 type이 없다) */}
      <InputGroupInput
        value={value}
        onChange={(event) => onChange(event.target.value)}
        // Enter가 고르기 폼을 보내지 않게 한다
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.preventDefault();
        }}
        placeholder="저장소 검색"
        aria-label="저장소 검색"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        enterKeyHint="search"
      />
    </InputGroup>
  );
}

/** 저장소 목록을 기다리는 동안(고르는 줄과 같은 높이 세 줄) */
function RepositoryListSkeleton() {
  return (
    <div
      aria-hidden
      className="flex flex-col divide-y divide-border overflow-hidden rounded-md bg-card dark:bg-transparent dark:border dark:border-border"
    >
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex h-11 items-center gap-3 px-4">
          <Skeleton className="size-[22px] shrink-0 rounded-sm" />
          <TextSkeleton variant="body" className="w-40" />
        </div>
      ))}
    </div>
  );
}
