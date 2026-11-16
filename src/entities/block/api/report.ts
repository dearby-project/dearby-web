'use client';

import { useMutation } from '@tanstack/react-query';
import { authorizedFetch } from '@/entities/session';

// 프로필 신고(dearby-server docs/api/report.md). 차단과 따로다: 신고해도 차단되지 않고 차단해도 신고되지 않는다

/** 사유. OTHER(기타)는 detail이 꼭 있어야 한다 */
export type ReportReason = 'IMPERSONATION' | 'SPAM' | 'INAPPROPRIATE' | 'OTHER';

/** 신고 내용 최대 글자 수(서버가 유니코드 문자로 센다) */
export const REPORT_DETAIL_MAX = 500;

/** 프로필 신고하기(POST /v1/reports/profiles). 같은 사람을 처리 전에 다시 신고하면 409 REPORT_ALREADY_PENDING */
export function useReportProfile() {
  return useMutation({
    mutationFn: (body: {
      handle: string;
      reason: ReportReason;
      detail: string | null;
    }) =>
      authorizedFetch<{ id: string; createdAt: string }>(
        '/v1/reports/profiles',
        { method: 'POST', body },
      ),
  });
}
