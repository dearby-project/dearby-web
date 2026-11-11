import { useEffect, useState, type FormEvent, type RefObject } from 'react';
import {
  GITHUB_OAUTH,
  useConnectGitHub,
  useMyProfile,
} from '@/entities/profile';
import {
  useGitHubRepositories,
  useImportGitHubRepositories,
  type AuthorizationCode,
  type GitHubRepository,
} from '@/entities/project';
import { ApiError } from '@/shared/api';
import { onPopupNotice } from '@/shared/lib';
import {
  GITHUB_APP_CLIENT_ID,
  GITHUB_APP_INSTALLED,
  GITHUB_APP_NAME,
  GITHUB_APP_REQUESTED,
  MAX_ITEMS,
} from '../config';
import {
  installStatus,
  mergeRepositories,
  searchStatus,
} from '../lib/github-repositories';
import {
  connectErrorMessage,
  importErrorMessage,
  isImportDisabled,
  rememberDisabled,
} from './import-errors';
import { useGitHubPopup } from './popup';

const POPUP_BLOCKED =
  'GitHub 화면을 열지 못했어요. 팝업 차단을 풀고 다시 시도해 주세요';

/** 서버 · 네트워크 오류면 그 안내, 아니면(팝업을 열지 못함) 팝업 차단 안내 */
const failureMessage = (error: unknown, message: (error: unknown) => string) =>
  error instanceof ApiError || error instanceof TypeError
    ? message(error)
    : POPUP_BLOCKED;

/**
 * 저장소 추가 시트의 가져오기 버튼 흐름(#79). 연결돼 있으면 바로 목록을 열고, 아니면 프로필 수정의 GitHub 연결과 같은 인가
 * (같은 OAuth 앱 · 콜백 주소 · PKCE)를 팝업으로 받아 연결한 뒤 목록을 연다. 내 프로필을 아직 모르면 null
 */
export function useGitHubImport(onOpen: () => void) {
  const profile = useMyProfile();
  const connect = useConnectGitHub();
  const popup = useGitHubPopup();
  const [notice, setNotice] = useState<string | null>(null);
  const [disabled, setDisabled] = useState(() => isImportDisabled('github'));
  if (!profile.data) return null;
  const connected = profile.data.socialLinks.some(
    (link) => link.type === 'github' && link.username,
  );

  const connectAndOpen = async () => {
    setNotice(null);
    try {
      // GitHub에 로그인돼 있어도 연결할 계정을 고르게 한다(프로필 수정의 연결과 같다)
      const code = await popup.authorize(
        GITHUB_OAUTH.clientId,
        GITHUB_OAUTH.params,
      );
      if (!code) return;
      await connect.mutateAsync(code);
      onOpen();
    } catch (error) {
      setNotice(failureMessage(error, connectErrorMessage));
      if (rememberDisabled('github', error)) setDisabled(true);
    }
  };

  return {
    // 연결하지 않았는데 OAuth 앱 Client ID가 없거나, 서버가 꺼 두었으면 버튼을 그리지 않는다
    hidden: disabled || (!connected && !GITHUB_OAUTH.clientId),
    label: connect.isPending
      ? 'GitHub 연결하는 중'
      : connected
        ? 'GitHub Repository 가져오기'
        : 'GitHub 연결하고 가져오기',
    pending: popup.waiting || connect.isPending,
    open: connected ? onOpen : connectAndOpen,
    waiting: popup.waiting,
    cancel: popup.cancel,
    notice,
  };
}

/** 검색하면 남은 공개 목록 쪽을 이어 받는 상한(첫 쪽 포함 5쪽 = 500개). 목록 · 가져오기는 사용자마다 10분에 30번이라 시트 하나가 5번까지만 쓴다 */
const SEARCH_PAGES = 5;

/**
 * GitHub 저장소 고르기 흐름: 공개 목록(쪽 넘기기 · 검색하는 동안 이어 받기), GitHub App으로 더 가져오기 · 설치, 고르기와 넣기.
 * 설치 뒤 GitHub가 돌려준 code를 쓸 수 없으면(state가 없거나 다름) "다시 가져오기"로 바꾸고 초점을 준다
 * (인가는 사용자가 눌러야 다시 띄운다). 초점을 받을 버튼(화면의 더 가져오기)은 moreButton으로 받는다
 */
