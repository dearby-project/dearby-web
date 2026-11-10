import { API_ORIGIN } from '@/shared/api';
import { isUuid } from '@/shared/lib';
import type { Program } from '../model/types';

/**
 * 프로그램 한 건(GET /v1/programs/{id}, 토큰 없이). 서버 컴포넌트에서 쓴다.
 * UUID가 아니거나 없는 프로그램이면 null이고, 그 밖의 실패는 던진다. 개수는 응답을 만든 시각의 것이라 매번 새로 받는다
 */
export async function getProgram(id: string): Promise<Program | null> {
  if (!isUuid(id)) return null;
  const response = await fetch(
    `${API_ORIGIN}/v1/programs/${encodeURIComponent(id)}`,
    { cache: 'no-store' },
  );
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`프로그램 API ${response.status}`);
  return (await response.json()) as Program;
}
