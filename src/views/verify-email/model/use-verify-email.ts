import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  clearPendingEmail,
  isAlreadyVerified,
  isLinkGone,
  isProfileMissing,
  isRetriableSubmit,
  isWrongLinkEmail,
  useFinishVerification,
  useMyProfile,
  usePendingEmail,
  verifyErrorMessage,
} from '@/entities/profile';
import {
  affiliationErrorText,
  clearPendingAffiliation,
  readPendingAffiliation,
  useVerifyAffiliation,
} from '@/entities/affiliation';
import { useSession } from '@/entities/session';
import { openLogin } from '@/features/auth';
import {
  firebaseConfigured,
  isEmailLink,
  signInWithLink,
  type FirebaseSession,
} from '@/shared/lib';
import {
  clearLink,
  looksLikeLink,
  readStoredLink,
  storeLink,
} from '../lib/email-link';

/** 화면이 그릴 단계 */
export type Phase =
  | { kind: 'checking' }
  /** 링크가 없거나 맞는 링크가 아니다 */
  | { kind: 'invalid' }
  /** Dearby에 로그인해야 이어 간다 */
  | { kind: 'login' }
  /** 프로필이 없다(링크는 쓰지 않았다) */
  | { kind: 'noprofile' }
  /** 링크를 보낸 주소를 알 수 없다(다른 브라우저 · 다른 계정): 주소를 받는다 */
  | { kind: 'ask'; message: string | null; error: boolean }
  | { kind: 'working' }
  | { kind: 'done'; email: string }
  /** 끝내지 못했다. retry가 있으면 같은 인증으로 다시 해 볼 수 있다 */
  | { kind: 'failed'; message: string; retry?: () => void };

type Stage = Exclude<
  Phase,
  { kind: 'checking' | 'invalid' | 'login' | 'noprofile' }
> | null;

const noSubscription = () => () => {};

/**
 * 이메일 인증 링크 페이지의 동작(상태 흐름). 링크는 브라우저에서만 읽는다: 주소의 Firebase 링크를 sessionStorage로 옮기고 주소에서 지운다.
 * Dearby에 로그인하고 프로필이 있어야 링크를 쓴다(쓰고 나서 서버가 거절하면 링크를 다시 쓸 수 없다). 이 브라우저에서 링크를 보냈고 같은 계정이면
 * (보낸 주소가 저장돼 있다) 바로 이어 가고, 아니면 받은 주소를 입력받는다(Firebase 링크 로그인에는 주소가 필요하다).
 * 링크로 로그인한 뒤 ID 토큰을 서버에 보내고, 끝나면 보낸 주소를 지워 다른 탭의 연락처 시트가 알아채게 한다.
 * 연결 실패 · 502는 같은 인증으로 다시 시도할 수 있다.
 * affiliation이면 소속 인증(/verify-affiliation, 서버 #264. iOS · Android와 같은 주소)이다: 프로필 대신 POST /v1/affiliations로 보내고,
 * 프로필이 없어도 된다. 조직은 웹이 보낸 링크의 organizationId 쿼리, 없으면 이 브라우저에 남긴 보낸 기록(entities/affiliation의 pending)에서 읽는다.
 * 둘 다 없으면(앱이나 다른 브라우저에서 보낸 링크) 어느 조직인지 몰라 잇지 못한다
 */
