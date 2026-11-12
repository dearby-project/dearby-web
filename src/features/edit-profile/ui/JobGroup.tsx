'use client';

import {
  Badge,
  Button,
  FieldLegend,
  FieldSet,
  Icon,
  ItemGroup,
  ListRow,
  Text,
} from '@dearby/design-system';
import {
  currentJobLine,
  EMPLOYMENT_STATUSES,
  type MyProfile,
} from '@/entities/profile';
import { ConfirmDialog, NativeSelect } from '@/shared/ui';
import { jobKey, MAX_CURRENT_JOBS } from '../model/jobs';
import { useJobGroup } from '../model/use-job-group';
import { CurrentJobSheet } from './CurrentJobSheet';
import { DesiredJobsSheet } from './DesiredJobsSheet';
import { PublicRow } from './rows';

/**
 * 프로필 수정의 직업 묶음(서버 #139, 시안 ㉗-b에 직업 한 줄뿐이라 추천안): 지금 상태(값 줄 + 네이티브 선택, 바로 저장) ·
 * 현직업(넣은 것만 줄 + 연필, 5개 전까지 "현직업 추가" 줄) · 희망 직무(고른 것이 테두리 배지로 줄바꿈되는 한 줄 + 연필, 비었으면 추가 줄) ·
 * 직업이 하나라도 있을 때 맨 아래 "공개" 줄(셋을 jobPublic 하나로 함께 공개, 바로 저장). 무직이면 현직업 줄 · 추가 줄을 숨긴다.
 * 시트마다 바로 저장되고 화면의 적용하기와 따로다. 상태와 동작은 model/use-job-group.ts에 있다
 */
export function JobGroup({ profile }: { profile: MyProfile }) {
  const group = useJobGroup(profile);
  const { currentJobs, desiredJobs, employmentStatus } = profile;
  const unemployed = employmentStatus === 'UNEMPLOYED';
  const { sheet } = group;
  const sheetJob =
    sheet.kind === 'current'
      ? currentJobs.find((job) => jobKey(job) === sheet.key)
      : undefined;
  return (
    <FieldSet className="min-w-0">
      <FieldLegend>직업</FieldLegend>
      <ItemGroup>
        <ListRow
          title="지금 상태"
          trailing={
            <NativeSelect
              aria-label="지금 상태"
              value={group.statusValue}
              disabled={group.statusPending}
              onChange={(event) => group.chooseStatus(event.target.value)}
            >
              <option value="">선택 안 함</option>
              {EMPLOYMENT_STATUSES.map((status) => (
                <option key={status.value} value={status.value}>
                  {status.label}
                </option>
              ))}
            </NativeSelect>
          }
        />
        {!unemployed &&
          currentJobs.map((job) => {
            const line = currentJobLine(job, employmentStatus);
            return (
              <ListRow
                key={jobKey(job)}
                media={<Icon name="group" className="size-[22px]" />}
                // 좁은 화면에서 한 줄로 자르면 뒤의 직무가 사라지므로 두 줄까지 보인다(ItemTitle은 한 줄 말줄임이라 안쪽에서 푼다)
                title={
                  <span className="line-clamp-2 whitespace-normal break-words">
                    {line}
                  </span>
                }
                trailing={
                  <Button
                    type="button"
                    variant="plain"
                    size="icon-sm"
                    icon="edit"
                    aria-label={`${line} 고치기`}
                    onClick={() => group.openCurrent(jobKey(job))}
                  />
                }
              />
            );
          })}
        {!unemployed && currentJobs.length < MAX_CURRENT_JOBS && (
          <ListRow
            add
            icon="addCircle"
            title="현직업 추가"
            trailing={<Icon name="chevronRight" className="size-4" />}
            onClick={() => group.openCurrent(null)}
          />
        )}
        {desiredJobs.length > 0 ? (
          <ListRow
            title="희망 직무"
            subtitle={
              <span className="flex flex-wrap gap-1.5 pt-1">
                {desiredJobs.map((job) => (
                  <Badge key={job.id} variant="outline" size="sm">
                    {job.name}
                  </Badge>
                ))}
              </span>
            }
            trailing={
              <Button
                type="button"
                variant="plain"
                size="icon-sm"
                icon="edit"
                aria-label="희망 직무 고치기"
                onClick={group.openDesired}
              />
            }
          />
        ) : (
          <ListRow
            add
            icon="addCircle"
            title="희망 직무 추가"
            trailing={<Icon name="chevronRight" className="size-4" />}
            onClick={group.openDesired}
          />
        )}
        {group.showPublic && (
          <PublicRow
            label="직업"
            checked={group.publicChecked}
            onChange={group.setPublic}
          />
        )}
      </ItemGroup>
      {((!group.confirming && group.statusError) || group.publicError) && (
        <Text variant="caption" tone="destructive" role="alert">
          {(!group.confirming && group.statusError) || group.publicError}
        </Text>
      )}
      {sheet.kind === 'current' ? (
        <CurrentJobSheet
          key={sheet.n}
          open={group.sheetOpen}
          onOpenChange={group.setSheetOpen}
          saved={sheetJob}
        />
      ) : (
        <DesiredJobsSheet
          key={sheet.n}
          open={group.sheetOpen}
          onOpenChange={group.setSheetOpen}
          profile={profile}
        />
      )}
      <ConfirmDialog
        open={group.confirming}
        onOpenChange={group.setConfirming}
        title="무직으로 바꾸기"
        message={`무직으로 바꾸면 현직업 ${currentJobs.length}개가 함께 지워져요`}
        action="바꾸기"
        variant="destructive-fill"
        pending={group.statusPending}
        error={group.statusError}
        onConfirm={group.confirmUnemployed}
      />
    </FieldSet>
  );
}
