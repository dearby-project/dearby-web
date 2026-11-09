import { isDeletedAccount, signIn } from '@/entities/session';
import { isProviderDisabled, signInErrorMessage } from './errors';
import { openLogin, useLoginModal } from './login-modal';

// 시트가 닫힌 채 증표가 왔으면(홈의 Google One Tap) 실패 안내·탈퇴 계정 복구를 보이려 연다
const reveal = () => {
  if (!useLoginModal.getState().open) openLogin();
};

/**
 * 애플·구글 증표로 로그인한다. 하는 동안 busy, 실패하면 시트에 안내를 둔다(꺼진 제공자 503은 안내 없이 버튼을 숨긴다).
 * 로그인하면 시트를 닫고 이어 가는 일은 LoginModal이 하고, 탈퇴 계정이면 시트가 복구할지 묻는다. 실패하면 그 오류를 돌려준다.
 */
export async function signInWithCredential(
  provider: 'apple' | 'google',
  credential: object,
): Promise<unknown> {
  useLoginModal.setState({ busy: true, error: null });
  try {
    const session = await signIn(provider, credential);
    if (isDeletedAccount(session.user)) reveal();
    return null;
  } catch (e) {
    reveal();
    useLoginModal.setState({
      error: isProviderDisabled(e) ? null : signInErrorMessage(e),
    });
    return e;
  } finally {
    useLoginModal.setState({ busy: false });
  }
}
