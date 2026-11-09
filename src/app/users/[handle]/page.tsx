import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { getPublicProfile, isHandleFormat } from '@/entities/profile';
import { UserProfilePage } from '@/views/user-profile';

// 다른 사람 프로필(웹 주소 /users/{핸들}, API GET /v1/profiles/{핸들}). 서버에서 불러 메신저 링크 미리 보기용 제목·설명을 넣는다.
// 메타데이터와 페이지가 같은 주소를 불러 Next가 요청 하나로 합친다. 없는 핸들은 not-found.tsx(404)
// loading.tsx를 두지 않는다: 스트리밍이 먼저 시작되면 없는 핸들도 404가 아니라 200으로 나간다(소문자로 넘기기도 308이 아니게 된다)

export async function generateMetadata({
  params,
}: PageProps<'/users/[handle]'>): Promise<Metadata> {
  const profile = await getPublicProfile((await params).handle);
  if (!profile) return { title: '프로필을 찾을 수 없어요 · Dearby' };
  const title = `${profile.name} (@${profile.handle})`;
  // 공개로 켠 직업·소개만 온다. 둘 다 없으면 설명 없이 제목만
  const description =
    [profile.job, profile.bio?.replace(/\s*\n\s*/g, ' ')]
      .filter(Boolean)
      .join(' · ') || undefined;
  return {
    title: `${title} · Dearby`,
    description,
    openGraph: {
      type: 'profile',
      siteName: 'Dearby',
      title,
      description,
      username: profile.handle,
    },
  };
}

export default async function Page({ params }: PageProps<'/users/[handle]'>) {
  const { handle } = await params;
  // 핸들은 소문자로 저장된다. 대문자가 섞인 주소는 소문자 주소로 영구히 넘겨 한 프로필이 주소 하나로 모이게 한다(#12).
  // 핸들 형식일 때만 넘긴다: 핸들 문자는 주소에 그대로 써도 되고, 형식이 아닌 주소는 넘기지 않고 바로 404다
  const lower = handle.toLowerCase();
  if (handle !== lower && isHandleFormat(lower))
    permanentRedirect(`/users/${lower}`);
  const profile = await getPublicProfile(handle);
  if (!profile) notFound();
  return <UserProfilePage profile={profile} />;
}
