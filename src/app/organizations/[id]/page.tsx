import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getOrganization } from '@/entities/organization';
import { OrganizationPage } from '@/views/organization';

// 조직 화면(웹 주소 /organizations/{id}, API GET /v1/organizations/{id}). 프로그램 화면과 같은 방식으로 서버에서 불러 404와 제목을 만든다
export async function generateMetadata({
  params,
}: PageProps<'/organizations/[id]'>): Promise<Metadata> {
  const organization = await getOrganization((await params).id);
  if (!organization) return { title: '조직을 찾을 수 없어요 · Dearby' };
  return { title: `${organization.name} · Dearby` };
}

export default async function Page({
  params,
}: PageProps<'/organizations/[id]'>) {
  const organization = await getOrganization((await params).id);
  if (!organization) notFound();
  return <OrganizationPage organization={organization} />;
}
