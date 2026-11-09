import packageJson from '../../../package.json';
import { SettingsPage } from '@/views/settings';

// 바닥 줄의 버전은 빌드할 때 package.json에서 읽어 넘긴다(화면 코드에 package.json 전체를 싣지 않게)
export default function Page() {
  return <SettingsPage version={packageJson.version} />;
}
