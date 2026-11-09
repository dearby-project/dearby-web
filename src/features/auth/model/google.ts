import { useEffect, useEffectEvent } from 'react';
import { create } from 'zustand';
import { useSession } from '@/entities/session';
import { apiPost } from '@/shared/api';
import { GOOGLE_CLIENT_ID } from '../config';
import { loadGoogleId, type GoogleId } from '../lib/gis';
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

let preparing: Promise<void> | null = null;

/** 서버에서 nonce를 받아 GIS를 initialize한다. 하는 중이면 그것을 기다린다. 받은 증표는 버튼과 같은 길로 로그인한다. */
function prepare(): Promise<void> {
  preparing ??= Promise.all([
    loadGoogleId(),
    apiPost<{ nonce: string }>('/v1/auth/google/nonce'),
  ])
    .then(([id, { nonce }]) => {
      const ready = { id, nonce };
      id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        nonce,
        ux_mode: 'popup',
        auto_select: false,
        callback: ({ credential }) => {
          drop(ready);
          void signInWithCredential('google', { idToken: credential, nonce });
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
 * 지금 쓸 수 있는 GIS 설정. wanted이고 비어 있으면 새로 받는다(로그인 중·로그인한 상태에서는 받지 않는다).
 * 받지 못하면 onError를 부른다.
 */
export function useGoogleReady(
  wanted: boolean,
  onError?: (error: unknown) => void,
): Ready | null {
  const ready = useGoogle((state) => state.ready);
  const signedOut = useSession((state) => state.status === 'signedOut');
  const busy = useLoginModal((state) => state.busy);
  const failed = useEffectEvent((error: unknown) => onError?.(error));
  const needed = wanted && signedOut && !busy && !ready;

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
