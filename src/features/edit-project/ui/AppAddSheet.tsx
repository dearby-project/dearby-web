'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Button,
  InputGroup,
  InputGroupInput,
  Label,
  Sheet,
  Skeleton,
  Text,
  TextSkeleton,
} from '@dearby/design-system';
import {
  AppBadges,
  AppIcon,
  appKind,
  LINK_TYPE_LABEL,
  useImportPlayApps,
  useRelatedAppPreview,
  type AppStoreConnectApp,
  type PlayApp,
  type RelatedApp,
} from '@/entities/project';
import { ApiError, errorMessage } from '@/shared/api';
import { loadGoogleAccounts, requestGoogleCode } from '@/shared/lib';
import { AdaptiveSheetContent, LoadingRegion, StatusText } from '@/shared/ui';
import { GOOGLE_CLIENT_ID, GOOGLE_PLAY_SCOPE, MAX_ITEMS } from '../config';
import {
  importErrorMessage,
  isImportDisabled,
  rememberDisabled,
} from '../model/import-errors';
import {
  AppStoreConnectAppPicker,
  AppStoreConnectKeyForm,
} from './AppStoreConnectImport';
import { ImportButton, ImportNotice } from './ImportButton';
import { PickList, PickRow } from './PickList';

/**
 * 관련 앱 추가 시트(시안 ㉙-u8의 링크로 추가): 링크를 넣으면 미리 보기로 이름·아이콘·개발자를 보이고 추가한다.
 * 찾지 못한 앱(Google Play·웹, App Store에서 못 찾은 앱)은 이름을 받는다.
 * 맨 위 "App Store Connect에서 가져오기"(#89)는 같은 시트가 키 확인(시안 ㉙-u3) · 앱 고르기(㉙-u6)로 바뀌고 제목도 따라 바뀐다.
 * "Play Console에서 가져오기"(#79)는 구글 동의 팝업으로 내 앱 목록을 받아 같은 시트에서 여러 개를 골라 넣는다.
 * added는 이미 넣은 앱의 주소(서버가 바꾼 모양)이고, 같은 앱이면 넣지 않는다. 관련 앱 상한(10개)까지만 고를 수 있다
 */
export function AppAddSheet({
  open,
  onOpenChange,
  added,
  onAdd,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  added: string[];
  onAdd: (apps: RelatedApp[]) => void;
}) {
  // 링크 입력 대신 그리는 것: Play Console에서 가져온 목록, App Store Connect 키 확인, 그 키로 받은 목록
  const [view, setView] = useState<View>(null);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setView(null);
  }
  const back = () => setView(null);
  const add = (apps: RelatedApp[]) => {
    onAdd(apps);
    onOpenChange(false);
  };
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <AdaptiveSheetContent
        title={
          view?.from === 'app-store-connect'
            ? view.apps
              ? '앱 고르기'
              : 'App Store Connect로 확인'
            : '앱 추가'
        }
      >
        {/* 닫으면 내용이 사라져 다시 열 때 빈 칸부터 시작한다(고른 키도 함께 사라진다) */}
        {view?.from === 'google-play' ? (
          <PlayAppPicker
            items={view.apps}
            added={added}
            onAdd={add}
            onBack={back}
          />
        ) : view?.from === 'app-store-connect' ? (
          view.apps ? (
            <AppStoreConnectAppPicker
              items={view.apps}
              truncated={view.truncated}
              added={added}
              onAdd={(app) => add([app])}
              onNameless={(url) => setView({ from: 'link', url })}
              onBack={back}
            />
          ) : (
            <AppStoreConnectKeyForm
              onLoaded={(apps, truncated) =>
                setView({ from: 'app-store-connect', apps, truncated })
              }
              onBack={back}
            />
          )
        ) : (
          <AppAddForm
            initialLink={view?.from === 'link' ? view.url : ''}
            added={added}
            onAdd={(app) => add([app])}
            onAppStoreConnect={() => setView({ from: 'app-store-connect' })}
            onPlayApps={(apps) => setView({ from: 'google-play', apps })}
          />
        )}
      </AdaptiveSheetContent>
    </Sheet>
  );
}

type View =
  | null
  // App Store Connect에서 고른 앱에 이름이 없어 링크 입력으로 넘어온 주소(이름을 받는다)
  | { from: 'link'; url: string }
  | { from: 'google-play'; apps: PlayApp[] }
  | { from: 'app-store-connect'; apps?: undefined }
  | {
      from: 'app-store-connect';
      apps: AppStoreConnectApp[];
      truncated: boolean;
    };

