import { ACCEPT_LANGUAGE, API_ORIGIN } from '@/shared/api';
import { isHandleFormat } from '../lib/handle';
import type { PublicProfile } from '../model/types';

/**
 * 다른 사람의 공개용 프로필(GET /v1/profiles/{handle}, 토큰 없이 부른다). 서버 컴포넌트에서 쓴다.
 * 핸들 형식이 아니거나 그 핸들의 프로필이 없으면 null이고, 그 밖의 실패는 던진다.
 * 핸들은 대소문자를 가리지 않는다. 주인이 공개 항목을 바꾸면 바로 보이도록 매번 새로 받는다.
 */
export async function getPublicProfile(
  handle: string,
): Promise<PublicProfile | null> {
  const normalized = handle.toLowerCase();
  if (!isHandleFormat(normalized)) return null;
  const response = await fetch(
    `${API_ORIGIN}/v1/profiles/${encodeURIComponent(normalized)}`,
    { cache: 'no-store', headers: ACCEPT_LANGUAGE },
  );
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`프로필 API ${response.status}`);
  return (await response.json()) as PublicProfile;
}
