import { KIND_NAMES } from '@/entities/program';
import type {
  MyActivity,
  MyEntry,
  PastActivityValues,
  PersonalActivity,
  PersonalRecord,
} from '../model/types';

/** 개인 기록(활동이 없는 줄)인지. 옛 서버에는 kind가 없어 activity가 null인 것으로도 안다 */
export const isPersonal = (entry: MyEntry): entry is PersonalActivity =>
  entry.kind === 'PERSONAL' || entry.activity === null;

/** 활동의 줄만 남긴다(홈 · 시간표처럼 활동 행에 맞추는 화면). 서버는 개인 기록도 섞어 준다 */
export const activitiesOf = (items: MyEntry[]): MyActivity[] =>
  items.filter((entry): entry is MyActivity => !isPersonal(entry));

/** 조직 이름(고른 조직이 있으면 그 이름, 없으면 적은 글). 둘 다 없으면 undefined */
export const personalOrganization = (
  values: Pick<PersonalRecord, 'organization' | 'organizationName'>,
) => values.organization?.name ?? values.organizationName ?? undefined;

/** `yyyy-MM` → "2024.03" */
export const monthText = (month: string) => month.replace('-', '.');

/** 기간 글: "2024.03 ~ 2024.04", 끝을 모르면 "2024.03 ~ 진행 중" */
export const personalPeriod = (
  values: Pick<PastActivityValues, 'from' | 'to'>,
) =>
  `${monthText(values.from)} ~ ${values.to ? monthText(values.to) : '진행 중'}`;

/** 개인 기록의 보조 글: 종류 · 기간 */
export const personalSubtitle = (values: PastActivityValues) =>
  `${KIND_NAMES[values.kind]} · ${personalPeriod(values)}`;

/**
 * 개인 기록이 이어진 상태 글(위 요청 상태): 대기는 운영자가 보기 전, 반려는 사유와 함께. 어느 쪽이든 기록은 개인 기록으로 남는다
 */
export const requestStateText = ({
  requestStatus,
  reason,
}: Pick<PersonalRecord, 'requestStatus' | 'reason'>) =>
  requestStatus === 'REJECTED'
    ? `반려됨${reason ? ` · ${reason}` : ''}`
    : '운영자가 확인하기 전이에요';

/** 요청 목록의 상태 글 */
export const requestStatusText = (status: 'PENDING' | 'LINKED' | 'REJECTED') =>
  ({
    PENDING: '확인 기다리는 중',
    LINKED: '활동에 이어짐',
    REJECTED: '반려됨',
  })[status];
