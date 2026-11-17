import { ApiError, errorMessage } from '@/shared/api';

/** 팀 API의 409 · 403 문장(서버 docs/api/team.md). 모르는 것은 서버 문장, 그것도 없으면 fallback */
const TEAM_MESSAGES: Record<string, string> = {
  TEAMS_NOT_ACCEPTED: '이 활동은 팀으로 지원받지 않아요',
  TEAM_LOCKED: '모집이 끝나 팀을 고칠 수 없어요',
  ALREADY_IN_TEAM: '이미 이 활동의 다른 팀에 들어 있어요',
  ALREADY_APPLIED: '이미 이 활동에 개인으로 지원했어요',
  NOT_TEAM_LEADER: '팀장만 할 수 있어요',
  TEAM_MEMBER_NOT_FOUND: '그 사이 팀을 나간 사람이에요',
  LEADER_MUST_TRANSFER: '팀장을 다른 팀원에게 넘긴 뒤에 나갈 수 있어요',
  TEAM_APPLIED: '지원한 팀은 지원을 취소한 뒤에 해체할 수 있어요',
  NOT_CONNECTED:
    '서로 명함을 주고받았거나 참가자 목록에서 서로 보이는 사람만 초대할 수 있어요',
  USER_BLOCKED:
    '차단한 사람은 초대할 수 없어요. 설정 › 차단한 사람에서 풀 수 있어요',
  INVITATION_CLOSED: '이미 답했거나 거둔 초대예요',
  INVITATION_NOT_FOUND: '초대를 찾을 수 없어요',
  TEAM_FULL: '팀이 최대 인원이에요',
  ALREADY_INVITED: '이미 초대해 답을 기다리고 있어요',
  TOO_MANY_INVITATIONS:
    '답을 기다리는 초대가 10건이에요. 답을 받거나 거둔 뒤에 보내 주세요',
  TEAM_SIZE_OUT_OF_RANGE: '팀원 수가 지원할 수 있는 인원 범위 밖이에요',
  RECRUITMENT_NOT_OPEN: '모집 중이 아니에요',
  MEMBER_ALREADY_APPLIED: '이미 이 활동에 지원한 팀원이 있어요',
  APPLICATION_DECIDED: '확정된 팀의 지원서는 고칠 수 없어요',
  ACTIVITY_STARTED: '활동이 시작돼 팀 지원을 취소할 수 없어요',
  TEAM_NOT_APPLIED: '지원하지 않은 팀이에요',
  FULL: '정원이 찼어요',
  TEAM_ONLY: '이 활동은 팀으로만 지원받아요',
  IN_TEAM: '팀에 든 사람은 팀으로 지원해요. 팀장이 지원하면 함께 신청돼요',
  TEAM_APPLICATION: '팀으로 낸 신청은 팀장이 바꿔요',
  NOT_PARTICIPANT: '참여가 확정된 사람만 할 수 있어요',
  CANNOT_INVITE: '이 사람은 지금 초대를 받지 않아요',
  NO_TEAM_LEADER: '팀장이 없는 팀이에요. 호스트에게 요청해 주세요',
  ALREADY_REQUESTED: '이미 합류를 요청해 답을 기다리고 있어요',
  CANNOT_REQUEST: '이 팀에는 합류를 요청할 수 없어요',
  NOT_APP_JOIN: '바깥에서 지원하는 활동이라 앱으로 지원하지 않아요',
  APP_JOIN_ACTIVITY: '앱으로 지원하는 활동의 팀은 팀 기록을 남기지 않아요',
  NOT_APPLIED: '지원함을 먼저 남겨 주세요',
  STAGE_NOT_IN_MY_SCHEDULES: '팀장이 고른 트랙에 없는 단계예요',
  MY_ACTIVITY_NOT_FOUND: '지원함을 먼저 남겨 주세요',
  DECIDE_AS_TEAM:
    '팀으로 지원한 사람은 팀 단위로 정해요. 목록의 팀 줄에서 정해 주세요',
};

export function teamErrorMessage(error: unknown, fallback: string) {
  if (error instanceof ApiError) {
    if (error.code === 'TRACK_FULL')
      return typeof error.body?.trackName === 'string'
        ? `${error.body.trackName} 정원이 찼어요`
        : '트랙 정원이 찼어요';
    if (error.code && TEAM_MESSAGES[error.code])
      return TEAM_MESSAGES[error.code];
  }
  return errorMessage(error, fallback);
}

/** 지원 방식 이름 */
export const APPLY_MODE_LABEL = {
  INDIVIDUAL: '개인',
  TEAM: '팀',
  EITHER: '개인 또는 팀',
} as const;
