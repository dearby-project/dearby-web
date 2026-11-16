import type { AnnounceResult, Participant } from '@/entities/participation';

/** 대기 중인 지원자를 지금 단계로 묶은 것. 단계를 적지 않은 활동은 stageId · name이 null인 묶음 하나다 */
export type StageGroup = {
  stageId: string | null;
  name: string | null;
  /** 활동의 마지막 단계인지(통과하면 확정) */
  last: boolean;
  people: Participant[];
};

/** 고른 트랙을 모두 가진 사람인지(구분마다 하나를 고른다. 고르지 않은 구분은 모두) */
export const inTracks = (participant: Participant, trackIds: string[]) =>
  trackIds.every((id) => participant.trackIds?.includes(id) ?? false);

/**
 * 발표하면 어떻게 되는지(누르기 전에 보이는 수). 통과는 마지막 단계면 확정, 아니면 다음 단계다.
 * 트랙에 따라 그 사람에게 남은 단계가 없을 수 있는데(다른 트랙에만 있는 단계) 그 경우는 서버만 알아 실제 수는 발표 뒤 응답이 정한다
 */
export function previewOf(group: StageGroup, trackIds: string[]) {
  const people = group.people.filter((participant) =>
    inTracks(participant, trackIds),
  );
  const passed = people.filter(
    (participant) => participant.selection?.mark === 'PASSED',
  ).length;
  const failed = people.filter(
    (participant) => participant.selection?.mark === 'FAILED',
  ).length;
  return {
    advanced: group.last ? 0 : passed,
    confirmed: group.last ? passed : 0,
    rejected: failed,
    unmarked: people.length - passed - failed,
  };
}

/** 발표 결과 한 줄: "발표했어요 · 다음 단계 2명 · 확정 1명 · 탈락 1명" */
export function announceText(result: AnnounceResult) {
  const parts = [
    result.advanced > 0 && `다음 단계 ${result.advanced}명`,
    result.confirmed > 0 && `확정 ${result.confirmed}명`,
    result.rejected > 0 && `탈락 ${result.rejected}명`,
  ].filter(Boolean);
  return parts.length > 0
    ? `발표했어요 · ${parts.join(' · ')}`
    : '발표할 표시가 없었어요';
}

/** 묶음 제목: 단계 이름(없으면 "지원자") */
export const groupTitle = (group: StageGroup) => group.name ?? '지원자';
