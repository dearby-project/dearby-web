'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Button,
  Field,
  FieldGroup,
  FieldLabel,
  Icon,
  Input,
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
  ListRow,
  RadioGroup,
  RadioGroupItem,
  Segmented,
  Sheet,
  Text,
} from '@dearby/design-system';
import {
  AppIcon,
  fetchRelatedAppPreview,
  importAppStoreConnectApps,
  type AppStoreConnectApp,
  type RelatedApp,
} from '@/entities/project';
import { AdaptiveSheetContent, StatusText } from '@/shared/ui';
import {
  KeyFileError,
  keyIdFromFileName,
  readSigningKey,
  signAppStoreConnectToken,
  type KeyFileProblem,
  type KeyKind,
} from '../lib/app-store-connect-token';
import { importErrorMessage } from '../model/import-errors';
import { ImportNotice } from './ImportButton';

const KINDS: KeyKind[] = ['individual', 'team'];
const KIND_LABEL: Record<KeyKind, string> = {
  individual: '개별 키',
  team: '팀 키',
};

// 웹은 키를 저장하지 않는다(시안의 "이 기기에만 저장"은 앱 이야기다)
const NOTE: Record<KeyKind, string> = {
  individual:
    '키는 이 브라우저 밖으로 나가지 않고, 서버에는 서명한 확인 요청만 가요',
  team: '확인용으로 가장 낮은 권한의 새 팀 키를 만들어 쓰세요 · 키는 이 브라우저 밖으로 나가지 않아요',
};

const FILE_PROBLEM: Record<KeyFileProblem, string> = {
  'not-pem':
    '키 파일이 아니에요. App Store Connect에서 받은 AuthKey_….p8 파일을 골라 주세요',
  'wrong-key':
    'App Store Connect 키로 읽을 수 없는 파일이에요. 다른 곳에서 만든 키가 아닌지 확인해 주세요',
};

/**
 * "App Store Connect로 확인"(시안 ㉙-u3 · ㉙-u3b, #89): 개별 키 | 팀 키를 고르고 .p8 파일을 고르면 브라우저 안에서 확인 요청(JWT)을 서명해
 * 서버에 보내고 내 앱 목록을 받는다. 키 ID는 파일 이름(AuthKey_<키 ID>.p8)에서 읽고 못 읽으면 입력 칸을 보인다. 팀 키는 Issuer ID도 받는다.
 * 키는 꺼낼 수 없는 CryptoKey로만 이 폼의 상태에 있고(저장소 · 주소 · 로그에 두지 않는다) 시트를 닫으면 폼과 함께 사라진다.
 * 시트를 닫은 뒤에 온 답은 버린다
 */
