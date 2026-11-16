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
 * 발표하면 어떻게 되는지를 화면이 센 것(서버 미리 보기를 받지 못했을 때 쓴다). 통과는 그 사람의 마지막 단계면(selection.lastStage,
 * 없는 옛 서버면 활동의 마지막 단계인지) 확정, 아니면 다음 단계다. 표시하지 않은 사람 수는 늘 화면이 센다
 */
export function previewOf(group: StageGroup, trackIds: string[]) {
  const people = group.people.filter((participant) =>
    inTracks(participant, trackIds),
  );
  const passed = people.filter(
    (participant) => participant.selection?.mark === 'PASSED',
  );
  const last = (participant: Participant) =>
    participant.selection?.lastStage ?? group.last;
  const failed = people.filter(
    (participant) => participant.selection?.mark === 'FAILED',
  ).length;
  return {
    advanced: passed.filter((participant) => !last(participant)).length,
    confirmed: passed.filter(last).length,
    rejected: failed,
    unmarked: people.length - passed.length - failed,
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
