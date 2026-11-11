import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  fetchRelatedAppPreview,
  importAppStoreConnectApps,
  type AppStoreConnectApp,
  type RelatedApp,
} from '@/entities/project';
import { MAX_ITEMS } from '../config';
import {
  isKeyId,
  KeyFileError,
  keyIdFromFileName,
  readSigningKey,
  signAppStoreConnectToken,
  type KeyFileProblem,
  type KeyKind,
} from '../lib/app-store-connect-token';
import { isAppAdded } from '../lib/app-store-id';
import { importErrorMessage } from './import-errors';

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

/**
 * App Store Connect 키 확인 흐름(#89): 키 종류 · .p8 파일 읽기(파일 이름에서 키 ID 채우기) · 브라우저 안에서 JWT 서명 · 서버에 보내 앱 목록 받기.
 * 키는 꺼낼 수 없는 CryptoKey로만 이 상태에 있고(저장소 · 주소 · 로그에 두지 않는다) 화면이 사라지면 함께 사라진다.
 * 시트를 닫기 시작했거나 이 화면을 떠난 뒤에 온 답은 버린다. 확인하는 동안에는 키 종류를 바꿀 수 없다
 */
export function useAppStoreConnectKeyForm({
  open,
  onLoaded,
}: {
  open: boolean;
  onLoaded: (apps: AppStoreConnectApp[], truncated: boolean) => void;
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
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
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

  return {
    kind,
    changeKind,
    file,
    fileProblem,
    choose,
    keyId,
    setKeyId: (value: string) => setKeyId(value.trim().toUpperCase()),
    issuerId,
    setIssuerId,
    ready,
    pending,
    notice,
    submit,
  };
}

/**
 * App Store Connect 앱 고르기 흐름(시안 ㉙-u6): 여러 개를 골라 한 번에 넣는다. 이미 넣었는지는 앱 번호로 본다(lib/app-store-id).
 * 고른 앱마다 링크로 넣을 때와 같은 미리 보기를 받아 넣고, App Store에 없거나(출시 전) 미리 보기가 실패하면
 * App Store Connect의 이름(없으면 넣은 이름)으로 넣는다. 시트를 닫기 시작한 뒤에 온 미리 보기로 앱을 넣지 않는다
 */
export function useAppStoreConnectPicker({
  open,
  items,
  added,
  onAdd,
}: {
  open: boolean;
  items: AppStoreConnectApp[];
  added: string[];
  onAdd: (apps: RelatedApp[]) => void;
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
  const blocked =
    pending || picked.length === 0 || picked.some(({ name }) => !name);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (blocked) return;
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
    if (live()) onAdd(apps);
  };

  return {
    remaining,
    full: chosen.length >= remaining,
    isChosen: (appId: string) => chosen.includes(appId),
    isAdded: (app: AppStoreConnectApp) => isAppAdded(added, app.url),
    choose: (appId: string, checked: boolean) =>
      setChosen(
        checked ? [...chosen, appId] : chosen.filter((id) => id !== appId),
      ),
    nameOf: (appId: string) => names[appId] ?? '',
    setName: (appId: string, name: string) =>
      setNames({ ...names, [appId]: name }),
    picked,
    pending,
    blocked,
    submit,
  };
}
