import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  LINK_TYPE_LABEL,
  useImportPlayApps,
  useRelatedAppPreview,
  type PlayApp,
  type RelatedApp,
} from '@/entities/project';
import { ApiError, errorMessage } from '@/shared/api';
import { loadGoogleAccounts, requestGoogleCode } from '@/shared/lib';
import { GOOGLE_CLIENT_ID, GOOGLE_PLAY_SCOPE, MAX_ITEMS } from '../config';
import { isAppAdded } from '../lib/app-store-id';
import { playRelatedApp } from '../lib/play-app';
import {
  importErrorMessage,
  isImportDisabled,
  rememberDisabled,
} from './import-errors';

/**
 * 링크로 앱 넣기: 링크를 넣으면 미리 보기로 이름·아이콘·개발자를 받고, 찾지 못한 앱(Google Play·웹, App Store에서 못 찾은 앱)은 이름을 받는다.
 * added는 이미 넣은 앱의 주소이고, 같은 앱이면 넣지 않는다(App Store 주소끼리는 앱 번호로 견준다)
 */
export function useAppLinkForm({
  added,
  onAdd,
}: {
  added: string[];
  onAdd: (app: RelatedApp) => void;
}) {
  const [link, setLink] = useState('');
  const [name, setName] = useState('');
  const url = link.trim();
  const preview = useRelatedAppPreview(url);
  const app = preview.data;
  const duplicate = app !== undefined && isAppAdded(added, app.url);
  const appName = app?.name ?? name.trim();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (app && !duplicate && appName) onAdd({ ...app, name: appName });
  };

  // 틀린 주소(400)는 서버 안내만, App Store 조회 실패(502)·연결 실패는 다시 시도할 수 있다
  const invalid =
    preview.error instanceof ApiError && preview.error.status === 400;

  return {
    link,
    setLink,
    name,
    setName,
    url,
    app,
    duplicate,
    appName,
    nameNote:
      app?.appLinkType === 'APP_STORE'
        ? 'App Store에서 찾지 못했어요. 출시 전이거나 다른 나라 앱이면 이름을 넣어 주세요'
        : app && `${LINK_TYPE_LABEL[app.appLinkType]} 앱은 이름을 넣어 주세요`,
    loading: !app && !preview.error,
    previewError: preview.error && {
      message: errorMessage(
        preview.error,
        invalid
          ? '앱 링크로 읽을 수 없는 주소예요'
          : '앱 정보를 불러오지 못했어요',
      ),
      retryable: !invalid,
    },
    retry: () => void preview.refetch(),
    submit,
  };
}

const GIS_UNAVAILABLE =
  'Google 화면을 불러오지 못했어요. 인터넷 연결이나 광고 차단을 확인하고 다시 시도해 주세요';

/**
 * "Play Console에서 가져오기": 구글 동의 팝업(GIS code 방식)으로 받은 code를 서버에 보내 내 앱 목록을 받는다.
 * 클라이언트 id가 없거나 서버가 꺼 두었으면(503 PROVIDER_DISABLED) 숨긴다. 팝업을 닫거나 동의를 거절하면 아무 말 없이 그대로 둔다.
 * 구글 창을 기다리는 동안 그만둘 수 있고, 그만두었거나 시트를 닫은 뒤에 온 code는 버린다(서버에 보내지 않는다)
 */
export function usePlayImport(onLoaded: (apps: PlayApp[]) => void) {
  const load = useImportPlayApps();
  const [step, setStep] = useState<'idle' | 'consent' | 'loading'>('idle');
  const [notice, setNotice] = useState<string | null>(null);
  const [hidden, setHidden] = useState(
    () => !GOOGLE_CLIENT_ID || isImportDisabled('google-play'),
  );
  // 지금 기다리는 시도의 번호. 그만두거나 시트가 닫히면 올려, 늦게 온 답을 버린다
  const attempt = useRef(0);
  useEffect(
    () => () => {
      attempt.current++;
    },
    [],
  );
  // 누른 순간에 팝업이 열리도록(팝업 차단) GIS를 미리 불러 둔다. 실패는 누를 때 알린다
  useEffect(() => {
    if (!hidden) loadGoogleAccounts().catch(() => {});
  }, [hidden]);

  const start = async () => {
    const mine = ++attempt.current;
    const current = () => attempt.current === mine;
    setStep('consent');
    setNotice(null);
    try {
      // 스크립트를 받지 못한 것(오프라인 · 광고 차단)은 팝업 차단과 따로 알린다
      await loadGoogleAccounts().catch(() => {
        throw new Error(GIS_UNAVAILABLE);
      });
      const code = await requestGoogleCode(GOOGLE_CLIENT_ID, GOOGLE_PLAY_SCOPE);
      if (!code || !current()) return;
      setStep('loading');
      // 팝업 방식의 redirect_uri는 팝업을 연 페이지의 origin이다(끝 / 없음)
      const apps = await load.mutateAsync({
        code,
        redirectUri: location.origin,
      });
      if (!current()) return;
      if (apps.length > 0) onLoaded(apps);
      else setNotice('이 Google 계정의 Play Console에 앱이 없어요');
    } catch (error) {
      if (!current()) return;
      setNotice(
        error instanceof ApiError || error instanceof TypeError
          ? importErrorMessage('google-play', error)
          : error instanceof Error && error.message === GIS_UNAVAILABLE
            ? GIS_UNAVAILABLE
            : 'Google 화면을 열지 못했어요. 팝업 차단을 풀고 다시 시도해 주세요',
      );
      if (rememberDisabled('google-play', error)) setHidden(true);
    } finally {
      if (current()) setStep('idle');
    }
  };
  const cancel = () => {
    attempt.current++;
    setStep('idle');
  };

  return {
    hidden,
    notice,
    pending: step !== 'idle',
    consenting: step === 'consent',
    label:
      step === 'loading'
        ? 'Play Console에서 가져오는 중'
        : 'Play Console에서 가져오기',
    start,
    cancel,
  };
}

/**
 * Play Console 앱 고르기: 여러 개를 골라 한 번에 넣는다. 이미 넣은 앱은 고른 채로 막고, 남은 자리(10개 상한)까지만 고를 수 있다.
 * 콘솔에 이름이 없는 앱은 고르면 이름을 받는다(링크로 넣을 때와 같은 규칙)
 */
export function usePlayAppPicker({
  items,
  added,
  onAdd,
}: {
  items: PlayApp[];
  added: string[];
  onAdd: (apps: RelatedApp[]) => void;
}) {
  const [chosen, setChosen] = useState<string[]>([]);
  const [names, setNames] = useState<Record<string, string>>({});
  const remaining = MAX_ITEMS - added.length;
  const picked = items
    .filter((app) => chosen.includes(app.url))
    .map((app) => ({ app, name: app.name ?? (names[app.url] ?? '').trim() }));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (picked.length > 0 && picked.every(({ name }) => name))
      onAdd(picked.map(({ app, name }) => playRelatedApp(app, name)));
  };

  return {
    remaining,
    full: chosen.length >= remaining,
    isChosen: (url: string) => chosen.includes(url),
    isAdded: (url: string) => added.includes(url),
    choose: (url: string, checked: boolean) =>
      setChosen(checked ? [...chosen, url] : chosen.filter((u) => u !== url)),
    nameOf: (url: string) => names[url] ?? '',
    setName: (url: string, name: string) => setNames({ ...names, [url]: name }),
    picked,
    blocked: picked.length === 0 || picked.some(({ name }) => !name),
    submit,
  };
}
