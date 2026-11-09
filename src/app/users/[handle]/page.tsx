import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPublicProfile } from '@/entities/profile';
import { UserProfilePage } from '@/views/user-profile';

// 다른 사람 프로필(웹 주소 /users/{핸들}, API GET /v1/profiles/{핸들}). 서버에서 불러 메신저 링크 미리 보기용 제목·설명을 넣는다.
// 메타데이터와 페이지가 같은 주소를 불러 Next가 요청 하나로 합친다. 없는 핸들은 not-found.tsx(404)
// loading.tsx를 두지 않는다: 스트리밍이 먼저 시작되면 없는 핸들도 404가 아니라 200으로 나간다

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
  const profile = await getPublicProfile((await params).handle);
  if (!profile) notFound();
  return <UserProfilePage profile={profile} />;
}
