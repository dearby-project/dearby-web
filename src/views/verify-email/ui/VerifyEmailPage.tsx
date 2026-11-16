import { Wordmark } from '@dearby/design-system';
import { VerifyEmailFlow } from './VerifyEmailFlow';

/**
 * 이메일 인증 링크 페이지(/verify-email)의 틀. 서버 컴포넌트이고 Firebase로 인증하는 상호작용만 VerifyEmailFlow(잎 클라이언트 컴포넌트)가 맡는다.
 * 앱 셸(탭 막대 · 화면 머리) 없이 가운데 한 열이다
 */
export function VerifyEmailPage({
  affiliation = false,
}: {
  /** 소속 인증 링크(/verify-affiliation)인지 */
  affiliation?: boolean;
}) {
  return (
    <main className="grid min-h-dvh place-items-center bg-background p-6">
      <div className="flex w-full max-w-[360px] flex-col items-center gap-8 text-center">
        <Wordmark height={26} />
        <VerifyEmailFlow affiliation={affiliation} />
      </div>
    </main>
  );
}
