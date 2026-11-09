'use client';

import { useState, type FormEvent } from 'react';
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
  useRelatedAppPreview,
  type RelatedApp,
} from '@/entities/project';
import { ApiError, errorMessage } from '@/shared/api';
import { AdaptiveSheetContent, LoadingRegion } from '@/shared/ui';

/**
 * 관련 앱 추가 시트(시안 ㉙-u8의 링크로 추가): 링크를 넣으면 미리 보기로 이름·아이콘·개발자를 보이고 추가한다.
 * 찾지 못한 앱(Google Play·웹, App Store에서 못 찾은 앱)은 이름을 받는다. App Store Connect·Play Console로 고르기는 2단계다.
 * added는 이미 넣은 앱의 주소(서버가 바꾼 모양)이고, 같은 앱이면 넣지 않는다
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
  onAdd: (app: RelatedApp) => void;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <AdaptiveSheetContent title="앱 추가">
        {/* 닫으면 내용이 사라져 다시 열 때 빈 칸부터 시작한다 */}
        <AppAddForm
          added={added}
          onAdd={(app) => {
            onAdd(app);
            onOpenChange(false);
          }}
        />
      </AdaptiveSheetContent>
    </Sheet>
  );
}

function AppAddForm({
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
  const duplicate = app !== undefined && added.includes(app.url);
  const appName = app?.name ?? name.trim();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (app && !duplicate && appName) onAdd({ ...app, name: appName });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4 pt-2">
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
