import { API_ORIGIN } from '@/shared/api';
import { isUuid } from '@/shared/lib';
import type { Organization } from '../model/types';

/**
 * 조직 한 건(GET /v1/organizations/{id}, 토큰 없이). 서버 컴포넌트에서 쓴다.
 * UUID가 아니거나 없는 조직이면 null이고, 그 밖의 실패는 던진다
 */
export async function getOrganization(
  id: string,
): Promise<Organization | null> {
  if (!isUuid(id)) return null;
  const response = await fetch(
    `${API_ORIGIN}/v1/organizations/${encodeURIComponent(id)}`,
    { cache: 'no-store' },
  );
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`조직 API ${response.status}`);
  return (await response.json()) as Organization;
}