export function useVerifyEmail(affiliation = false): Phase & {
  submitAddress: (address: string) => void;
  /** 이 페이지의 주소(로그인 뒤 돌아올 곳) */
  path: string;
  affiliation: boolean;
} {
  const [queryOrganization] = useState(() =>
    typeof window === 'undefined' || !affiliation
      ? null
      : new URLSearchParams(location.search).get('organizationId'),
  );
  // 서버 렌더와 하이드레이션 첫 그림은 비워 두고(false) 그 뒤에 그린다
  const ready = useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  );
  const [link] = useState(() =>
    typeof window === 'undefined'
      ? null
      : looksLikeLink(location.href)
        ? location.href
        : readStoredLink(),
  );
  const status = useSession((state) => state.status);
  const userId = useSession((state) => state.user?.id ?? '');
  const signedIn = status === 'signedIn';
  const profile = useMyProfile({
    enabled: !affiliation && signedIn && link !== null,
  });
  const profilePending = usePendingEmail();
  const [affiliationPending] = useState(() =>
    typeof window === 'undefined' || !affiliation
      ? null
      : readPendingAffiliation(),
  );
  const organizationId =
    queryOrganization ?? affiliationPending?.organizationId ?? null;
  const path = affiliation
    ? `/verify-affiliation${organizationId ? `?organizationId=${encodeURIComponent(organizationId)}` : ''}`
    : '/verify-email';
  // 소속 인증은 그 조직으로 보낸 주소만 잇는다
  const pending = affiliation
    ? affiliationPending?.organizationId === organizationId
      ? affiliationPending
      : null
    : profilePending;
  const { finish } = useFinishVerification('email');
  const verifyAffiliation = useVerifyAffiliation();
  /** 소속 인증 끝내기: 토큰을 서버에 보내고, 끝난 일이면 Firebase 사용자를 지운다(useFinishVerification과 같은 규칙) */
  const finishAffiliation = async (session: FirebaseSession) => {
    try {
      await verifyAffiliation.mutateAsync({
        organizationId: organizationId ?? '',
        idToken: session.token,
      });
      await session.dispose();
    } catch (error) {
      if (!isRetriableSubmit(error)) await session.dispose();
      throw error;
    }
  };
  const clearPending = affiliation
    ? clearPendingAffiliation
    : clearPendingEmail;
  /** 실패 문장: 소속 인증의 서버 오류가 먼저, 링크가 다 쓰였으면 다시 받을 곳을 소속 설정으로 */
  const failText = (error: unknown) =>
    (affiliation &&
      (affiliationErrorText(error) ??
        (isLinkGone(error)
          ? '링크가 만료됐거나 이미 쓰였어요. 설정 › 소속에서 인증 메일을 다시 받아 주세요'
          : undefined))) ||
    verifyErrorMessage('email', error);
  const [stage, setStage] = useState<Stage>(null);
  const started = useRef(false);

  // 가장 먼저: 주소의 링크를 이 탭의 저장소로 옮기고 주소에서 지운다(oobCode가 기록 · Referer에 남지 않게)
  useEffect(() => {
    if (link === null || !looksLikeLink(location.href)) return;
    storeLink(link);
    // 조직 id는 남긴다(로그인하러 다녀와도 어느 조직인지 알게)
    history.replaceState(null, '', path);
  }, [link, path]);

  const submit = async (session: FirebaseSession, address: string) => {
    try {
      if (affiliation) {
        await finishAffiliation(session);
        clearPending();
        return setStage({ kind: 'done', email: session.email ?? address });
      }
      const updated = await finish(session);
      clearPendingEmail();
      const email = updated.contacts.find((c) => c.type === 'email')?.value;
      setStage({ kind: 'done', email: email ?? session.email ?? address });
    } catch (error) {
      // 앞서 서버가 받았는데 응답을 잃고 다시 보냈다면 이미 인증된 것이다
      if (!affiliation && isAlreadyVerified(error, 'email')) {
        clearPendingEmail();
        return setStage({ kind: 'done', email: session.email ?? address });
      }
      setStage({
        kind: 'failed',
        message: failText(error),
        retry: isRetriableSubmit(error)
          ? () => {
              setStage({ kind: 'working' });
              void submit(session, address);
            }
          : undefined,
      });
    }
  };

  const run = async (email: string) => {
    if (link === null) return;
    setStage({ kind: 'working' });
    let session: FirebaseSession;
    try {
      if (!(await isEmailLink(link))) {
        clearLink();
        return setStage({
          kind: 'failed',
          message:
            '링크가 올바르지 않아요. 메일에 있는 링크를 그대로 열어 주세요',
        });
      }
      session = await signInWithLink(email, link);
    } catch (error) {
      // 주소가 다르면 링크는 쓰이지 않았다: 다시 입력받는다
      if (isWrongLinkEmail(error))
        return setStage({
          kind: 'ask',
          message: '메일을 받은 주소와 달라요. 다시 입력해 주세요',
          error: true,
        });
      if (isLinkGone(error)) {
        clearLink();
        clearPending();
        return setStage({
          kind: 'failed',
          message: failText(error),
        });
      }
      return setStage({
        kind: 'failed',
        message: failText(error),
        retry: () => void run(email),
      });
    }
    clearLink();
    await submit(session, email);
  };
  const runEvent = useEffectEvent(run);

  const matching = pending && pending.userId === userId ? pending.email : null;
  const loaded =
    signedIn && link !== null && (affiliation || profile.isSuccess);

  // 이 브라우저에서 같은 계정으로 보낸 링크면 바로 잇는다(strict mode에서 두 번 쓰지 않게 한 번만)
  useEffect(() => {
    if (!loaded || stage !== null || matching === null || started.current)
      return;
    started.current = true;
    void runEvent(matching);
  }, [loaded, stage, matching]);

  const loginNeeded = ready && link !== null && status === 'signedOut';
  useEffect(() => {
    if (loginNeeded) openLogin(path);
  }, [loginNeeded, path]);

  const submitAddress = (address: string) => void run(address.trim());

  let phase: Phase;
  if (!ready || status === 'loading') phase = { kind: 'checking' };
  else if (stage?.kind === 'done' || stage?.kind === 'failed') phase = stage;
  else if (link === null) phase = { kind: 'invalid' };
  else if (!firebaseConfigured())
    phase = {
      kind: 'failed',
      message: affiliation
        ? '지금은 소속을 인증할 수 없어요'
        : '지금은 이메일을 인증할 수 없어요',
    };
  else if (affiliation && !organizationId)
    phase = {
      kind: 'failed',
      message:
        '어느 조직의 인증인지 알 수 없어요. 인증 메일을 보낸 기기에서 링크를 열어 주세요',
    };
  else if (loginNeeded) phase = { kind: 'login' };
  else if (stage !== null) phase = stage;
  else if (
    !affiliation &&
    (profile.isPending || (profile.isError && profile.isFetching))
  )
    phase = { kind: 'checking' };
  else if (!affiliation && isProfileMissing(profile.error))
    phase = { kind: 'noprofile' };
  else if (!affiliation && profile.isError)
    phase = {
      kind: 'failed',
      message: '프로필을 불러오지 못했어요',
      retry: () => void profile.refetch(),
    };
  else if (matching !== null) phase = { kind: 'working' };
  else
    phase = {
      kind: 'ask',
      message: pending ? '다른 계정으로 보낸 링크일 수 있어요' : null,
      error: false,
    };
  return { ...phase, submitAddress, path, affiliation };
}