function AppAddForm({
  initialLink,
  added,
  onAdd,
  onAppStoreConnect,
  onPlayApps,
}: {
  initialLink: string;
  added: string[];
  onAdd: (app: RelatedApp) => void;
  onAppStoreConnect: () => void;
  onPlayApps: (apps: PlayApp[]) => void;
}) {
  const [link, setLink] = useState(initialLink);
  const [name, setName] = useState('');
  const url = link.trim();
  const preview = useRelatedAppPreview(url);
  const app = preview.data;
  const duplicate = app !== undefined && added.includes(app.url);
  const appName = app?.name ?? name.trim();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (app && !duplicate && appName) onAdd({ ...app, name: appName });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4 pt-2">
      {/* 가져오기 버튼은 시안 ㉙-u8의 순서(App Store Connect · Google Play Console)로 맨 위에 둔다 */}
      <div className="flex flex-col gap-2">
        <ImportButton provider="apple" onClick={onAppStoreConnect}>
          App Store Connect에서 가져오기
        </ImportButton>
        <PlayImport onLoaded={onPlayApps} />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="app-link" className="px-1">
          링크
        </Label>
        <InputGroup>
          <InputGroupInput
            id="app-link"
            value={link}
            onChange={(event) => setLink(event.target.value)}
            maxLength={1000}
            placeholder="App Store · Google Play · 서비스 주소"
            inputMode="url"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            autoFocus
          />
        </InputGroup>
      </div>
      {url && (
        <LoadingRegion
          loading={!app && !preview.error}
          className="flex flex-col gap-3"
        >
          {app ? (
            <>
              <AppPreview app={{ ...app, name: appName || null }} />
              {duplicate ? (
                <Text variant="caption" tone="destructive" role="alert">
                  이미 넣은 앱이에요
                </Text>
              ) : (
                !app.name && (
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="app-name" className="px-1">
                      앱 이름
                    </Label>
                    <InputGroup>
                      <InputGroupInput
                        id="app-name"
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        maxLength={200}
                        required
                        autoComplete="off"
                        aria-describedby="app-name-note"
                      />
                    </InputGroup>
                    <Text
                      id="app-name-note"
                      variant="caption"
                      tone="muted"
                      className="px-1"
                    >
                      {app.appLinkType === 'APP_STORE'
                        ? 'App Store에서 찾지 못했어요. 출시 전이거나 다른 나라 앱이면 이름을 넣어 주세요'
                        : `${LINK_TYPE_LABEL[app.appLinkType]} 앱은 이름을 넣어 주세요`}
                    </Text>
                  </div>
                )
              )}
            </>
          ) : preview.error ? (
            <PreviewError
              error={preview.error}
              onRetry={() => void preview.refetch()}
            />
          ) : (
            <AppPreviewSkeleton />
          )}
        </LoadingRegion>
      )}
      <Button
        type="submit"
        size="lg"
        block
        disabled={!app || duplicate || !appName}
      >
        추가
      </Button>
    </form>
  );
}