export function useRepositoryPicker({
  added,
  onAdd,
  moreButton,
}: {
  added: string[];
  onAdd: (repositories: GitHubRepository[]) => void;
  moreButton: RefObject<HTMLButtonElement | null>;
}) {
  const list = useGitHubRepositories(true);
  const more = useImportGitHubRepositories();
  const popup = useGitHubPopup();
  // GitHub App으로 더 가져온 저장소. 목록 맨 위에 두고, 공개 목록에 같은 이름이 있으면 그쪽을 뺀다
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
  const [query, setQuery] = useState('');
  // 설치를 마쳤지만 그 code를 쓰지 못해 다시 가져와야 하는지, 조직 소유자에게 설치를 요청만 했는지
  const [installed, setInstalled] = useState<'install' | 'request' | null>(
    null,
  );
  // 설치 팝업이 막혔으면 새 탭 링크로 대신한다
  const [installBlocked, setInstallBlocked] = useState(false);
  const markInstalled = () => {
    setInstalled('install');
    moreButton.current?.focus();
  };
  // 새 탭 링크로 설치를 마친 탭(콜백 페이지)이 알려 온다
  useEffect(() => {
    const stops = [
      onPopupNotice(GITHUB_APP_INSTALLED, () => {
        setInstalled('install');
        moreButton.current?.focus();
      }),
      onPopupNotice(GITHUB_APP_REQUESTED, () => setInstalled('request')),
    ];
    return () => stops.forEach((stop) => stop());
  }, [moreButton]);

  const items = mergeRepositories(
    granted,
    list.data?.pages.flatMap((page) => page.items) ?? [],
  );
  const needle = query.trim().toLowerCase();
  const visible = needle
    ? items.filter((repository) =>
        repository.fullName.toLowerCase().includes(needle),
      )
    : items;
  const remaining = MAX_ITEMS - added.length;
  // 걸러져 안 보이는 것도 고른 채로 남는다
  const picked = items.filter((repository) =>
    chosen.includes(repository.fullName),
  );

  // 검색하는 동안 남은 쪽을 상한까지 하나씩 이어 받는다. 실패하면 멈추고 더 보기로 다시 받는다
  const searching = needle !== '';
  const pages = list.data?.pages.length ?? 0;
  const {
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    fetchNextPage,
  } = list;
  useEffect(() => {
    if (
      searching &&
      hasNextPage &&
      !isFetchingNextPage &&
      !isFetchNextPageError &&
      pages < SEARCH_PAGES
    )
      void fetchNextPage();
  }, [
    searching,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    pages,
    fetchNextPage,
  ]);

  const take = async (code: AuthorizationCode) => {
    const result = await more.mutateAsync(code);
    setGranted(result.items);
    setTruncated(result.truncated === true);
  };
  const fail = (error: unknown) => {
    setNotice(
      failureMessage(error, (error) => importErrorMessage('github-app', error)),
    );
    if (rememberDisabled('github-app', error)) setAppHidden(true);
  };

  const importMore = async () => {
    setNotice(null);
    setInstalled(null);
    try {
      const code = await popup.authorize(GITHUB_APP_CLIENT_ID);
      if (code) await take(code);
    } catch (error) {
      fail(error);
    }
  };

  const install = async () => {
    setNotice(null);
    setInstalled(null);
    setInstallBlocked(false);
    try {
      const result = await popup.install();
      if (result === 'installed') markInstalled();
      else if (result === 'requested') setInstalled('request');
      else if (result) await take(result);
    } catch (error) {
      fail(error);
      if (!(error instanceof ApiError || error instanceof TypeError))
        setInstallBlocked(true);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (picked.length > 0) onAdd(picked);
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
  // 서버가 꺼 두었으면(503) 다음에 시트를 열 때 가져오기 버튼을 숨긴다
  const { error } = list;
  useEffect(() => {
    rememberDisabled('github', error);
  }, [error]);

  return {
    loading: list.isPending,
    listError: listError && importErrorMessage('github', listError),
    retry: () => void list.refetch(),
    items,
    visible,
    query,
    setQuery,
    remaining,
    full: chosen.length >= remaining,
    isChosen: (fullName: string) => chosen.includes(fullName),
    choose: (fullName: string, checked: boolean) =>
      setChosen(
        checked
          ? [...chosen, fullName]
          : chosen.filter((name) => name !== fullName),
      ),
    picked,
    searchStatus: searchStatus({
      searching,
      fetching: isFetchingNextPage,
      found: visible.length > 0,
      hasNextPage,
    }),
    hasNextPage: list.hasNextPage,
    fetchingNextPage: list.isFetchingNextPage,
    fetchNextPage: () => void list.fetchNextPage(),
    nextPageError: list.isFetchNextPageError
      ? importErrorMessage('github', list.error)
      : null,
    appHidden,
    moreLabel: more.isPending
      ? '비공개 · 조직 저장소 가져오는 중'
      : installed || granted
        ? '비공개 · 조직 저장소 다시 가져오기'
        : '비공개 · 조직 저장소 더 가져오기',
    morePending: popup.waiting || more.isPending,
    importMore,
    waiting: popup.waiting,
    cancel: popup.cancel,
    notice,
    // 설치 화면으로 가는 길: 가져온 뒤에는 늘 둔다(내어 준 저장소가 없을 때는 설치하러, 있을 때는 저장소를 더 고르러).
    // 설치를 마쳤는데 code를 쓰지 못했을 때도 둔다(이미 설치한 사람은 인가가 먼저다)
    offerInstall: Boolean(granted) || installed !== null,
    installStatus: installStatus({ installed, granted, truncated }),
    installBlocked,
    install,
    submit,
  };
}
