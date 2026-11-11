'use client';

import Image from 'next/image';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Button,
  Field,
  FieldGroup,
  FieldLabel,
  Icon,
  Input,
  InputGroup,
  InputGroupInput,
  ItemGroup,
  ListRow,
  Segmented,
  Sheet,
  Text,
} from '@dearby/design-system';
import {
  fetchRelatedAppPreview,
  importAppStoreConnectApps,
  type AppStoreConnectApp,
  type RelatedApp,
} from '@/entities/project';
import { AdaptiveSheetContent, StatusText } from '@/shared/ui';
import {
  isKeyId,
  KeyFileError,
  keyIdFromFileName,
  readSigningKey,
  signAppStoreConnectToken,
  type KeyFileProblem,
  type KeyKind,
} from '../lib/app-store-connect-token';
import { MAX_ITEMS } from '../config';
import { isAppAdded } from '../lib/app-store-id';
import { importErrorMessage } from '../model/import-errors';
import { ImportNotice } from './ImportButton';
import { PickList, PickRow } from './PickList';

/**
 * 답을 기다리는 화면이 아직 살아 있는지 묻는 함수를 준다: 시트가 닫히기 시작했거나(닫히는 동안에도 내용은 남아 있다)
 * 이 화면을 떠났으면(링크로 추가하기) false다. 늦게 온 답을 버리는 데 쓴다
 */
function useLive(open: boolean) {
  const live = useRef(false);
  useEffect(() => {
    live.current = open;
    return () => {
      live.current = false;
    };
  }, [open]);
  return () => live.current;
}

const KINDS: KeyKind[] = ['individual', 'team'];
const KIND_LABEL: Record<KeyKind, string> = {
  individual: '개별 키',
  team: '팀 키',
};

// 웹은 키를 저장하지 않는다(시안의 "이 기기에만 저장"은 앱 이야기다). 팀 키는 팀 관리자만 만들 수 있어 만들라고 권하지 않는다(2026-11-10 사용자 결정)
const NOTE: Record<KeyKind, string> = {
  individual:
    '키는 이 브라우저 밖으로 나가지 않고, 서버에는 서명한 확인 요청만 가요',
  team: '키는 이 브라우저 밖으로 나가지 않아요',
};

const FILE_PROBLEM: Record<KeyFileProblem, string> = {
  'not-pem':
    '키 파일이 아니에요. App Store Connect에서 받은 .p8 키 파일을 골라 주세요',
  'wrong-key':
    'App Store Connect 키로 읽을 수 없는 파일이에요. 다른 곳에서 만든 키가 아닌지 확인해 주세요',
};

/**
 * "App Store Connect로 확인"(시안 ㉙-u3 · ㉙-u3b, #89): 개별 키 | 팀 키를 고르고 .p8 파일을 고르면 브라우저 안에서 확인 요청(JWT)을 서명해
 * 서버에 보내고 내 앱 목록을 받는다. 파일을 고르면 키 ID 입력 칸에 파일 이름(개별 키 ApiKey_<키 ID>.p8, 팀 키 AuthKey_<키 ID>.p8)에서 읽은 값을 채우고(이름을 바꾼 파일이면
 * 고칠 수 있다), 못 읽으면 빈 칸으로 두고 알린다. 팀 키는 Issuer ID도 받는다.
 * 키는 꺼낼 수 없는 CryptoKey로만 이 폼의 상태에 있고(저장소 · 주소 · 로그에 두지 않는다) 시트를 닫으면 폼과 함께 사라진다.
 * 시트를 닫기 시작했거나 이 화면을 떠난 뒤에 온 답은 버린다. 확인하는 동안에는 키 종류를 바꿀 수 없다
 */