export function AppStoreConnectKeyForm({
  onLoaded,
  onBack,
}: {
  onLoaded: (apps: AppStoreConnectApp[], truncated: boolean) => void;
  onBack: () => void;
}) {
  const [kind, setKind] = useState<KeyKind>('individual');
  const [file, setFile] = useState<{
    name: string;
    key: CryptoKey;
    keyId: string | null;
  } | null>(null);
  const [fileProblem, setFileProblem] = useState<KeyFileProblem | null>(null);
  const [typedKeyId, setTypedKeyId] = useState('');
  const [issuerId, setIssuerId] = useState('');
  const [guide, setGuide] = useState(false);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  // 지금 기다리는 시도의 번호. 시트가 닫히면 올려, 늦게 온 답을 버린다
  const attempt = useRef(0);
  useEffect(
    () => () => {
      attempt.current++;
    },
    [],
  );

  const keyId = file?.keyId ?? typedKeyId.trim();
  const issuer = issuerId.trim();
  const ready =
    file !== null && keyId !== '' && (kind === 'individual' || issuer !== '');

  const choose = async (chosen: File) => {
    setNotice(null);
    try {
      const key = await readSigningKey(chosen);
      setFile({
        name: chosen.name,
        key,
        keyId: keyIdFromFileName(chosen.name),
      });
      setFileProblem(null);
      setTypedKeyId('');
    } catch (error) {
      setFile(null);
      setFileProblem(error instanceof KeyFileError ? error.problem : 'not-pem');
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!file || !ready || pending) return;
    const mine = ++attempt.current;
    const current = () => attempt.current === mine;
    setPending(true);
    setNotice(null);
    try {
      const result = await importAppStoreConnectApps(
        await signAppStoreConnectToken(file.key, {
          keyId,
          issuerId: kind === 'team' ? issuer : undefined,
        }),
      );
      if (!current()) return;
      if (result.items.length > 0)
        onLoaded(result.items, result.truncated === true);
      else setNotice('이 키로 볼 수 있는 앱이 없어요');
    } catch (error) {
      if (current()) setNotice(importErrorMessage('app-store-connect', error));
    } finally {
      if (current()) setPending(false);
    }
  };

  return (
    <>
      <form onSubmit={submit} className="flex flex-col gap-4 pt-2">
        <Segmented
          items={KINDS}
          value={kind}
          onChange={setKind}
          labels={KIND_LABEL}
          label="키 종류"
        />
        <div className="flex flex-col gap-1.5">
          <ItemGroup>
            <ListRow
              icon="description"
              add={!file}
              title={file?.name ?? '.p8 키 파일 고르기'}
              trailing={
                file ? (
                  '바꾸기'
                ) : (
                  <Icon name="chevronRight" className="size-4" />
                )
              }
              onClick={() => input.current?.click()}
            />
            {file?.keyId && <ListRow title="키 ID" trailing={file.keyId} />}
          </ItemGroup>
          <input
            ref={input}
            type="file"
            accept=".p8"
            hidden
            tabIndex={-1}
            aria-hidden
            onChange={(event) => {
              const chosen = event.target.files?.[0];
              // 같은 파일을 다시 골라도 알 수 있게 비운다
              event.target.value = '';
              if (chosen) void choose(chosen);
            }}
          />
          <ImportNotice>
            {fileProblem && FILE_PROBLEM[fileProblem]}
          </ImportNotice>
        </div>
        {((file && !file.keyId) || kind === 'team') && (
          <div className="flex flex-col gap-1.5">
            <FieldGroup>
              {file && !file.keyId && (
                <Field>
                  <FieldLabel htmlFor="asc-key-id">키 ID</FieldLabel>
                  <Input
                    id="asc-key-id"
                    value={typedKeyId}
                    onChange={(event) => setTypedKeyId(event.target.value)}
                    maxLength={40}
                    required
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    aria-describedby="asc-key-id-note"
                  />
                </Field>
              )}
              {kind === 'team' && (
                <Field>
                  <FieldLabel htmlFor="asc-issuer-id">Issuer ID</FieldLabel>
                  <Input
                    id="asc-issuer-id"
                    value={issuerId}
                    onChange={(event) => setIssuerId(event.target.value)}
                    maxLength={100}
                    required
                    placeholder="App Store Connect › 통합에서 복사"
                    autoComplete="off"
                    autoCapitalize="none"
                    spellCheck={false}
                  />
                </Field>
              )}
            </FieldGroup>
            {file && !file.keyId && (
              <Text
                id="asc-key-id-note"
                variant="caption"
                tone="muted"
                className="px-1"
              >
                파일 이름에서 키 ID를 읽지 못했어요. App Store Connect의 키
                목록에 있는 키 ID를 넣어 주세요
              </Text>
            )}
          </div>
        )}
        <ItemGroup>
          <ListRow
            add
            icon="info"
            title="키 발급 경로 찾는 법"
            trailing={<Icon name="chevronRight" className="size-4" />}
            onClick={() => setGuide(true)}
          />
        </ItemGroup>
        <Text variant="caption" tone="muted" className="px-1">
          {NOTE[kind]}
        </Text>
        <div className="flex flex-col gap-2">
          <ImportNotice>{notice}</ImportNotice>
          <Button
            type="submit"
            size="lg"
            block
            disabled={!ready || pending}
            aria-busy={pending || undefined}
          >
            {pending ? '확인하는 중' : '확인'}
          </Button>
          <Button type="button" variant="plain" block onClick={onBack}>
            링크로 추가하기
          </Button>
        </div>
      </form>
      {/* 폼 제출이 React 트리를 따라 위 폼으로 올라오지 않게 폼 밖에 둔다 */}
      <KeyGuideSheet
        open={guide}
        onOpenChange={setGuide}
        kind={kind}
        onKindChange={setKind}
      />
    </>
  );
}