/** 미리 보기 카드(시안 .aprev): 아이콘 · 이름(아직 없으면 주소) · 개발자(없으면 플랫폼) · 링크 종류, 오른쪽 캡슐 */
function AppPreview({ app }: { app: RelatedApp }) {
  return (
    <div className="flex items-center gap-3 rounded-[14px] bg-accent px-3.5 py-2.5">
      <AppIcon app={app} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Text variant="innerTitle" truncate>
          {app.name ?? app.url.replace(/^https:\/\//, '')}
        </Text>
        <Text variant="caption" tone="muted" truncate>
          {app.developer
            ? `${app.developer} · ${LINK_TYPE_LABEL[app.appLinkType]}`
            : appKind(app)}
        </Text>
      </div>
      <div className="flex shrink-0 gap-1">
        <AppBadges app={app} />
      </div>
    </div>
  );
}

/** 미리 보기를 기다리는 동안(AppPreview와 같은 크기). 있을 때만인 캡슐은 뺀다 */
function AppPreviewSkeleton() {
  return (
    <div
      aria-hidden
      className="flex items-center gap-3 rounded-[14px] bg-muted px-3.5 py-2.5"
    >
      <Skeleton className="size-[34px] shrink-0 rounded-[9px]" />
      <div className="flex flex-1 flex-col">
        <TextSkeleton variant="innerTitle" className="w-32" />
        <TextSkeleton variant="caption" className="w-24" />
      </div>
    </div>
  );
}

/** 틀린 주소(400)는 서버 안내만, App Store 조회 실패(502)·연결 실패는 다시 시도할 수 있다 */
function PreviewError({
  error,
  onRetry,
}: {
  error: Error;
  onRetry: () => void;
}) {
  const invalid = error instanceof ApiError && error.status === 400;
  return (
    <div className="flex flex-col items-start gap-2">
      <Text variant="caption" tone="destructive" role="alert">
        {errorMessage(
          error,
          invalid
            ? '앱 링크로 읽을 수 없는 주소예요'
            : '앱 정보를 불러오지 못했어요',
        )}
      </Text>
      {!invalid && (
        <Button type="button" variant="mint" size="sm" onClick={onRetry}>
          다시 시도
        </Button>
      )}
    </div>
  );
}

/**
 * "Play Console에서 가져오기": 구글 동의 팝업(GIS code 방식)으로 받은 code를 서버에 보내 내 앱 목록을 받는다.
 * 클라이언트 id가 없거나 서버가 꺼 두었으면(503 PROVIDER_DISABLED) 그리지 않는다. 팝업을 닫거나 동의를 거절하면 아무 말 없이 그대로 둔다.
 * 구글 창을 기다리는 동안 "그만두기"로 풀 수 있고, 그만두었거나 시트를 닫은 뒤에 온 code는 버린다(서버에 보내지 않는다)
 */
function PlayImport({ onLoaded }: { onLoaded: (apps: PlayApp[]) => void }) {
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

  return (
    (!hidden || notice) && (
      <div className="flex flex-col gap-2">
        {!hidden && (
          <ImportButton
            provider="google"
            pending={step !== 'idle'}
            onClick={start}
          >
            {step === 'loading'
              ? 'Play Console에서 가져오는 중'
              : 'Play Console에서 가져오기'}
          </ImportButton>
        )}
        {!hidden && (
          <div
            className={
              step === 'consent'
                ? 'flex items-center justify-between gap-2 px-1'
                : 'contents'
            }
          >
            <StatusText className="px-0">
              {step === 'consent' ? 'Google 창에서 계속해 주세요' : null}
            </StatusText>
            {step === 'consent' && (
              <Button type="button" variant="plain" size="sm" onClick={cancel}>
                그만두기
              </Button>
            )}
          </div>
        )}
        <ImportNotice>{notice}</ImportNotice>
      </div>
    )
  );
}

const GIS_UNAVAILABLE =
  'Google 화면을 불러오지 못했어요. 인터넷 연결이나 광고 차단을 확인하고 다시 시도해 주세요';

/** Play Console에서 불러온 앱을 폼의 관련 앱 모양으로(서버는 다른 Google Play 앱과 똑같이 링크로 넣은 앱으로 저장한다) */
const toRelatedApp = (app: PlayApp, name: string): RelatedApp => ({
  appLinkType: 'GOOGLE_PLAY',
  appPlatform: 'ANDROID',
  url: app.url,
  name,
  iconUrl: null,
  developer: null,
  released: null,
  appSource: 'LINK',
});

/**
 * Play Console 앱 고르기: 여러 개를 골라 한 번에 넣는다. 이미 넣은 앱은 고른 채로 막고, 남은 자리(10개 상한)까지만 고를 수 있다.
 * 콘솔에 이름이 없는 앱은 고르면 이름을 받는다(링크로 넣을 때와 같은 규칙)
 */
function PlayAppPicker({
  items,
  added,
  onAdd,
  onBack,
}: {
  items: PlayApp[];
  added: string[];
  onAdd: (apps: RelatedApp[]) => void;
  onBack: () => void;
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
      onAdd(picked.map(({ app, name }) => toRelatedApp(app, name)));
  };

  return (
    <form onSubmit={submit} className="flex min-h-0 flex-col gap-4 pt-2">
      <PickList
        heading={`넣을 앱을 골라 주세요(${remaining}개까지)`}
        remaining={remaining}
        full={chosen.length >= remaining}
      >
        {items.map((app) => (
          <PickRow
            key={app.url}
            title={app.name ?? app.packageName}
            description={app.name ? app.packageName : undefined}
            checked={chosen.includes(app.url)}
            added={added.includes(app.url)}
            full={chosen.length >= remaining}
            onCheckedChange={(checked) =>
              setChosen(
                checked
                  ? [...chosen, app.url]
                  : chosen.filter((url) => url !== app.url),
              )
            }
          >
            {!app.name && (
              <div className="flex flex-col gap-1.5">
                {/* 묶음 목록의 회색 면 위라 입력 칸은 바탕색으로 둔다 */}
                <InputGroup className="bg-background">
                  <InputGroupInput
                    value={names[app.url] ?? ''}
                    onChange={(event) =>
                      setNames({ ...names, [app.url]: event.target.value })
                    }
                    maxLength={200}
                    required
                    autoComplete="off"
                    placeholder="앱 이름"
                    aria-label={`${app.packageName} 앱 이름`}
                  />
                </InputGroup>
                <Text variant="caption" tone="muted" className="px-1">
                  Play Console에 이름이 없는 앱은 이름을 넣어 주세요
                </Text>
              </div>
            )}
          </PickRow>
        ))}
      </PickList>
      <div className="flex flex-col gap-2">
        <Button
          type="submit"
          size="lg"
          block
          disabled={picked.length === 0 || picked.some(({ name }) => !name)}
        >
          {picked.length > 0 ? `${picked.length}개 추가` : '추가'}
        </Button>
        <Button type="button" variant="plain" block onClick={onBack}>
          링크로 추가하기
        </Button>
      </div>
    </form>
  );
}
