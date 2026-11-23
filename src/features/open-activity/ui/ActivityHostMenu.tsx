'use client';

import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Svg,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@dearby/design-system';
import { MORE_ICON, shareCurrent } from '@/shared/ui';
import type { ActivityHost } from '../model/activity-host';

/**
 * 회차 상세 화면 머리의 ⋯(시안 ㉙-d, 개설자 보기). 화면 액션이 둘 이상이라 하나의 드롭다운에 모은다(README #52):
 * 공유 · 활동 고치기(activity.edit) · 참여자(participant.view, #127) · 지원서 질문(앱 참여 활동의 activity.edit) · 챕터와 과제(프로그램) · 일정 바꾸기(쉬는 날 · 회차 예외 · 보강, activity.edit) · 팀 설정(앱 참여 활동) · 팀 나누기(participant.decide) · 트랙 정원 · 가리기(트랙이 갈리는 활동) · 관련 활동 · 연락처 공유 켜기 · 끄기 · 모집 닫기(닫았으면 다시 열기)
 */
export function ActivityHostMenu({
  title,
  host,
  onParticipants,
  onQuestions,
  onAssignments,
  onSchedule,
  onTeams,
  onEdit,
}: {
  title: string;
  host: ActivityHost;
  onParticipants: () => void;
  onQuestions: () => void;
  onAssignments: () => void;
  onSchedule: () => void;
  onTeams: () => void;
  onEdit: () => void;
}) {
  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="plain"
              size="icon-sm"
              aria-label="더 보기"
            >
              <Svg src={MORE_ICON} />
            </Button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent>더 보기</TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => shareCurrent(title)}>
          공유하기
        </DropdownMenuItem>
        {host.canEdit && (
          <DropdownMenuItem onSelect={onEdit}>활동 고치기</DropdownMenuItem>
        )}
        {host.canViewParticipants && (
          <DropdownMenuItem onSelect={onParticipants}>참여자</DropdownMenuItem>
        )}
        {host.canEditQuestions && (
          <DropdownMenuItem onSelect={onQuestions}>
            지원서 질문
          </DropdownMenuItem>
        )}
        {host.canManageAssignments && (
          <DropdownMenuItem onSelect={onAssignments}>
            챕터와 과제
          </DropdownMenuItem>
        )}
        {host.canEdit && (
          <DropdownMenuItem onSelect={onSchedule}>일정 바꾸기</DropdownMenuItem>
        )}
        {host.canSetTeams && (
          <DropdownMenuItem onSelect={() => host.setTeamSetting(true)}>
            팀 설정
          </DropdownMenuItem>
        )}
        {host.canManageTeams && (
          <DropdownMenuItem onSelect={onTeams}>팀 나누기</DropdownMenuItem>
        )}
        {host.canSetTracks && (
          <DropdownMenuItem onSelect={() => host.setTrackSetting(true)}>
            트랙 정원 · 가리기
          </DropdownMenuItem>
        )}
        {host.canEdit && (
          <DropdownMenuItem onSelect={() => host.setRelating(true)}>
            관련 활동
          </DropdownMenuItem>
        )}
        {host.canEdit && (
          <DropdownMenuItem onSelect={host.toggleContactShare}>
            {host.contactShareOn ? '연락처 공유 끄기' : '연락처 공유 켜기'}
          </DropdownMenuItem>
        )}
        {host.canEdit && (
          <DropdownMenuItem
            disabled={host.toggling}
            onSelect={host.toggleClosed}
          >
            {host.closed ? '모집 다시 열기' : '모집 닫기'}
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
