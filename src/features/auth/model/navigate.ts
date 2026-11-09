import { useRouter } from 'next/navigation';
import { isSignedIn } from '@/entities/session';
import { startNavigation } from '@/shared/lib';
import { needsSignIn } from '../config';
import { openLogin } from './login-modal';

/** 메뉴 이동: 로그인해야 하는 화면이고 로그인하지 않았으면 이동하지 않고 로그인 시트를 연다(로그인하면 그 화면으로 이어 간다). */
export function useSignedInNavigate() {
  const router = useRouter();
  return async (path: string) => {
    if (needsSignIn(path) && !(await isSignedIn())) openLogin(path);
    else {
      startNavigation(path);
      router.push(path);
    }
  };
}
