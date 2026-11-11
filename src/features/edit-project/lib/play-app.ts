import type { PlayApp, RelatedApp } from '@/entities/project';

/** Play Console에서 불러온 앱을 폼의 관련 앱 모양으로(서버는 다른 Google Play 앱과 똑같이 링크로 넣은 앱으로 저장한다) */
export const playRelatedApp = (app: PlayApp, name: string): RelatedApp => ({
  appLinkType: 'GOOGLE_PLAY',
  appPlatform: 'ANDROID',
  url: app.url,
  name,
  iconUrl: null,
  developer: null,
  released: null,
  appSource: 'LINK',
});
