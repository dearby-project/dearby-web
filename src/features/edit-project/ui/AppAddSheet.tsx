'use client';

import { useState } from 'react';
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
  type AppStoreConnectApp,
  type PlayApp,
  type RelatedApp,
} from '@/entities/project';
import { AdaptiveSheetContent, LoadingRegion, StatusText } from '@/shared/ui';
import {
  useAppLinkForm,
  usePlayAppPicker,
  usePlayImport,
} from '../model/app-add';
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
 * added는 이미 넣은 앱의 주소(서버가 바꾼 모양)이고, 같은 앱이면 넣지 않는다(App Store 주소끼리는 앱 번호로 견준다). 관련 앱 상한(10개)까지만 고를 수 있다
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
              open={open}
              truncated={view.truncated}
              added={added}
              onAdd={add}
              onBack={back}
            />
          ) : (
            <AppStoreConnectKeyForm
              open={open}
              onLoaded={(apps, truncated) =>
                setView({ from: 'app-store-connect', apps, truncated })
              }
              onBack={back}
            />
          )
        ) : (
          <AppAddForm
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
  | { from: 'google-play'; apps: PlayApp[] }
  | { from: 'app-store-connect'; apps?: undefined }
  | {
      from: 'app-store-connect';
      apps: AppStoreConnectApp[];
      truncated: boolean;
    };

function AppAddForm({
  added,
  onAdd,
  onAppStoreConnect,
  onPlayApps,
}: {
  added: string[];
  onAdd: (app: RelatedApp) => void;
  onAppStoreConnect: () => void;
  onPlayApps: (apps: PlayApp[]) => void;
}) {
  const form = useAppLinkForm({ added, onAdd });
  const { app, previewError } = form;

  return (
    <form onSubmit={form.submit} className="flex flex-col gap-4 pt-2">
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
            value={form.link}
            onChange={(event) => form.setLink(event.target.value)}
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
      {form.url && (
        <LoadingRegion loading={form.loading} className="flex flex-col gap-3">
          {app ? (
            <>
              <AppPreview app={{ ...app, name: form.appName || null }} />
              {form.duplicate ? (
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
                        value={form.name}
                        onChange={(event) => form.setName(event.target.value)}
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
                      {form.nameNote}
                    </Text>
                  </div>
                )
              )}
            </>
          ) : previewError ? (
            <PreviewError
              message={previewError.message}
              onRetry={previewError.retryable ? form.retry : undefined}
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
        disabled={!app || form.duplicate || !form.appName}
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
      className="flex items-center gap-3 rounded-[14px] bg-card dark:bg-transparent dark:border dark:border-border px-3.5 py-2.5"
    >
      <Skeleton className="size-[34px] shrink-0 rounded-[9px]" />
      <div className="flex flex-1 flex-col">
        <TextSkeleton variant="innerTitle" className="w-32" />
        <TextSkeleton variant="caption" className="w-24" />
      </div>
    </div>
  );
}

/** 미리 보기 실패 안내. 다시 시도할 수 있는 실패(App Store 조회 실패 · 연결 실패)만 다시 시도 버튼을 둔다 */
function PreviewError({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-start gap-2">
      <Text variant="caption" tone="destructive" role="alert">
        {message}
      </Text>
      {onRetry && (
        <Button type="button" variant="mint" size="sm" onClick={onRetry}>
          다시 시도
        </Button>
      )}
    </div>
  );
}

/** "Play Console에서 가져오기" 버튼과 구글 창을 기다리는 동안의 안내 · 그만두기. 흐름은 model의 usePlayImport */
function PlayImport({ onLoaded }: { onLoaded: (apps: PlayApp[]) => void }) {
  const play = usePlayImport(onLoaded);
  const { hidden, notice, consenting } = play;

  return (
    (!hidden || notice) && (
      <div className="flex flex-col gap-2">
        {!hidden && (
          <ImportButton
            provider="google"
            pending={play.pending}
            onClick={play.start}
          >
            {play.label}
          </ImportButton>
        )}
        {!hidden && (
          <div
            className={
              consenting
                ? 'flex items-center justify-between gap-2 px-1'
                : 'contents'
            }
          >
            <StatusText className="px-0">
              {consenting ? 'Google 창에서 계속해 주세요' : null}
            </StatusText>
            {consenting && (
              <Button
                type="button"
                variant="plain"
                size="sm"
                onClick={play.cancel}
              >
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

/**
 * Play Console 앱 고르기: 여러 개를 골라 한 번에 넣는다. 콘솔에 이름이 없는 앱은 고르면 이름을 받는다. 흐름은 model의 usePlayAppPicker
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
  const picker = usePlayAppPicker({ items, added, onAdd });
  const { picked } = picker;

  return (
    <form onSubmit={picker.submit} className="flex min-h-0 flex-col gap-4 pt-2">
      <PickList
        heading={`넣을 앱을 골라 주세요(${picker.remaining}개까지)`}
        remaining={picker.remaining}
        full={picker.full}
      >
        {items.map((app) => (
          <PickRow
            key={app.url}
            title={app.name ?? app.packageName}
            description={app.name ? app.packageName : undefined}
            checked={picker.isChosen(app.url)}
            added={picker.isAdded(app.url)}
            full={picker.full}
            onCheckedChange={(checked) => picker.choose(app.url, checked)}
          >
            {!app.name && (
              <div className="flex flex-col gap-1.5">
                {/* 묶음 목록의 회색 면 위라 입력 칸은 바탕색으로 둔다 */}
                <InputGroup className="bg-background">
                  <InputGroupInput
                    value={picker.nameOf(app.url)}
                    onChange={(event) =>
                      picker.setName(app.url, event.target.value)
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
        <Button type="submit" size="lg" block disabled={picker.blocked}>
          {picked.length > 0 ? `${picked.length}개 추가` : '추가'}
        </Button>
        <Button type="button" variant="plain" block onClick={onBack}>
          링크로 추가하기
        </Button>
      </div>
    </form>
  );
}
