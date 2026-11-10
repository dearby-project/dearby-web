'use client';

import { useEffect, useState, type FormEvent } from 'react';
import {
  Button,
  Icon,
  Segmented,
  Skeleton,
  Text,
  TextSkeleton,
} from '@dearby/design-system';
import { useConnectGitHub, useMyProfile } from '@/entities/profile';
import {
  REPOSITORY_ROLE_LABEL,
  useGitHubRepositories,
  useImportGitHubRepositories,
  type GitHubRepository,
  type RepositoryRole,
} from '@/entities/project';
import { ApiError } from '@/shared/api';
import { LoadingRegion } from '@/shared/ui';
import {
  GITHUB_APP_CLIENT_ID,
  GITHUB_APP_NAME,
  GITHUB_CLIENT_ID,
  MAX_ITEMS,
} from '../config';
import {
  connectErrorMessage,
  importErrorMessage,
  isImportDisabled,
} from '../model/import-errors';
import { useGitHubPopup } from '../model/popup';
import { ImportButton, ImportNotice } from './ImportButton';
import { PickList, PickRow } from './PickList';

const ROLES: RepositoryRole[] = ['OWNER', 'CONTRIBUTOR'];
const POPUP_BLOCKED =
  'GitHub 화면을 열지 못했어요. 팝업 차단을 풀고 다시 시도해 주세요';

/** GitHub 창을 다녀오는 동안의 안내와 그만두기 */
function PopupWait({ onCancel }: { onCancel: () => void }) {
  return (
    <div className="flex items-center justify-between gap-2 px-1">
      <Text variant="caption" tone="muted" role="status">
        GitHub 창에서 계속해 주세요
      </Text>
      <Button type="button" variant="plain" size="sm" onClick={onCancel}>
        그만두기
      </Button>
    </div>
  );
}

/**
 * 저장소 추가 시트 맨 위의 가져오기 버튼(#79). GitHub가 연결돼 있으면 "GitHub Repository 가져오기"로 바로 목록을 열고,
 * 아니면 "GitHub 연결하고 가져오기": 프로필 수정의 GitHub 연결과 같은 인가(같은 OAuth 앱 · 콜백 주소 · PKCE)를 팝업으로 받아
 * 연결한 뒤 목록을 연다(폼을 떠나지 않아 입력이 남는다). 새로 연결한 GitHub는 프로필에서 비공개로 시작한다.
 * 내 프로필을 아직 모르거나, 연결하지 않았는데 OAuth 앱 Client ID가 없거나, 서버가 꺼 두었으면 그리지 않는다
 */
export function GitHubImport({ onOpen }: { onOpen: () => void }) {
  const profile = useMyProfile();
  const connect = useConnectGitHub();
  const popup = useGitHubPopup();
  const [notice, setNotice] = useState<string | null>(null);
  const [disabled, setDisabled] = useState(() => isImportDisabled('github'));
  if (!profile.data) return null;
  const connected = profile.data.socialLinks.some(
    (link) => link.type === 'github' && link.username,
  );
  const hidden = disabled || (!connected && !GITHUB_CLIENT_ID);

  const connectAndOpen = async () => {
    setNotice(null);
    try {
      // GitHub에 로그인돼 있어도 연결할 계정을 고르게 한다(프로필 수정의 연결과 같다)
      const code = await popup.authorize(GITHUB_CLIENT_ID, {
        prompt: 'select_account',
      });
      if (!code) return;
      await connect.mutateAsync(code);
      onOpen();
    } catch (error) {
      setNotice(
        error instanceof ApiError || error instanceof TypeError
          ? connectErrorMessage(error)
          : POPUP_BLOCKED,
      );
      setDisabled(isImportDisabled('github'));
    }
  };

  return (
    (!hidden || notice) && (
      <div className="flex flex-col gap-2">
        {!hidden && (
          <ImportButton
            provider="github"
            pending={popup.waiting || connect.isPending}
            onClick={connected ? onOpen : connectAndOpen}
          >
            {connect.isPending
              ? 'GitHub 연결하는 중'
              : connected
                ? 'GitHub Repository 가져오기'
                : 'GitHub 연결하고 가져오기'}
          </ImportButton>
        )}
        {popup.waiting && <PopupWait onCancel={popup.cancel} />}
        <ImportNotice>{notice}</ImportNotice>
      </div>
    )
  );
}

