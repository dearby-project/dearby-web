import { ANDROID_CERT_FINGERPRINTS, ANDROID_PACKAGE } from '../app-links';

// Android 앱 링크의 연결 파일(/.well-known/assetlinks.json): 이 웹 주소를 여는 앱(패키지와 서명 인증서 지문).
// 빌드할 때 한 번 만들어 정적으로 낸다. 지문이 하나도 없으면 내지 않는다(404): 지문 없는 선언은 어느 앱도 가리키지 못한다
export const dynamic = 'force-static';

export function GET() {
  if (ANDROID_CERT_FINGERPRINTS.length === 0)
    return new Response(null, { status: 404 });
  return Response.json([
    {
      relation: ['delegate_permission/common.handle_all_urls'],
      target: {
        namespace: 'android_app',
        package_name: ANDROID_PACKAGE,
        sha256_cert_fingerprints: ANDROID_CERT_FINGERPRINTS,
      },
    },
  ]);
}
