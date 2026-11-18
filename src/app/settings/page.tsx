import type { Metadata } from 'next';
import packageJson from '../../../package.json';
import { SettingsPage } from '@/views/settings';

export const metadata: Metadata = { title: '설정' };

// 배포 커밋: Vercel이 빌드할 때 주는 VERCEL_GIT_COMMIT_SHA의 앞 7자리. 없으면(로컬 빌드) 버전만 보인다
const commit = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7);

// 바닥 줄의 버전은 빌드할 때 package.json에서 읽어 넘긴다(화면 코드에 package.json 전체를 싣지 않게)
export default function Page() {
  return (
    <SettingsPage
      version={
        commit ? `${packageJson.version} (${commit})` : packageJson.version
      }
    />
  );
}