const APP_STORE_CONNECT_URL = 'https://appstoreconnect.apple.com';

// 시안 ㉙-u4 · ㉙-u4b · ㉙-u4c에 있는 줄은 개별 키 1 · 3, 팀 키 2뿐이다. 나머지 셋은 시안 설명("사용자 및 액세스 › 통합 …")으로 채운 임시 글이고,
// 화면 캡처(시안 img/asc-*.png)는 아직 없어 글 단계만 둔다(#89에서 정한다)
const GUIDE: Record<KeyKind, string[]> = {
  individual: [
    '오른쪽 위 계정 메뉴를 열고 프로필 편집을 눌러요',
    '개별 API 키에서 API 키를 만들어요',
    'API 키 다운로드로 AuthKey_<키 ID>.p8 파일을 받아요',
  ],
  team: [
    '사용자 및 액세스 › 통합을 열어요',
    'App Store Connect API › 팀 키에서 + 로 키를 만들어요',
    'API 키 다운로드로 AuthKey_<키 ID>.p8 파일을 받고 Issuer ID를 복사해요',
  ],
};

/** 키 발급 경로(시안 ㉙-u4 계열): 확인 시트 위에 뜨는 시트. 개별 키 | 팀 키는 확인 폼과 같은 값이라 여기서 바꾸면 폼도 바뀐다 */
function KeyGuideSheet({
  open,
  onOpenChange,
  kind,
  onKindChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  kind: KeyKind;
  onKindChange: (kind: KeyKind) => void;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <AdaptiveSheetContent title="키 발급 경로">
        <div className="flex flex-col gap-4 pt-2">
          <Segmented
            items={KINDS}
            value={kind}
            onChange={onKindChange}
            labels={KIND_LABEL}
            label="키 종류"
          />
          <ol className="flex flex-col gap-2 px-1">
            {GUIDE[kind].map((step, index) => (
              <Text key={step} as="li" variant="body">
                {index + 1}. {step}
              </Text>
            ))}
          </ol>
          <Button asChild size="lg" block>
            <a
              href={APP_STORE_CONNECT_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              App Store Connect 열기
            </a>
          </Button>
        </div>
      </AdaptiveSheetContent>
    </Sheet>
  );
}

/**
 * 앱 고르기(시안 ㉙-u6): 받은 앱에서 하나를 골라 넣는다. 이미 넣은 앱은 막고 "이미 넣었어요"로 알린다.
 * 고른 앱은 링크로 넣을 때와 같은 미리 보기(아이콘 · 개발자 · 출시 · 첫 출시일)를 받아 넣고, App Store에 없거나(출시 전) 미리 보기가 실패하면
 * App Store Connect의 이름으로 넣는다(서버는 링크로 넣은 앱으로 저장한다). 어디에도 이름이 없으면 링크로 넣을 때처럼 이름을 받게
 * 그 주소를 링크 입력으로 넘긴다(onNameless). 이미 넣었는지는 주소 글자가 아니라 앱 번호로 본다: 받은 주소는 나라가 없고
 * 전에 링크로 넣은 같은 앱은 /kr/app/이름/id… 모양일 수 있다. 이름이 없는 앱은 bundleId를 제목으로 보인다. 팀별 묶음과 출시 · 미출시 캡슐은 서버 응답에 그 값이 생긴 뒤 붙인다
 */
export function AppStoreConnectAppPicker({
  items,
  truncated,
  added,
  onAdd,
  onNameless,
  onBack,
}: {
  items: AppStoreConnectApp[];
  truncated: boolean;
  added: string[];
  onAdd: (app: RelatedApp) => void;
  /** 미리 보기에도 App Store Connect에도 이름이 없는 앱을 골랐다 */
  onNameless: (url: string) => void;
  onBack: () => void;
}) {
  // 고른 앱의 앱 번호
  const [chosen, setChosen] = useState('');
  const addedIds = added.flatMap(
    (url) => /^https:\/\/apps\.apple\.com\/.*\/id(\d+)/.exec(url)?.[1] ?? [],
  );
  const [pending, setPending] = useState(false);
  // 목록으로 바뀌면 누른 확인 버튼이 사라지므로 초점을 목록으로 옮긴다
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => list.current?.focus(), []);
  // 시트가 닫힌 뒤에 온 미리 보기로 앱을 넣지 않는다
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const app = items.find((item) => item.appId === chosen);
    if (!app || pending) return;
    setPending(true);
    const preview = await fetchRelatedAppPreview(app.url).catch(() => null);
    if (!mounted.current) return;
    const name = preview?.name ?? app.name;
    if (!name) return onNameless(app.url);
    onAdd(
      preview
        ? { ...preview, name }
        : {
            appLinkType: 'APP_STORE',
            appPlatform: 'IOS',
            url: app.url,
            name,
            iconUrl: null,
            developer: null,
            released: null,
            appSource: 'LINK',
          },
    );
  };

  return (
    <form onSubmit={submit} className="flex min-h-0 flex-col gap-4 pt-2">
      <div className="flex min-h-0 flex-col gap-1.5">
        <StatusText>
          {truncated
            ? '앱이 많아 일부만 가져왔어요. 목록에 없는 앱은 링크로 추가해 주세요'
            : null}
        </StatusText>
        <div
          ref={list}
          tabIndex={-1}
          className="max-h-[45dvh] overflow-y-auto rounded-md outline-none"
        >
          <RadioGroup
            value={chosen}
            onValueChange={setChosen}
            aria-label="가져온 앱"
            className="block"
          >
            <ItemGroup>
              {items.map((app) => {
                const disabled = addedIds.includes(app.appId);
                const title = app.name ?? app.bundleId ?? '이름 없는 앱';
                return (
                  <Item key={app.appId}>
                    <label
                      className={
                        disabled
                          ? 'flex min-w-0 flex-1 items-center gap-3 py-1'
                          : 'flex min-w-0 flex-1 cursor-pointer items-center gap-3 py-1'
                      }
                    >
                      <AppIcon
                        app={{
                          name: app.name ?? app.bundleId,
                          iconUrl: null,
                        }}
                      />
                      <ItemContent>
                        <ItemTitle>{title}</ItemTitle>
                        {(disabled || (app.name && app.bundleId)) && (
                          <ItemDescription>
                            {disabled ? '이미 넣었어요' : app.bundleId}
                          </ItemDescription>
                        )}
                      </ItemContent>
                      <RadioGroupItem value={app.appId} disabled={disabled} />
                    </label>
                  </Item>
                );
              })}
            </ItemGroup>
          </RadioGroup>
        </div>
        <Text variant="caption" tone="muted" className="px-1">
          App Store Connect에서 접근할 수 있는 앱이에요 · 초대받은 앱도 포함돼요
        </Text>
      </div>
      <div className="flex flex-col gap-2">
        <Button
          type="submit"
          size="lg"
          block
          disabled={!chosen || pending}
          aria-busy={pending || undefined}
        >
          고르기
        </Button>
        <Button type="button" variant="plain" block onClick={onBack}>
          링크로 추가하기
        </Button>
      </div>
    </form>
  );
}
