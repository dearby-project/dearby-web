import { APP_PATHS, IOS_APP_ID } from '../app-links';

// iOS 유니버설 링크의 연결 파일(/.well-known/apple-app-site-association). Apple은 확장자 없는 이 주소를 리다이렉트 없이,
// `Content-Type: application/json`으로 받아야 한다. 빌드할 때 한 번 만들어 정적으로 낸다(요청마다 만들지 않는다)
export const dynamic = 'force-static';

export function GET() {
  return Response.json({
    applinks: {
      details: [
        {
          appIDs: [IOS_APP_ID],
          components: APP_PATHS.map((path) => ({ '/': path })),
        },
      ],
    },
  });
}
