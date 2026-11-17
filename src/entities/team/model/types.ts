import type { MyActivity } from '@/entities/participation';
import type { Contact } from '@/entities/profile';

// 팀(dearby-server docs/api/team.md, #274 · #275)

/** 지원 방식: 개인(기본) · 팀으로만 · 개인 또는 팀 */
export type TeamApplyMode = 'INDIVIDUAL' | 'TEAM' | 'EITHER';

type DateTime = { date: string; time: string | null };

/** 활동의 팀 설정(GET · PUT …/team-settings). formationPeriod · formationOpen은 응답만 */
export type TeamSettings = {
  applyMode: TeamApplyMode;
  minMembers: number | null;
  maxMembers: number | null;
  /** 활동 안 팀 꾸리기(팀 c) */
  inActivity: boolean;
  formation: { from: DateTime | null; to: DateTime | null };
  formationPeriod?: { from: DateTime | null; to: DateTime | null };
  formationOpen?: boolean;
};

/** 팀 설정 바꾸기 본문(통째로 바꾸기) */
export type TeamSettingsBody = Pick<
  TeamSettings,
  'applyMode' | 'minMembers' | 'maxMembers' | 'inActivity' | 'formation'
>;

/** 사람 한 줄(팀원 · 초대의 받는 사람 · 보낸 사람) */
export type TeamPerson = {
  userId: string;
  handle: string | null;
  name: string | null;
  imageUrl: string | null;
};

export type TeamMember = TeamPerson & {
  leader: boolean;
  joinedAt: string;
  /**
   * 내게 보이는 그 팀원의 연락처(서버 #279 "팀원의 연락처"): 공개로 켠 연락처와 그 팀원이 내게 건넨 명함에 담은 연락처.
   * 지원 전 팀을 그 팀원이 볼 때 나를 뺀 팀원에게만 실리고, 그 밖(활동 안 팀 · 호스트가 나눈 팀 · 내 줄 · 옛 서버)은 null · 없음
   */
  contacts?: Contact[] | null;
  /** 그 팀원이 내게 건넨 명함(받은 명함 id). 건네지 않았거나 거뒀으면 null */
  receivedCardId?: string | null;
};

/** 초대(INVITE: 팀장이 회원을) · 합류 요청(JOIN_REQUEST) */
export type TeamInvitation = {
  id: string;
  kind: 'INVITE' | 'JOIN_REQUEST';
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'CANCELLED';
  team: {
    id: string;
    activityId: string;
    name: string;
    origin: TeamOrigin;
  };
  /** 팀원이 될 사람 */
  user: TeamPerson;
  sender: TeamPerson;
  message: string | null;
  reply: string | null;
  createdAt: string;
  answeredAt: string | null;
};

/** 꾸린 쪽: 지원 전에 참가자가 · 활동 안에서 참가자가 · 호스트가 */
export type TeamOrigin = 'PRE_APPLY' | 'IN_ACTIVITY' | 'HOST';

export type Team = {
  id: string;
  activityId: string;
  name: string;
  intro: string | null;
  origin: TeamOrigin;
  /** 꾸리는 중 · 지원함(지원 전 팀만) · 활동 중 */
  status: 'FORMING' | 'APPLIED' | 'ACTIVE';
  leaderId: string | null;
  members: TeamMember[];
  /** 기다리는 초대 · 합류 요청. 팀원 · 호스트에게만 실린다 */
  invitations: TeamInvitation[];
  minMembers: number | null;
  maxMembers: number | null;
  /** 지금 팀원이 팀을 고칠 수 있는지(모집 마감 전 · 활동 안 팀 꾸리기 기간) */
  editable: boolean;
  appliedAt: string | null;
  createdAt: string;
  /** 인원 범위 밖이면 BELOW_MIN · ABOVE_MAX(호스트 배정의 경고) */
  sizeWarning?: 'BELOW_MIN' | 'ABOVE_MAX' | null;
  /**
   * 바깥에서 지원하는 활동(수집한 활동, joinMode EXTERNAL)의 팀인지(서버 #283). true면 앱으로 지원하지 않고
   * 팀장이 팀의 기록(지원함 · 단계 결과)을 남긴다. 그런 팀의 status는 늘 FORMING이다. 옛 서버는 없음
   */
  selfRecorded?: boolean;
};

/** 팀 기록 결과(PUT …/record · PUT · DELETE …/stage-records): 팀장 자신의 내 활동과 남긴 사람 · 건너뛴 사람 */
export type TeamRecordResult = {
  myActivity: MyActivity;
  appliedUserIds: string[];
  /** 남길 수 없어 건너뛴 팀원(지원함이 아님 · 그 일정이 그 사람의 구분에 없음 · 담지 않음) */
  skippedUserIds: string[];
};
