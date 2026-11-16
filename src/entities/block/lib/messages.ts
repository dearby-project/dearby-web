import { ApiError } from '@/shared/api';

/** 설정의 차단한 사람 화면 주소 */
export const BLOCKS_PATH = '/settings/blocks';

/** 내가 차단한 사람과 명함을 주고받으려 했는지(409 USER_BLOCKED: QR 찍기 · 나도 명함 주기) */
export const isUserBlocked = (error: unknown) =>
  error instanceof ApiError && error.code === 'USER_BLOCKED';

/** USER_BLOCKED의 안내. 상대가 나를 차단한 경우는 서버가 드러내지 않는다(없는 코드 · 없는 명함과 같다) */
export const USER_BLOCKED_MESSAGE =
  '차단한 사람과는 명함을 주고받을 수 없어요. 설정 › 차단한 사람에서 풀 수 있어요';
