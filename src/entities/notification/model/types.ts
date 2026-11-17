// 서버 알림(docs/api/notification.md "알림 기록"). 글은 보낸 때의 것이다

export type NotificationType =
  | 'STAGE_QUESTION'
  | 'NEW_RECRUITMENT'
  | 'RECRUITMENT_DEADLINE'
  | 'EVENT_REMINDER'
  | 'CARD_EXCHANGE_REQUEST'
  | 'RECRUITMENT_OPENED'
  | 'CARD_EXCHANGED'
  | 'SELECTION_RESULT'
  | 'TIMETABLE_MORNING'
  | 'ASSIGNMENT_POSTED'
  | 'ASSIGNMENT_DUE'
  | 'OCCURRENCE_CANCELLED'
  | 'OCCURRENCE_SKIPPED'
  | 'CLUB_REQUEST_RESULT'
  | 'TEAM_INVITED'
  | 'TEAM_JOIN_REQUESTED'
  | 'TEAM_ASSIGNED'
  | 'TEAM_BELOW_MIN'
  | 'CONFIRMATION_REQUESTED'
  | 'CONFIRMATION_RESULT'
  | 'PAST_ACTIVITY_REQUEST_RESULT'
  // 모르는 종류(웹이 오래됐을 때)
  | (string & {});

export type AppNotification = {
  id: string;
  type: NotificationType;
  /** 굵게 그릴 앞부분. message는 늘 이것으로 시작한다 */
  subject: string;
  message: string;
  iconUrl: string | null;
  thumbnailUrl: string | null;
  activityId: string | null;
  data: Record<string, string>;
  createdAt: string;
  readAt: string | null;
};

export type NotificationPage = { items: AppNotification[]; totalCount: number };

/** 알림 설정(GET · PATCH /v1/notification-settings/me). 푸시만 켜고 끈다 */
export type NotificationSettings = {
  newRecruitment: boolean;
  stageQuestion: boolean;
  eventInProgress: boolean;
};
