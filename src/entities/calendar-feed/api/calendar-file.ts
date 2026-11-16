'use client';

import { authorizedResponse } from '@/entities/session';
import { ApiError } from '@/shared/api';

// 파일로 받기(dearby-server docs/api/calendar-feed.md "파일로 받기", 서버 #263): 활동 하나의 일정을 ics 파일 하나로.
// 받은 시점의 내용이라 바뀌어도 반영되지 않는다(반영은 구독 주소). 토큰이 있고 확정된 참가자면 내 구분의 일정이 "바쁨"과 접속 링크로,
// 그 밖은 고른 구분(trackIds, 빼면 공통 일정만)이 "한가함"으로 온다. 승인이 필요한 활동은 확정된 뒤에만(409 NOT_CONFIRMED)

/** Content-Disposition의 파일 이름(filename*=UTF-8''… 먼저, 없으면 filename=…). 읽지 못하면 null */
export function fileNameOf(disposition: string | null) {
  if (!disposition) return null;
  const encoded = /filename\*=UTF-8''([^;]+)/i.exec(disposition)?.[1];
  if (encoded) {
    try {
      return decodeURIComponent(encoded.trim());
    } catch {
      // 아래 filename으로
    }
  }
  return /filename="?([^";]+)"?/i.exec(disposition)?.[1]?.trim() ?? null;
}

/**
 * 활동의 ics 파일(GET /v1/activities/{id}/calendar.ics?trackIds=)을 받는다. 실패하면 ApiError(status · code)를 던진다.
 * 이름은 서버가 준 것(활동 이름.ics), 없으면 fallbackName
 */
export async function fetchActivityCalendar(
  activityId: string,
  trackIds: string[],
  fallbackName: string,
): Promise<{ blob: Blob; name: string }> {
  const query = trackIds.length
    ? `?trackIds=${trackIds.map(encodeURIComponent).join(',')}`
    : '';
  const response = await authorizedResponse(
    `/v1/activities/${encodeURIComponent(activityId)}/calendar.ics${query}`,
  );
  if (!response.ok) {
    const body = (await response.json().catch(() => undefined)) as
      Record<string, unknown> | undefined;
    const text = (value: unknown) =>
      typeof value === 'string' ? value : undefined;
    throw new ApiError(
      response.status,
      text(body?.detail),
      text(body?.code),
      body,
    );
  }
  return {
    blob: await response.blob(),
    name:
      fileNameOf(response.headers.get('Content-Disposition')) ??
      `${fallbackName}.ics`,
  };
}

/** 받은 파일을 기기에 저장한다(내려받기 링크를 한 번 눌러 준다) */
export function saveFile(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  // 내려받기가 시작된 뒤 주소를 푼다
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