/** 고른 저장소: 폼에 넣을 값(fullName · 역할)과 작업 기간 제안의 근거(저장하지 않는다) */
export type ImportedRepository = GitHubRepository & {
  repositoryRole: RepositoryRole;
};

const sameName = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/**
 * GitHub 저장소 고르기: 연결한 계정의 공개 저장소(최근 push 순, 100개씩 더 보기)를 먼저 보이고,
 * GitHub App 설정이 있으면 "비공개 · 조직 저장소 더 가져오기"로 인가를 받아 사용자가 내어 준 저장소를 맨 위에 합친다(이름이 같으면 한 번만).
 * 여러 개를 골라 한 번에 넣고, 역할은 내 저장소면 소유자 · 아니면 기여자로 채워 두고 고칠 수 있다. 비공개 저장소는 자물쇠로 표시한다.
 * 이미 넣은 저장소(대소문자 무시)는 고른 채로 막고, 남은 자리(10개 상한)까지만 고를 수 있다
 */
export function RepositoryPicker({
  added,
  onAdd,
  onBack,
}: {
  added: string[];
  onAdd: (repositories: ImportedRepository[]) => void;
  onBack: () => void;
}) {
  const list = useGitHubRepositories(true);
  const more = useImportGitHubRepositories();
  const popup = useGitHubPopup();
  // GitHub App으로 더 가져온 저장소(공개 목록에 없는 것만 보인다)
  const [granted, setGranted] = useState<GitHubRepository[] | null>(null);
  const [truncated, setTruncated] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [appHidden, setAppHidden] = useState(
    () =>
      !GITHUB_APP_CLIENT_ID ||
      !GITHUB_APP_NAME ||
      isImportDisabled('github-app'),
  );
  const [chosen, setChosen] = useState<string[]>([]);
  const [roles, setRoles] = useState<Record<string, RepositoryRole>>({});

  const listed = list.data?.pages.flatMap((page) => page.items) ?? [];
  const items = [
    ...(granted ?? []).filter(
      (repository) =>
        !listed.some((other) => sameName(other.fullName, repository.fullName)),
    ),
    ...listed,
  ];
  const remaining = MAX_ITEMS - added.length;
  const roleOf = (repository: GitHubRepository) =>
    roles[repository.fullName] ?? (repository.owned ? 'OWNER' : 'CONTRIBUTOR');
  const picked = items.filter((repository) =>
    chosen.includes(repository.fullName),
  );

  const importMore = async () => {
    setNotice(null);
    try {
      const code = await popup.authorize(GITHUB_APP_CLIENT_ID);
      if (!code) return;
      const result = await more.mutateAsync(code);
      setGranted(result.items);
      setTruncated(result.truncated === true);
    } catch (error) {
      setNotice(
        error instanceof ApiError || error instanceof TypeError
          ? importErrorMessage('github-app', error)
          : POPUP_BLOCKED,
      );
      setAppHidden(isImportDisabled('github-app'));
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (picked.length > 0)
      onAdd(
        picked.map((repository) => ({
          ...repository,
          repositoryRole: roleOf(repository),
        })),
      );
  };

  const listError = list.error && !list.data ? list.error : null;
  // 다른 곳에서 GitHub를 끊었으면 내 프로필을 다시 받아, 직접 입력으로 돌아갔을 때 버튼이 "연결하고 가져오기"가 되게 한다
  const disconnected =
    listError instanceof ApiError &&
    listError.code === 'SOCIAL_LINK_NOT_CONNECTED';
  const { refetch: refetchProfile } = useMyProfile();
  useEffect(() => {
    if (disconnected) void refetchProfile();
  }, [disconnected, refetchProfile]);

  return (
    <form onSubmit={submit} className="flex min-h-0 flex-col gap-4 pt-2">
      <LoadingRegion
        loading={list.isPending}
        className="flex min-h-0 flex-col gap-3"
      >
        {list.isPending ? (
          <RepositoryListSkeleton />
        ) : (
          <>
            {listError && (
              <div className="flex flex-col items-start gap-2">
                <ImportNotice>
                  {importErrorMessage('github', listError)}
                </ImportNotice>
                <Button
                  type="button"
                  variant="mint"
                  size="sm"
                  onClick={() => void list.refetch()}
                >
                  다시 시도
                </Button>
              </div>
            )}
            {items.length > 0 ? (
              <PickList
                heading={`넣을 저장소를 골라 주세요(${remaining}개까지)`}
              >
                {items.map((repository) => (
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
                    checked={chosen.includes(repository.fullName)}
                    added={added.some((name) =>
                      sameName(name, repository.fullName),
                    )}
                    full={chosen.length >= remaining}
                    onCheckedChange={(checked) =>
                      setChosen(
                        checked
                          ? [...chosen, repository.fullName]
                          : chosen.filter(
                              (name) => name !== repository.fullName,
                            ),
                      )
                    }
                  >
                    <Segmented
                      label={`${repository.fullName} 내 역할`}
                      items={ROLES}
                      labels={REPOSITORY_ROLE_LABEL}
                      value={roleOf(repository)}
                      onChange={(role) =>
                        setRoles({ ...roles, [repository.fullName]: role })
                      }
                    />
                  </PickRow>
                ))}
              </PickList>
            ) : (
              !listError && (
                <Text variant="caption" tone="muted" className="px-1">
                  가져올 공개 저장소가 없어요
                </Text>
              )
            )}
            {list.hasNextPage && (
              <Button
                type="button"
                variant="mint"
                size="sm"
                className="self-start"
                disabled={list.isFetchingNextPage}
                aria-busy={list.isFetchingNextPage || undefined}
                onClick={() => void list.fetchNextPage()}
              >
                {list.isFetchingNextPage ? '불러오는 중' : '저장소 더 보기'}
              </Button>
            )}
            {list.isFetchNextPageError && (
              <ImportNotice>
                {importErrorMessage('github', list.error)}
              </ImportNotice>
            )}
          </>
        )}
      </LoadingRegion>
      {(!appHidden || notice) && (
        <div className="flex flex-col gap-2">
          {!appHidden && (
            <ImportButton
              provider="github"
              pending={popup.waiting || more.isPending}
              onClick={importMore}
            >
              {more.isPending
                ? '비공개 · 조직 저장소 가져오는 중'
                : '비공개 · 조직 저장소 더 가져오기'}
            </ImportButton>
          )}
          {popup.waiting && <PopupWait onCancel={popup.cancel} />}
          <ImportNotice>{notice}</ImportNotice>
          {granted && !appHidden && (
            <div className="flex flex-col items-start gap-1 px-1">
              <Text variant="caption" tone="muted" role="status">
                {truncated
                  ? `일부만 가져왔어요(${granted.length}개). 목록에 없는 저장소는 직접 입력해 주세요`
                  : granted.length > 0
                    ? `Dearby GitHub App에 내어 준 저장소 ${granted.length}개를 가져왔어요`
                    : 'Dearby GitHub App에 내어 준 저장소가 없어요. GitHub에서 앱을 설치하고 저장소를 고른 뒤 다시 가져와 주세요'}
              </Text>
              <Button asChild variant="link" size="auto">
                <a
                  href={`https://github.com/apps/${encodeURIComponent(GITHUB_APP_NAME)}/installations/new`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  GitHub에서 저장소 고르기
                </a>
              </Button>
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

/** 저장소 목록을 기다리는 동안(고르는 줄과 같은 높이 세 줄) */
function RepositoryListSkeleton() {
  return (
    <div
      aria-hidden
      className="flex flex-col gap-px overflow-hidden rounded-md"
    >
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex h-11 items-center gap-3 bg-muted px-4">
          <Skeleton className="size-[22px] shrink-0 rounded-sm" />
          <TextSkeleton variant="body" className="w-40" />
        </div>
      ))}
    </div>
  );
}