export function AppStoreConnectKeyForm({
  open,
  onLoaded,
  onBack,
}: {
  /** 시트가 열려 있는지(닫히는 동안에도 내용은 남아 있다) */
  open: boolean;
  onLoaded: (apps: AppStoreConnectApp[], truncated: boolean) => void;
  onBack: () => void;
}) {
  const [kind, setKind] = useState<KeyKind>('individual');
  // named는 파일 이름에서 키 ID를 읽었는지
  const [file, setFile] = useState<{
    name: string;
    key: CryptoKey;
    named: boolean;
  } | null>(null);
  const [fileProblem, setFileProblem] = useState<KeyFileProblem | null>(null);
  const [keyId, setKeyId] = useState('');
  const [issuerId, setIssuerId] = useState('');
  const [guide, setGuide] = useState(false);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const live = useLive(open);
  // 종류를 바꾸면 앞 종류로 받은 안내는 맞지 않는다. 확인하는 동안에는 보낸 종류와 화면이 달라지지 않게 막는다
  const changeKind = (next: KeyKind) => {
    if (pending) return;
    setKind(next);
    setNotice(null);
  };

  const issuer = issuerId.trim();
  const ready =
    file !== null && isKeyId(keyId) && (kind === 'individual' || issuer !== '');

  const choose = async (chosen: File) => {
    setNotice(null);
    try {
      const key = await readSigningKey(chosen);
      const named = keyIdFromFileName(chosen.name);
      setFile({ name: chosen.name, key, named: named !== null });
      setFileProblem(null);
      setKeyId(named ?? '');
    } catch (error) {
      setFile(null);
      setFileProblem(error instanceof KeyFileError ? error.problem : 'not-pem');
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!file || !ready || pending) return;
    setPending(true);
    setNotice(null);
    try {
      const result = await importAppStoreConnectApps(
        await signAppStoreConnectToken(file.key, {
          keyId,
          issuerId: kind === 'team' ? issuer : undefined,
        }),
      );
      if (!live()) return;
      if (result.items.length > 0)
        onLoaded(result.items, result.truncated === true);
      else setNotice('이 키로 볼 수 있는 앱이 없어요');
    } catch (error) {
      if (live()) setNotice(importErrorMessage('app-store-connect', error));
    } finally {
      if (live()) setPending(false);
    }
  };

  return (
    <>
      <form onSubmit={submit} className="flex flex-col gap-4 pt-2">
        <Segmented
          items={KINDS}
          value={kind}
          onChange={changeKind}
          labels={KIND_LABEL}
          label="키 종류"
          className={pending ? 'pointer-events-none opacity-60' : undefined}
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
        <div
          className={
            file || kind === 'team' ? 'flex flex-col gap-1.5' : 'contents'
          }
        >
          {(file || kind === 'team') && (
            <FieldGroup>
              {file && (
                <Field>
                  <FieldLabel htmlFor="asc-key-id">키 ID</FieldLabel>
                  <Input
                    id="asc-key-id"
                    value={keyId}
                    onChange={(event) =>
                      setKeyId(event.target.value.trim().toUpperCase())
                    }
                    maxLength={20}
                    required
                    autoComplete="off"
                    placeholder={
                      kind === 'team'
                        ? '통합 › App Store Connect API에서 복사'
                        : undefined
                    }
                    autoCapitalize="characters"
                    spellCheck={false}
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
          )}
          {/* 알림 영역은 글이 없을 때도 그려 둔다(글자가 바뀌어야 읽힌다) */}
          <StatusText>
            {file && !file.named
              ? '파일 이름에서 키 ID를 읽지 못했어요. App Store Connect에 보이는 키 ID(영문 대문자 · 숫자 8~20자)를 넣어 주세요'
              : null}
          </StatusText>
        </div>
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
        onKindChange={changeKind}
      />
    </>
  );
}

// "App Store Connect 열기"가 여는 곳(2026-11-10 실제 화면으로 확인): 개별 키는 사용자 및 액세스(내 계정을 누르면 나오는 계정 화면에서 만든다),
// 팀 키는 통합 › App Store Connect API(키 ID와 Issuer ID가 보인다)
const APP_STORE_CONNECT_URL: Record<KeyKind, string> = {
  individual: 'https://appstoreconnect.apple.com/access/users',
  team: 'https://appstoreconnect.apple.com/access/integrations/api',
};

// 개별 키의 경로는 실제 화면으로 확인한 것이고 3번은 시안 ㉙-u4b의 글 그대로다. 팀 키는 팀 관리자만 만들 수 있어
// 만드는 길이 아니라 받은 키로 확인하는 길을 알린다(2026-11-10 사용자 결정, 시안 ㉙-u4c의 "+ 로 키를 만들어요"를 대신한다).
// 맨 앞 단계(팀 들어가기)는 두 키가 같고 강조한다: 다른 팀에 들어가 있으면 키도 앱도 보이지 않는다. 그 아래 그림은 실제 화면 캡처다
// (이름 · 이메일 · 팀 이름을 가린 것, 2026-11-10). 나머지 단계는 시안의 캡처(img/asc-*.png)가 아직 없어 글만 둔다
const TEAM_STEP = '오른쪽 위 계정 메뉴에서 앱이 있는 팀으로 먼저 들어가요';
const GUIDE: Record<KeyKind, string[]> = {
  individual: [
    '사용자 및 액세스에서 내 계정을 눌러요',
    '개별 API 키에서 키를 만들어요',
    'API 키 다운로드로 ApiKey_<키 ID>.p8 파일을 받아요',
  ],
  team: [
    '팀 키는 팀 관리자만 만들 수 있어요. 관리자에게 받은 .p8 파일을 준비해요',
    '통합 › App Store Connect API에서 키 ID와 Issuer ID를 확인해요',
    '받은 .p8 파일을 고르고 Issuer ID를 붙여 넣어요',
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
            <li className="flex flex-col gap-2">
              <Text variant="body" weight="medium">
                1. {TEAM_STEP}
              </Text>
              {/* 시안 ㉙-u4의 캡처 자리: 둥근 모서리 · 가는 테두리 · 시트 폭 */}
              <Image
                src="/img/guide/asc-team-menu.png"
                alt="App Store Connect 오른쪽 위 계정 메뉴에서 팀을 고르는 모습"
                width={644}
                height={548}
                className="h-auto w-full rounded-[14px] border border-border"
              />
            </li>
            {GUIDE[kind].map((step, index) => (
              <Text key={step} as="li" variant="body">
                {index + 2}. {step}
              </Text>
            ))}
          </ol>
          <Button asChild size="lg" block>
            <a
              href={APP_STORE_CONNECT_URL[kind]}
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
 * 앱 고르기(시안 ㉙-u6): Play Console 고르기와 같은 규칙(PickList · PickRow)으로 여러 개를 골라 한 번에 넣는다(2026-11-10 사용자 결정,
 * 시안은 하나 고르기). 이미 넣은 앱은 고른 채로 막고, 남은 자리(10개 상한)까지만 고를 수 있다.
 * 이미 넣었는지는 주소 글자가 아니라 앱 번호로 본다(lib/app-store-id).
 * 고른 앱마다 링크로 넣을 때와 같은 미리 보기(아이콘 · 개발자 · 출시 · 첫 출시일)를 받아 넣고, App Store에 없거나(출시 전) 미리 보기가 실패하면
 * App Store Connect의 이름으로 넣는다(서버는 링크로 넣은 앱으로 저장한다). App Store Connect에 이름이 없는 앱은 bundleId를 제목으로 보이고,
 * 고르면 Play Console의 이름 없는 앱처럼 그 줄에서 이름을 받는다. 팀별 묶음과 출시 · 미출시 캡슐은 서버 응답에 그 값이 생긴 뒤 붙인다
 */
export function AppStoreConnectAppPicker({
  open,
  items,
  truncated,
  added,
  onAdd,
  onBack,
}: {
  /** 시트가 열려 있는지(닫히는 동안에도 내용은 남아 있다) */
  open: boolean;
  items: AppStoreConnectApp[];
  truncated: boolean;
  added: string[];
  onAdd: (apps: RelatedApp[]) => void;
  onBack: () => void;
}) {
  // 고른 앱의 앱 번호와, 이름이 없는 앱에 넣은 이름(앱 번호마다)
  const [chosen, setChosen] = useState<string[]>([]);
  const [names, setNames] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const remaining = MAX_ITEMS - added.length;
  const picked = items
    .filter((app) => chosen.includes(app.appId))
    .map((app) => ({ app, name: app.name ?? (names[app.appId] ?? '').trim() }));
  const live = useLive(open);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (pending || picked.length === 0 || picked.some(({ name }) => !name))
      return;
    setPending(true);
    const apps = await Promise.all(
      picked.map(async ({ app, name }): Promise<RelatedApp> => {
        const preview = await fetchRelatedAppPreview(app.url).catch(() => null);
        return preview
          ? { ...preview, name: preview.name ?? name }
          : {
              appLinkType: 'APP_STORE',
              appPlatform: 'IOS',
              url: app.url,
              name,
              iconUrl: null,
              developer: null,
              released: null,
              appSource: 'LINK',
            };
      }),
    );
    // 시트를 닫기 시작한 뒤에 온 미리 보기로 앱을 넣지 않는다
    if (live()) onAdd(apps);
  };

  return (
    <form onSubmit={submit} className="flex min-h-0 flex-col gap-4 pt-2">
      <div className="flex min-h-0 flex-col gap-1.5">
        <StatusText>
          {truncated
            ? '앱이 많아 일부만 가져왔어요. 목록에 없는 앱은 링크로 추가해 주세요'
            : null}
        </StatusText>
        <PickList
          heading={`넣을 앱을 골라 주세요(${remaining}개까지)`}
          remaining={remaining}
          full={chosen.length >= remaining}
        >
          {items.map((app) => (
            <PickRow
              key={app.appId}
              title={app.name ?? app.bundleId ?? '이름 없는 앱'}
              description={app.name && app.bundleId ? app.bundleId : undefined}
              checked={chosen.includes(app.appId)}
              added={isAppAdded(added, app.url)}
              full={chosen.length >= remaining}
              onCheckedChange={(checked) =>
                setChosen(
                  checked
                    ? [...chosen, app.appId]
                    : chosen.filter((id) => id !== app.appId),
                )
              }
            >
              {!app.name && (
                <div className="flex flex-col gap-1.5">
                  {/* 묶음 목록의 회색 면 위라 입력 칸은 바탕색으로 둔다 */}
                  <InputGroup className="bg-background">
                    <InputGroupInput
                      value={names[app.appId] ?? ''}
                      onChange={(event) =>
                        setNames({ ...names, [app.appId]: event.target.value })
                      }
                      maxLength={200}
                      required
                      autoComplete="off"
                      placeholder="앱 이름"
                      aria-label={`${app.bundleId ?? '이름 없는 앱'} 앱 이름`}
                    />
                  </InputGroup>
                  <Text variant="caption" tone="muted" className="px-1">
                    App Store Connect에 이름이 없는 앱은 이름을 넣어 주세요
                  </Text>
                </div>
              )}
            </PickRow>
          ))}
        </PickList>
        <Text variant="caption" tone="muted" className="px-1">
          App Store Connect에서 접근할 수 있는 앱이에요 · 초대받은 앱도 포함돼요
        </Text>
      </div>
      <div className="flex flex-col gap-2">
        <Button
          type="submit"
          size="lg"
          block
          disabled={
            pending || picked.length === 0 || picked.some(({ name }) => !name)
          }
          aria-busy={pending || undefined}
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
