'use client';

import { useState } from 'react';
import { ActionTile, toast } from '@dearby/design-system';
import type { ActivityRecord } from '@/entities/activity';
import { fetchActivityCalendar, saveFile } from '@/entities/calendar-feed';
import { readRememberedTracks } from '@/features/activity-timeline';
import { ApiError, errorMessage } from '@/shared/api';

/** 받지 못한 까닭의 문장 */
function failText(error: unknown) {
  if (error instanceof ApiError && error.code === 'NOT_CONFIRMED')
    return '참여가 확정된 뒤에 파일로 받을 수 있어요';
  if (error instanceof ApiError && error.status === 404)
    return '파일로 받을 일정이 없어요';
  return errorMessage(error, '파일을 받지 못했어요. 다시 시도해 주세요');
}

/**
 * 활동 상세 행동 타일 "파일로 받기"(계약 02 "캘린더로 내보내기", 서버 #263): 이 활동의 일정을 ics 파일 하나로 내려받는다.
 * 로그인했으면 토큰을 붙여(확정된 참가자는 내 구분 · 바쁨 · 접속 링크), 아니면 이 기기에서 고른 트랙으로(한가함) 받는다.
 * 받은 시점의 내용이라 바뀐 일정은 캘린더 구독이 반영한다. 승인이 필요한 활동은 확정 전 409 NOT_CONFIRMED
 */
export function CalendarFileTile({ activity }: { activity: ActivityRecord }) {
  const [busy, setBusy] = useState(false);
  return (
    <ActionTile
      icon="calendarAlt"
      label={busy ? '받는 중…' : '파일로 받기'}
      onClick={async () => {
        if (busy) return;
        setBusy(true);
        try {
          const file = await fetchActivityCalendar(
            activity.id,
            readRememberedTracks(activity.id) ?? [],
            activity.name,
          );
          saveFile(file.blob, file.name);
          toast('캘린더 파일을 받았어요. 바뀐 일정은 캘린더 구독에 들어가요');
        } catch (error) {
          toast(failText(error));
        } finally {
          setBusy(false);
        }
      }}
    />
  );
}
