import type { AppNotification } from '../model/types';

// 알림 행의 보일 것 고르기(docs/api/notification.md "클라이언트가 할 일")

/** 디자인 시스템 NotificationRow의 종류 배지. 모르는 종류는 배지 없이(null) */
export type NotificationBadge =
  'result' | 'open' | 'deadline' | 'event' | 'card';

export function badgeOf(
  notification: AppNotification,
): NotificationBadge | null {
  switch (notification.type) {
    case 'STAGE_QUESTION':
    case 'SELECTION_RESULT':
    // 지난 활동 추가(서버 #295): 호스트의 확인 · 운영자의 이음 · 반려도 결과 알림
    case 'CONFIRMATION_RESULT':
    case 'PAST_ACTIVITY_REQUEST_RESULT':
      return 'result';
    case 'NEW_RECRUITMENT':
    case 'RECRUITMENT_OPENED':
    case 'ASSIGNMENT_POSTED':
    // 호스트에게 온 참여 확인 요청: 할 일이 생겼다는 알림
    case 'CONFIRMATION_REQUESTED':
      return 'open';
    case 'RECRUITMENT_DEADLINE':
    case 'ASSIGNMENT_DUE':
      return 'deadline';
    case 'EVENT_REMINDER':
    case 'TIMETABLE_MORNING':
    // 회차 취소 · 쉬는 날(서버 #262): 일정이 바뀐 알림이라 일정 배지
    case 'OCCURRENCE_CANCELLED':
    case 'OCCURRENCE_SKIPPED':
      return 'event';
    case 'CARD_EXCHANGED':
    case 'CARD_EXCHANGE_REQUEST':
      return 'card';
    default:
      return null;
  }
}

/** 굵은 앞부분과 나머지. message가 subject로 시작하지 않으면(옛 알림) 굵은 곳 없이 글 전체 */
export function splitMessage({ subject, message }: AppNotification) {
  return subject && message.startsWith(subject)
    ? { subject, rest: message.slice(subject.length) }
    : { subject: '', rest: message };
}

/**
 * 누르면 열 곳. 명함 교환(CARD_EXCHANGED)은 받은 명함(receivedCardId)이 있으면 연락처의 그 명함,
 * 없으면 가입하지 않은 사람이 받은 것이면 내 QR, 아니면 상대 프로필(@핸들), 그것도 없으면 내 QR.
 * 과제(ASSIGNMENT_POSTED · ASSIGNMENT_DUE)는 활동 상세에서 그 과제(?assignment=), 그 밖은(선발 결과 · 열리면 알림 · 팔로우한 곳의 새 모집(NEW_RECRUITMENT) · 회차 취소 · 쉬는 날 · 모르는 종류)
 * activityId의 활동 상세(회차 취소 · 쉬는 날은 일정 카드의 "바뀐 일정"에 보인다). 팀 초대 · 합류 요청 · 배정은 그 활동의 팀 화면(/activities/{id}/team),
 * 팀이 최소 인원보다 적어짐은 호스트의 참여자 화면. 지난 활동 추가(서버 #295): 호스트에게 온 참여 확인 요청(CONFIRMATION_REQUESTED)은 호스트의 참여자 화면(위쪽 "참여 확인 요청"),
 * 확인 · 거절 결과(CONFIRMATION_RESULT)는 활동 상세, 등록 요청의 결과(PAST_ACTIVITY_REQUEST_RESULT)는 이었으면 활동 상세 · 반려면 내 활동의 "지난 활동 추가" 시트(내 등록 요청 목록).
 * 열 곳이 없으면 null
 */
export function targetOf(notification: AppNotification): string | null {
  const { data } = notification;
  if (notification.type === 'CARD_EXCHANGED') {
    if (data.receivedCardId)
      return `/contacts/${encodeURIComponent(data.receivedCardId)}`;
    if (data.guest === 'true' || !data.handle) return '/qr';
    return `/users/${encodeURIComponent(data.handle)}`;
  }
  // 동아리 등록 요청의 결과(서버 #269): 승인이면 그 동아리, 거절이면 설정 › 소속의 내 요청
  if (notification.type === 'CLUB_REQUEST_RESULT')
    return data.result === 'APPROVED' && data.organizationId
      ? `/organizations/${encodeURIComponent(data.organizationId)}`
      : '/settings/affiliations';
  // 지난 활동 등록 요청의 결과(서버 #295): 활동에 이었으면 그 활동(activityId), 반려면 내 등록 요청 목록
  if (
    notification.type === 'PAST_ACTIVITY_REQUEST_RESULT' &&
    data.result !== 'LINKED'
  )
    return '/my-activities?past=requests';
  if (!notification.activityId) return null;
  const activity = `/activities/${encodeURIComponent(notification.activityId)}`;
  // 팀(서버 team.md "알림"): 초대 · 합류 요청 · 배정은 그 활동의 팀 화면, 최소 인원보다 적어진 팀은 호스트의 참여자 화면
  if (
    notification.type === 'TEAM_INVITED' ||
    notification.type === 'TEAM_JOIN_REQUESTED' ||
    notification.type === 'TEAM_ASSIGNED'
  )
    return `${activity}/team`;
  if (
    notification.type === 'TEAM_BELOW_MIN' ||
    notification.type === 'CONFIRMATION_REQUESTED'
  )
    return `/open/activities/${encodeURIComponent(notification.activityId)}/participants`;
  // 과제 알림은 활동 상세에서 그 과제를 띄운다
  return (notification.type === 'ASSIGNMENT_POSTED' ||
    notification.type === 'ASSIGNMENT_DUE') &&
    data.assignmentId
    ? `${activity}?assignment=${encodeURIComponent(data.assignmentId)}`
    : activity;
}
