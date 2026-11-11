import type { ActivitySummary } from '@/entities/activity';

// 서버 내 활동(docs/api/participation.md "내 활동"). 화면이 쓰는 칸만 적는다

/** 앱 참여 신청의 승인 상태. 없으면(null) 본인 기록이다 */
export type ApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export type MyActivity = {
  activityId: string;
  saveType: 'APPLIED' | 'BOOKMARKED' | 'CALENDAR';
  status:
    'PARTICIPATING' | 'WAITING' | 'SELECTING' | 'BOOKMARKED' | 'ENDED' | null;
  approvalStatus: ApprovalStatus | null;
  activity: ActivitySummary;
};
