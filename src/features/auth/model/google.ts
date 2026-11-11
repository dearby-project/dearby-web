import { useEffect, useEffectEvent } from 'react';
import { create } from 'zustand';
import { useSession } from '@/entities/session';
import { apiPost } from '@/shared/api';
import { loadGoogleAccounts, type GoogleId } from '@/shared/lib';
import { GOOGLE_CLIENT_ID } from '../config';
import { useLoginModal } from './login-modal';
import { signInWithCredential } from './sign-in';

// 서버 nonce는 10분이다. 조금 먼저 버리고 쓸 곳이 있으면 새로 받는다
const NONCE_LIFETIME = 9 * 60 * 1000;

type Ready = { id: GoogleId; nonce: string };

/**
 * 구글 로그인(GIS) 설정. initialize는 페이지에 하나라(다시 부르면 마지막 설정만 남는다) 버튼과 One Tap이 이 설정·콜백·nonce를 함께 쓴다.
 * ready는 아직 쓰지 않은 nonce로 initialize한 상태다. nonce는 한 번만 쓰므로 증표를 받으면 바로 비우고, 9분이 지나도 비운다.
 */
const useGoogle = create<{ ready: Ready | null }>()(() => ({ ready: null }));

const drop = (ready: Ready) => {
  if (useGoogle.getState().ready === ready) useGoogle.setState({ ready: null });
};

export type GoogleCredential = { idToken: string; nonce: string };

// 받은 증표를 로그인 대신 넘길 곳. 설정의 연결 버튼(GoogleButton의 onCredential)이 그려져 있는 동안만 있다(그때는 로그인한 상태라 One Tap이 뜨지 않는다)
let receiver: ((credential: GoogleCredential) => void) | null = null;

/** 받은 증표를 로그인하지 않고 handler로 넘긴다(연결). 되돌리는 함수를 준다 */
export function receiveGoogleCredential(
  handler: (credential: GoogleCredential) => void,
) {
  receiver = handler;
  return () => {
    if (receiver === handler) receiver = null;
  };
}

let preparing: Promise<void> | null = null;

/** 서버에서 nonce를 받아 GIS를 initialize한다. 하는 중이면 그것을 기다린다. 받은 증표는 버튼·One Tap 모두 같은 길로 로그인(연결 중이면 연결)한다. */
function prepare(): Promise<void> {
  preparing ??= Promise.all([
    loadGoogleAccounts(),
    apiPost<{ nonce: string }>('/v1/auth/google/nonce'),
  ])
    .then(([{ id }, { nonce }]) => {
      const ready = { id, nonce };
      id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        nonce,
        ux_mode: 'popup',
        // One Tap: 자동 로그인은 끄고, Safari·Firefox·iOS Chrome(ITP 브라우저)에서도 띄운다(기본은 꺼짐)
        auto_select: false,
        itp_support: true,
        // 로그인 중(busy)을 먼저 세운 뒤 nonce를 버려야 그 사이에 새 nonce를 받지 않는다
        callback: ({ credential }) => {
          const received = { idToken: credential, nonce };
          if (receiver) receiver(received);
          else void signInWithCredential('google', received);
          drop(ready);
        },
      });
      useGoogle.setState({ ready });
      setTimeout(() => drop(ready), NONCE_LIFETIME);
    })
    .finally(() => {
      preparing = null;
    });
  return preparing;
}

/**
 * 지금 쓸 수 있는 GIS 설정. wanted이고 비어 있으면 새로 받는다(로그인 중에는 받지 않는다).
 * 로그인 상태 조건은 부르는 쪽이 wanted로 정한다(로그인 버튼·One Tap은 로그인하지 않았을 때, 연결 버튼은 로그인한 뒤). 받지 못하면 onError를 부른다.
 */
export function useGoogleReady(
  wanted: boolean,
  onError?: (error: unknown) => void,
): Ready | null {
  const ready = useGoogle((state) => state.ready);
  const busy = useLoginModal((state) => state.busy);
  const failed = useEffectEvent((error: unknown) => onError?.(error));
  const needed = wanted && !busy && !ready;

  useEffect(() => {
    if (!needed) return;
    let active = true;
    prepare().catch((error: unknown) => {
      if (active) failed(error);
    });
    return () => {
      active = false;
    };
  }, [needed]);

  return ready;
}

/**
 * 구글 One Tap을 wanted인 동안(홈, 로그인 시트를 열었을 때) 로그인하지 않았으면 띄우고, 아니게 되면 거둔다.
 * nonce를 새로 받으면 다시 띄운다. 닫으면 다시 띄울지는 Google(Chrome은 FedCM으로 브라우저)의 쿨다운이 정한다.
 */
export function useGoogleOneTap(wanted: boolean) {
  const signedOut = useSession((state) => state.status === 'signedOut');
  const shown = wanted && signedOut && Boolean(GOOGLE_CLIENT_ID);
  const ready = useGoogleReady(shown);

  useEffect(() => {
    if (!shown || !ready) return;
    ready.id.prompt();
    return () => ready.id.cancel();
  }, [shown, ready]);
}
